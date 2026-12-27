import crypto from 'node:crypto';
import { query, transaction } from './db.js';
import { cacheGet, cacheSet } from './cache.js';
import { moderateReview } from './moderation.js';
import { isValidUuid } from './http.js';
import {
  DEFAULT_PAGE_SIZE,
  EVENT_NAMES,
  MAX_PAGE_SIZE,
  RECENT_WINDOW_DAYS,
  REVIEW_COOLDOWN_HOURS,
  REVIEW_STATUS,
  VELOCITY_LIMIT_PER_HOUR,
} from './constants.js';

const REVIEW_COLUMNS = `
  review_id, restaurant_id, author_name, rating, tags, comment,
  is_verified_order, status, helpful_count, created_at
`;

const RESTAURANT_SUMMARY_COLUMNS = `
  id, name, cuisine, area, city, emoji, accent, avg_rating, review_count,
  rating_sum, rating_buckets, cache_version
`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toIso(value) {
  if (!value) return new Date(0).toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toInt(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.trunc(number) : fallback;
}

export function summaryFromRow(row) {
  const buckets = Array.isArray(row.rating_buckets) ? row.rating_buckets : [];
  return {
    avgRating: Number(row.avg_rating || 0),
    reviewCount: toInt(row.review_count),
    ratingBuckets: [0, 1, 2, 3, 4].map((index) => toInt(buckets[index])),
  };
}

export function toReview(row) {
  return {
    id: row.review_id,
    authorName: row.author_name,
    rating: toInt(row.rating),
    tags: Array.isArray(row.tags) ? row.tags : [],
    comment: row.comment || null,
    isVerifiedOrder: Boolean(row.is_verified_order),
    status: row.status,
    helpfulCount: toInt(row.helpful_count),
    createdAt: toIso(row.created_at),
  };
}

function toRestaurantCard(row) {
  return {
    id: toInt(row.id),
    name: row.name,
    cuisine: row.cuisine,
    area: row.area,
    city: row.city,
    address: row.address,
    eta: row.eta,
    priceForTwo: toInt(row.price_for_two),
    emoji: row.emoji,
    accent: row.accent,
    tagline: row.tagline,
  };
}

// ---------------------------------------------------------------------------
// Restaurant reads
// ---------------------------------------------------------------------------

export async function listRestaurants() {
  // Keying the catalogue cache by the sum of restaurant cache versions makes
  // every aggregate write (publish, approve, reject) reachable immediately,
  // even when Redis/in-memory entries for older versions have not expired.
  const versionRows = await query(
    'SELECT COALESCE(sum(cache_version), 0)::bigint AS version FROM restaurants'
  );
  const version = versionRows[0] ? String(versionRows[0].version) : '0';
  const cacheKey = `zl:restaurants:list:v${version}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return { restaurants: cached, cached: true };

  const rows = await query(`
    SELECT id, name, cuisine, area, city, address, eta, price_for_two, emoji,
           accent, tagline, avg_rating, review_count, rating_buckets
      FROM restaurants
     ORDER BY CASE WHEN review_count > 0 THEN 0 ELSE 1 END, id ASC
  `);

  const restaurants = rows.map((row) => ({
    id: toInt(row.id),
    name: row.name,
    cuisine: row.cuisine,
    area: row.area,
    city: row.city,
    address: row.address,
    eta: row.eta,
    priceForTwo: toInt(row.price_for_two),
    emoji: row.emoji,
    accent: row.accent,
    tagline: row.tagline,
    summary: summaryFromRow(row),
  }));

  await cacheSet(cacheKey, restaurants, 60);
  return { restaurants, cached: false };
}

export async function getRestaurantLight(id) {
  const rows = await query(
    `SELECT ${RESTAURANT_SUMMARY_COLUMNS} FROM restaurants WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function getRestaurant(id) {
  const light = await getRestaurantLight(id);
  if (!light) return null;

  const cacheKey = `zl:restaurant:v${light.cache_version}:${id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return { restaurant: cached, cached: true };

  const rows = await query(
    `SELECT id, name, cuisine, area, city, address, eta, price_for_two, emoji,
            accent, tagline, menu, avg_rating, review_count, rating_buckets, cache_version
       FROM restaurants WHERE id = $1`,
    [id]
  );
  if (!rows[0]) return null;

  const restaurant = {
    ...toRestaurantCard(rows[0]),
    menu: Array.isArray(rows[0].menu) ? rows[0].menu : [],
    summary: summaryFromRow(rows[0]),
  };

  await cacheSet(cacheKey, restaurant, 60);
  return { restaurant, cached: false };
}

// ---------------------------------------------------------------------------
// Review listing
// ---------------------------------------------------------------------------

function encodeCursor(sort, row) {
  const payload =
    sort === 'helpful'
      ? { s: 'helpful', d: [toInt(row.helpful_count), toIso(row.created_at), row.review_id] }
      : { s: 'recent', d: [toIso(row.created_at), row.review_id] };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(cursor, sort) {
  try {
    const raw = Buffer.from(String(cursor), 'base64url').toString('utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.s !== sort || !Array.isArray(parsed.d)) return null;
    if (sort === 'recent') {
      if (parsed.d.length !== 2) return null;
      const date = new Date(parsed.d[0]);
      if (Number.isNaN(date.getTime()) || !UUID_RE.test(parsed.d[1])) return null;
      return { createdAt: date.toISOString(), id: parsed.d[1] };
    }
    if (parsed.d.length !== 3) return null;
    const helpful = Number(parsed.d[0]);
    const date = new Date(parsed.d[1]);
    if (!Number.isInteger(helpful) || Number.isNaN(date.getTime()) || !UUID_RE.test(parsed.d[2])) {
      return null;
    }
    return { helpful, createdAt: date.toISOString(), id: parsed.d[2] };
  } catch {
    return null;
  }
}

function filterClause(filter) {
  switch (filter) {
    case 'recent':
      return `created_at >= now() - interval '${RECENT_WINDOW_DAYS} days'`;
    case 'positive':
      return 'rating >= 4';
    case 'critical':
      return 'rating <= 2';
    default:
      return null;
  }
}

async function getFilterCounts(restaurantId) {
  const rows = await query(
    `SELECT count(*)::int AS all,
            count(*) FILTER (WHERE created_at >= now() - interval '${RECENT_WINDOW_DAYS} days')::int AS recent,
            count(*) FILTER (WHERE rating >= 4)::int AS positive,
            count(*) FILTER (WHERE rating <= 2)::int AS critical
       FROM reviews
      WHERE restaurant_id = $1 AND status = 'PUBLISHED'`,
    [restaurantId]
  );
  const row = rows[0] || {};
  return {
    all: toInt(row.all),
    recent: toInt(row.recent),
    positive: toInt(row.positive),
    critical: toInt(row.critical),
  };
}

export async function listReviews({ restaurantId, filter, sort, cursor, limit }) {
  const safeLimit = Math.min(Math.max(Number(limit) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);

  const restaurantRow = await getRestaurantLight(restaurantId);
  if (!restaurantRow) return null;

  const restaurant = {
    id: toInt(restaurantRow.id),
    name: restaurantRow.name,
    cuisine: restaurantRow.cuisine,
    area: restaurantRow.area,
    city: restaurantRow.city,
    emoji: restaurantRow.emoji,
    accent: restaurantRow.accent,
  };
  const summary = summaryFromRow(restaurantRow);

  const cacheKey = `zl:reviews:v${restaurantRow.cache_version}:${restaurantId}:${filter}:${sort}:${cursor || 'start'}:${safeLimit}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return { restaurant, summary, ...cached, cached: true };
  }

  const params = [restaurantId];
  const where = ["restaurant_id = $1", "status = 'PUBLISHED'"];

  const filterSql = filterClause(filter);
  if (filterSql) where.push(filterSql);

  if (cursor) {
    const decoded = decodeCursor(cursor, sort);
    if (!decoded) {
      const error = new Error('That page link is no longer valid. Please refresh the reviews.');
      error.code = 'INVALID_CURSOR';
      error.status = 400;
      throw error;
    }
    if (sort === 'helpful') {
      params.push(decoded.helpful, decoded.createdAt, decoded.id);
      const a = params.length - 2;
      where.push(
        `(helpful_count, created_at, review_id) < ($${a}::int, $${a + 1}::timestamptz, $${a + 2}::uuid)`
      );
    } else {
      params.push(decoded.createdAt, decoded.id);
      const a = params.length - 1;
      where.push(`(created_at, review_id) < ($${a}::timestamptz, $${a + 1}::uuid)`);
    }
  }

  const orderBy =
    sort === 'helpful'
      ? 'helpful_count DESC, created_at DESC, review_id DESC'
      : 'created_at DESC, review_id DESC';

  params.push(safeLimit + 1);
  const limitPlaceholder = `$${params.length}`;

  const filterCounts = await getFilterCounts(restaurantId);
  const rows = await query(
    `SELECT ${REVIEW_COLUMNS}, count(*) OVER() AS total_count
       FROM reviews
      WHERE ${where.join(' AND ')}
      ORDER BY ${orderBy}
      LIMIT ${limitPlaceholder}`,
    params
  );

  const total = filterCounts[filter] !== undefined ? filterCounts[filter] : toInt(filterCounts.all);
  let nextCursor = null;
  let pageRows = rows;

  if (rows.length > safeLimit) {
    pageRows = rows.slice(0, safeLimit);
    nextCursor = encodeCursor(sort, pageRows[pageRows.length - 1]);
  }

  const payload = {
    reviews: pageRows.map(toReview),
    total,
    nextCursor,
    filterCounts,
  };

  await cacheSet(cacheKey, payload, 60);
  return { restaurant, summary, ...payload, cached: false };
}

// ---------------------------------------------------------------------------
// Eligibility, submission and aggregates
// ---------------------------------------------------------------------------

export async function getEligibility(restaurantId, userId) {
  if (!userId) return { canReview: true, nextAllowedAt: null, existingReview: null };

  const rows = await query(
    `SELECT review_id, rating, status, created_at
       FROM reviews
      WHERE restaurant_id = $1
        AND user_id = $2
        AND status IN ('PUBLISHED', 'PENDING_MODERATION')
        AND created_at > now() - interval '${REVIEW_COOLDOWN_HOURS} hours'
      ORDER BY created_at DESC
      LIMIT 1`,
    [restaurantId, userId]
  );

  if (!rows[0]) return { canReview: true, nextAllowedAt: null, existingReview: null };

  const created = new Date(toIso(rows[0].created_at)).getTime();
  return {
    canReview: false,
    nextAllowedAt: new Date(created + REVIEW_COOLDOWN_HOURS * 3600 * 1000).toISOString(),
    existingReview: {
      id: rows[0].review_id,
      rating: toInt(rows[0].rating),
      status: rows[0].status,
      createdAt: toIso(rows[0].created_at),
    },
  };
}

async function findByIdempotencyKey(restaurantId, key) {
  if (!key) return null;
  const rows = await query(
    `SELECT ${REVIEW_COLUMNS} FROM reviews WHERE restaurant_id = $1 AND idempotency_key = $2 LIMIT 1`,
    [restaurantId, key]
  );
  return rows[0] || null;
}

const BUMP_AGGREGATE_SQL = (ratingPlaceholder, statusPlaceholder) => `
  UPDATE restaurants
     SET review_count = review_count + 1,
         rating_sum = rating_sum + ${ratingPlaceholder},
         avg_rating = ROUND((rating_sum + ${ratingPlaceholder})::numeric / (review_count + 1), 1),
         rating_buckets = CASE ${ratingPlaceholder}
           WHEN 1 THEN ARRAY[rating_buckets[1] + 1, rating_buckets[2], rating_buckets[3], rating_buckets[4], rating_buckets[5]]
           WHEN 2 THEN ARRAY[rating_buckets[1], rating_buckets[2] + 1, rating_buckets[3], rating_buckets[4], rating_buckets[5]]
           WHEN 3 THEN ARRAY[rating_buckets[1], rating_buckets[2], rating_buckets[3] + 1, rating_buckets[4], rating_buckets[5]]
           WHEN 4 THEN ARRAY[rating_buckets[1], rating_buckets[2], rating_buckets[3], rating_buckets[4] + 1, rating_buckets[5]]
           ELSE ARRAY[rating_buckets[1], rating_buckets[2], rating_buckets[3], rating_buckets[4], rating_buckets[5] + 1]
         END,
         cache_version = cache_version + 1
   WHERE id = $1 AND ${statusPlaceholder} = 'PUBLISHED'
`;

/**
 * Create a review. Handles idempotent replays, rate limits, moderation and
 * the aggregate bump in one atomic insert statement for published reviews.
 */
export async function createReview({ restaurantId, input, userId, ipHash }) {
  const restaurantRow = await getRestaurantLight(restaurantId);
  if (!restaurantRow) return { notFound: true };

  const idempotencyKey = input.idempotencyKey || crypto.randomUUID();

  const replay = await findByIdempotencyKey(restaurantId, idempotencyKey);
  if (replay) {
    return {
      replayed: true,
      review: toReview(replay),
      summary: summaryFromRow(restaurantRow),
      pending: replay.status === REVIEW_STATUS.PENDING,
    };
  }

  const eligibility = await getEligibility(restaurantId, userId);
  if (!eligibility.canReview) {
    return { rateLimited: true, ...eligibility };
  }

  const velocityRows = await query(
    `SELECT count(*)::int AS count
       FROM reviews
      WHERE (ip_hash = $1 OR user_id = $2)
        AND created_at > now() - interval '1 hour'
        AND status <> 'HIDDEN'`,
    [ipHash, userId]
  );
  if (toInt(velocityRows[0] && velocityRows[0].count) >= VELOCITY_LIMIT_PER_HOUR) {
    return { velocityLimited: true };
  }

  const moderation = moderateReview({ authorName: input.authorName, comment: input.comment });
  if (moderation.decision === 'BLOCKED') {
    return { blocked: true, field: moderation.field || 'comment', reason: moderation.reason };
  }

  const status = moderation.decision;
  const moderationNote = moderation.reason || null;
  const summaryColumns =
    'id, avg_rating, review_count, rating_buckets, cache_version';

  const sql = `
    WITH inserted AS (
      INSERT INTO reviews
        (restaurant_id, user_id, ip_hash, author_name, rating, tags, comment,
         status, idempotency_key, moderation_note)
      VALUES
        ($1, $2, $3, $4, $5,
         COALESCE(ARRAY(SELECT jsonb_array_elements_text($6::jsonb)), '{}'::text[]),
         $7, $8::text, $9, $10)
      RETURNING ${REVIEW_COLUMNS}
    ), bumped AS (
      ${BUMP_AGGREGATE_SQL('$5', '$8::text')}
      RETURNING ${summaryColumns}
    )
    SELECT i.*, (SELECT row_to_json(b) FROM bumped b) AS summary_json
      FROM inserted i
  `;

  let rows;
  try {
    rows = await query(sql, [
      restaurantId,
      userId,
      ipHash,
      input.authorName,
      input.rating,
      JSON.stringify(input.tags || []),
      input.comment,
      status,
      idempotencyKey,
      moderationNote,
    ]);
  } catch (error) {
    // Parallel retry with the same idempotency key: return the original row.
    if (error && (error.code === '23505' || /duplicate key|unique/i.test(String(error.message)))) {
      const existing = await findByIdempotencyKey(restaurantId, idempotencyKey);
      if (existing) {
        const fresh = await getRestaurantLight(restaurantId);
        return {
          replayed: true,
          review: toReview(existing),
          summary: summaryFromRow(fresh || restaurantRow),
          pending: existing.status === REVIEW_STATUS.PENDING,
        };
      }
    }
    throw error;
  }

  if (!rows[0]) {
    const error = new Error('Review could not be saved.');
    error.code = 'REVIEW_NOT_SAVED';
    error.status = 500;
    throw error;
  }

  const row = rows[0];
  const summaryJson = row.summary_json;
  const summary = summaryJson
    ? {
        avgRating: Number(summaryJson.avg_rating || 0),
        reviewCount: toInt(summaryJson.review_count),
        ratingBuckets: (summaryJson.rating_buckets || []).map((n) => toInt(n)),
      }
    : summaryFromRow(await getRestaurantLight(restaurantId));

  return {
    replayed: false,
    pending: status === REVIEW_STATUS.PENDING,
    moderationReason: moderationNote,
    review: toReview(row),
    summary,
  };
}

// ---------------------------------------------------------------------------
// Manual moderation queue (protected by ADMIN_TOKEN)
// ---------------------------------------------------------------------------

const RECOMPUTE_AGGREGATE_SQL = `
  UPDATE restaurants r
     SET review_count = s.cnt,
         rating_sum = s.total,
         avg_rating = CASE WHEN s.cnt = 0 THEN 0 ELSE ROUND(s.total::numeric / s.cnt, 1) END,
         rating_buckets = s.buckets,
         cache_version = r.cache_version + 1
    FROM (
      SELECT count(*)::int AS cnt,
             COALESCE(sum(rating), 0)::int AS total,
             ARRAY[
               count(*) FILTER (WHERE rating = 1),
               count(*) FILTER (WHERE rating = 2),
               count(*) FILTER (WHERE rating = 3),
               count(*) FILTER (WHERE rating = 4),
               count(*) FILTER (WHERE rating = 5)
             ]::int[] AS buckets
        FROM reviews
       WHERE restaurant_id = $1 AND status = 'PUBLISHED'
    ) s
   WHERE r.id = $1
  RETURNING r.id, r.avg_rating, r.review_count, r.rating_buckets
`;

export async function listModerationQueue(status = REVIEW_STATUS.PENDING) {
  const allowed = [REVIEW_STATUS.PENDING, REVIEW_STATUS.HIDDEN, REVIEW_STATUS.PUBLISHED];
  const safeStatus = allowed.includes(status) ? status : REVIEW_STATUS.PENDING;
  const rows = await query(
    `SELECT ${REVIEW_COLUMNS}, moderation_note
       FROM reviews
      WHERE status = $1
      ORDER BY created_at DESC
      LIMIT 50`,
    [safeStatus]
  );
  return rows.map((row) => ({
    ...toReview(row),
    restaurantId: toInt(row.restaurant_id),
    moderationNote: row.moderation_note || null,
  }));
}

export async function moderateReviewByAdmin(reviewId, action) {
  if (!isValidUuid(reviewId)) return { notFound: true };
  const rows = await query(
    `SELECT ${REVIEW_COLUMNS}, moderation_note FROM reviews WHERE review_id = $1`,
    [reviewId]
  );
  const existing = rows[0];
  if (!existing) return { notFound: true };

  const nextStatus = action === 'approve' ? REVIEW_STATUS.PUBLISHED : REVIEW_STATUS.HIDDEN;
  if (existing.status === nextStatus) {
    const restaurantRow = await getRestaurantLight(toInt(existing.restaurant_id));
    return { review: toReview(existing), summary: summaryFromRow(restaurantRow), changed: false };
  }

  await transaction((txn) => [
    txn(
      `UPDATE reviews SET status = $1, updated_at = now(), moderation_note = COALESCE(moderation_note, $3) WHERE review_id = $2`,
      [nextStatus, reviewId, `admin_${action}`]
    ),
    txn(RECOMPUTE_AGGREGATE_SQL, [toInt(existing.restaurant_id)]),
  ]);

  const updatedRows = await query(`SELECT ${REVIEW_COLUMNS} FROM reviews WHERE review_id = $1`, [reviewId]);
  const restaurantRow = await getRestaurantLight(toInt(existing.restaurant_id));
  return {
    review: toReview(updatedRows[0]),
    summary: summaryFromRow(restaurantRow),
    changed: true,
  };
}

// ---------------------------------------------------------------------------
// Analytics ingestion
// ---------------------------------------------------------------------------

function sanitizeProperties(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (count >= 25) break;
    if (!/^[a-zA-Z0-9_]{1,40}$/.test(key)) continue;
    if (value === null || typeof value === 'boolean') {
      clean[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = Number.isInteger(value) ? value : Math.round(value * 100) / 100;
    } else if (typeof value === 'string') {
      clean[key] = value.slice(0, 160);
    } else {
      continue;
    }
    count += 1;
  }
  return clean;
}

export async function recordEvents(events, { userId, ipHash }) {
  if (!Array.isArray(events) || events.length === 0) return 0;
  const safe = [];
  for (const event of events.slice(0, 20)) {
    if (!event || typeof event !== 'object') continue;
    if (!EVENT_NAMES.includes(event.name)) continue;
    safe.push({
      name: event.name,
      properties: sanitizeProperties(event.properties),
      sessionId:
        typeof event.sessionId === 'string' ? event.sessionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) : null,
    });
  }
  if (safe.length === 0) return 0;

  const params = [];
  const values = safe.map((event, index) => {
    const base = index * 5;
    params.push(event.name, JSON.stringify(event.properties), event.sessionId, userId, ipHash);
    return `($${base + 1}, $${base + 2}::jsonb, $${base + 3}, $${base + 4}, $${base + 5})`;
  });

  await query(
    `INSERT INTO analytics_events (event_name, properties, session_id, user_id, ip_hash)
     VALUES ${values.join(', ')}`,
    params
  );
  return safe.length;
}
