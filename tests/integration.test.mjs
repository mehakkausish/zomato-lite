import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { ensureEnv, getEnv } from '../lib/env.js';
import { query } from '../lib/db.js';
import {
  createReview,
  getEligibility,
  getRestaurant,
  getRestaurantLight,
  listModerationQueue,
  listRestaurants,
  listReviews,
  moderateReviewByAdmin,
  recordEvents,
  summaryFromRow,
} from '../lib/reviews.js';
import { validateReviewInput } from '../lib/validation.js';

ensureEnv();
const HAS_DB = Boolean(getEnv('DATABASE_URL'));

const RECOMPUTE_SQL = `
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
`;

function makeInput(overrides) {
  const result = validateReviewInput({
    rating: 5,
    tags: [],
    comment: 'Integration test review with fresh food and quick service.',
    authorName: 'Integration Tester',
    ...overrides,
  });
  assert.equal(result.ok, true, `test payload should validate: ${JSON.stringify(result.errors)}`);
  return result.value;
}

test('database integration: listing, submission, moderation and analytics', { skip: HAS_DB ? false : 'DATABASE_URL not configured' }, async () => {
  const runId = crypto.randomUUID().slice(0, 8);
  const userA = `test-int-user-a-${runId}`;
  const userB = `test-int-user-b-${runId}`;
  const userC = `test-int-user-c-${runId}`;
  const keyA = `test-int-${runId}-a`;
  const keyB = `test-int-${runId}-b`;
  const keyC = `test-int-${runId}-c`;
  const sessionId = `test-int-session-${runId}`;
  const ipHash = `test-int-ip-${runId}`;

  const cleanup = async () => {
    await query('DELETE FROM analytics_events WHERE session_id = $1', [sessionId]);
    await query(
      `DELETE FROM reviews
        WHERE restaurant_id = 5
          AND (idempotency_key LIKE $1 OR user_id LIKE $2)`,
      [`test-int-${runId}-%`, `test-int-user-%-${runId}`]
    );
    await query(RECOMPUTE_SQL, [5]);
  };

  try {
    // --- Catalogue + cache versioning -------------------------------------
    const homeBefore = await listRestaurants();
    assert.ok(homeBefore.restaurants.length >= 5);
    assert.ok(homeBefore.restaurants.some((r) => r.id === 5));

    const restaurant5 = await getRestaurant(5);
    assert.ok(restaurant5);
    assert.ok(Array.isArray(restaurant5.restaurant.menu));
    assert.ok(restaurant5.restaurant.menu.length > 0);

    const lightBefore = await getRestaurantLight(5);
    const before = summaryFromRow(lightBefore);
    const beforeSum = Number(lightBefore.rating_sum || 0);
    assert.equal(before.ratingBuckets.length, 5);

    // --- Seeded listing contract ------------------------------------------
    const page1 = await listReviews({ restaurantId: 1, filter: 'all', sort: 'recent', cursor: null, limit: 10 });
    assert.equal(page1.reviews.length, 10);
    assert.equal(page1.total, 128);
    assert.ok(page1.nextCursor);
    assert.deepEqual(Object.keys(page1.filterCounts).sort(), ['all', 'critical', 'positive', 'recent']);

    const page2 = await listReviews({ restaurantId: 1, filter: 'all', sort: 'recent', cursor: page1.nextCursor, limit: 10 });
    assert.equal(page2.reviews.length, 10);
    const page1Ids = new Set(page1.reviews.map((r) => r.id));
    assert.ok(page2.reviews.every((r) => !page1Ids.has(r.id)));

    const positive = await listReviews({ restaurantId: 1, filter: 'positive', sort: 'recent', cursor: null, limit: 20 });
    assert.ok(positive.reviews.length > 0);
    assert.ok(positive.reviews.every((r) => r.rating >= 4));

    const critical = await listReviews({ restaurantId: 1, filter: 'critical', sort: 'recent', cursor: null, limit: 20 });
    assert.ok(critical.reviews.length > 0);
    assert.ok(critical.reviews.every((r) => r.rating <= 2));

    const recent = await listReviews({ restaurantId: 1, filter: 'recent', sort: 'recent', cursor: null, limit: 20 });
    const cutoff = Date.now() - 31 * 24 * 60 * 60 * 1000;
    assert.ok(recent.reviews.every((r) => new Date(r.createdAt).getTime() >= cutoff));

    const helpful = await listReviews({ restaurantId: 1, filter: 'all', sort: 'helpful', cursor: null, limit: 20 });
    for (let i = 1; i < helpful.reviews.length; i += 1) {
      assert.ok(helpful.reviews[i - 1].helpfulCount >= helpful.reviews[i].helpfulCount);
    }

    await assert.rejects(
      () => listReviews({ restaurantId: 1, filter: 'all', sort: 'recent', cursor: 'not-a-cursor', limit: 10 }),
      (error) => error.code === 'INVALID_CURSOR' && error.status === 400
    );

    // --- Publish a clean review (atomic insert + aggregate bump) ----------
    const created = await createReview({
      restaurantId: 5,
      input: makeInput({
        rating: 4,
        tags: ['Great Taste', 'Good Value'],
        comment: 'Integration test review: fresh food and quick service.',
        authorName: 'Test Diner A',
        idempotencyKey: keyA,
      }),
      userId: userA,
      ipHash,
    });
    assert.equal(created.notFound, undefined);
    assert.equal(created.pending, false);
    assert.equal(created.replayed, false);
    assert.equal(created.review.rating, 4);
    assert.equal(created.review.status, 'PUBLISHED');
    assert.equal(created.review.isVerifiedOrder, false);
    assert.deepEqual(created.review.tags, ['Great Taste', 'Good Value']);
    const publishedId = created.review.id;

    assert.equal(created.summary.reviewCount, before.reviewCount + 1);
    assert.equal(created.summary.ratingBuckets[3], before.ratingBuckets[3] + 1);
    const expectedAvg = Math.round(((beforeSum + 4) / (before.reviewCount + 1)) * 10) / 10;
    assert.equal(created.summary.avgRating, expectedAvg);

    // Cache versioning: the previously cached catalogue now reflects the write.
    const homeAfter = await listRestaurants();
    const homeFive = homeAfter.restaurants.find((r) => r.id === 5);
    assert.equal(homeFive.summary.reviewCount, before.reviewCount + 1);
    assert.equal(homeFive.summary.avgRating, expectedAvg);

    const listing5 = await listReviews({ restaurantId: 5, filter: 'all', sort: 'recent', cursor: null, limit: 10 });
    assert.ok(listing5.reviews.some((r) => r.id === publishedId));
    const recent5 = await listReviews({ restaurantId: 5, filter: 'recent', sort: 'recent', cursor: null, limit: 10 });
    assert.ok(recent5.reviews.some((r) => r.id === publishedId));
    const critical5 = await listReviews({ restaurantId: 5, filter: 'critical', sort: 'recent', cursor: null, limit: 10 });
    assert.ok(critical5.reviews.every((r) => r.id !== publishedId));

    // Idempotent replay returns the same row and does not double-count.
    const replay = await createReview({
      restaurantId: 5,
      input: makeInput({
        rating: 4,
        tags: ['Great Taste', 'Good Value'],
        comment: 'Integration test review: fresh food and quick service.',
        authorName: 'Test Diner A',
        idempotencyKey: keyA,
      }),
      userId: userA,
      ipHash,
    });
    assert.equal(replay.replayed, true);
    assert.equal(replay.review.id, publishedId);
    assert.equal(replay.summary.reviewCount, before.reviewCount + 1);

    // Eligibility blocks another review for 24h.
    const eligibility = await getEligibility(5, userA);
    assert.equal(eligibility.canReview, false);
    assert.equal(eligibility.existingReview.id, publishedId);
    assert.ok(new Date(eligibility.nextAllowedAt).getTime() > Date.now());

    // A different key from the same diner is rate-limited.
    const limited = await createReview({
      restaurantId: 5,
      input: makeInput({ rating: 5, idempotencyKey: `${keyA}-second` }),
      userId: userA,
      ipHash,
    });
    assert.equal(limited.rateLimited, true);
    assert.equal(limited.existingReview.id, publishedId);

    // --- Hard block profanity: nothing stored -----------------------------
    const blocked = await createReview({
      restaurantId: 5,
      input: makeInput({
        rating: 1,
        tags: ['Cold Food'],
        comment: 'This is fucking terrible and the delivery was cold.',
        authorName: 'Test Diner B',
        idempotencyKey: keyB,
      }),
      userId: userB,
      ipHash,
    });
    assert.equal(blocked.blocked, true);
    assert.equal(blocked.field, 'comment');
    const blockedRows = await query(
      'SELECT review_id FROM reviews WHERE restaurant_id = 5 AND idempotency_key = $1',
      [keyB]
    );
    assert.equal(blockedRows.length, 0);
    assert.equal((await getEligibility(5, userB)).canReview, true);

    // --- Soft spam: PENDING_MODERATION, hidden until approved -------------
    const pending = await createReview({
      restaurantId: 5,
      input: makeInput({
        rating: 5,
        tags: ['Fast Service'],
        comment: 'Visit www.cheap-deals-example.com and use promo code FREE for discounts.',
        authorName: 'Test Diner C',
        idempotencyKey: keyC,
      }),
      userId: userC,
      ipHash,
    });
    assert.equal(pending.pending, true);
    assert.equal(pending.review.status, 'PENDING_MODERATION');
    const pendingId = pending.review.id;
    assert.equal(pending.summary.reviewCount, before.reviewCount + 1);
    assert.equal(pending.summary.ratingBuckets[4], before.ratingBuckets[4]);

    const hiddenList = await listReviews({ restaurantId: 5, filter: 'all', sort: 'recent', cursor: null, limit: 10 });
    assert.ok(hiddenList.reviews.every((r) => r.id !== pendingId));
    const publishedCount = (await query(
      "SELECT count(*)::int AS c FROM reviews WHERE restaurant_id = 5 AND status = 'PUBLISHED'"
    ))[0].c;
    assert.equal(hiddenList.total, publishedCount);
    assert.equal(hiddenList.reviews.length, Math.min(10, publishedCount));

    const pendingEligibility = await getEligibility(5, userC);
    assert.equal(pendingEligibility.canReview, false);
    assert.equal(pendingEligibility.existingReview.status, 'PENDING_MODERATION');

    const queue = await listModerationQueue('PENDING_MODERATION');
    const queued = queue.find((review) => review.id === pendingId);
    assert.ok(queued, 'pending review should be in the moderation queue');
    assert.equal(queued.restaurantId, 5);
    assert.match(queued.moderationNote, /link/);
    assert.equal('restaurant_id' in queued, false);

    const approved = await moderateReviewByAdmin(pendingId, 'approve');
    assert.equal(approved.changed, true);
    assert.equal(approved.review.status, 'PUBLISHED');
    assert.equal(approved.summary.reviewCount, before.reviewCount + 2);
    assert.equal(approved.summary.ratingBuckets[4], before.ratingBuckets[4] + 1);

    const approvedAgain = await moderateReviewByAdmin(pendingId, 'approve');
    assert.equal(approvedAgain.changed, false);
    assert.equal(approvedAgain.summary.reviewCount, before.reviewCount + 2);

    const visibleAfterApprove = await listReviews({ restaurantId: 5, filter: 'all', sort: 'recent', cursor: null, limit: 10 });
    assert.ok(visibleAfterApprove.reviews.some((r) => r.id === pendingId));

    const rejected = await moderateReviewByAdmin(pendingId, 'reject');
    assert.equal(rejected.changed, true);
    assert.equal(rejected.review.status, 'HIDDEN');
    assert.equal(rejected.summary.reviewCount, before.reviewCount + 1);

    const hiddenAfterReject = await listReviews({ restaurantId: 5, filter: 'all', sort: 'recent', cursor: null, limit: 10 });
    assert.ok(hiddenAfterReject.reviews.every((r) => r.id !== pendingId));

    const missing = await moderateReviewByAdmin(crypto.randomUUID(), 'approve');
    assert.equal(missing.notFound, true);

    // --- Analytics allowlist + property sanitisation ----------------------
    const accepted = await recordEvents(
      [
        {
          name: 'review_list_viewed',
          properties: { restaurant_id: 5, source_page: 'integration_test', load_time_ms: 123.456, nested: { bad: true }, 'bad key': 1 },
          sessionId,
        },
        { name: 'not_an_event', properties: { x: 1 }, sessionId },
        { name: 'add_to_cart', properties: { item_id: 'mango-lassi', quantity: 2 }, sessionId },
      ],
      { userId: userA, ipHash }
    );
    assert.equal(accepted, 2);
    const eventRows = await query(
      'SELECT event_name, properties FROM analytics_events WHERE session_id = $1 ORDER BY id',
      [sessionId]
    );
    assert.deepEqual(eventRows.map((row) => row.event_name), ['review_list_viewed', 'add_to_cart']);
    assert.deepEqual(eventRows[0].properties, {
      restaurant_id: 5,
      source_page: 'integration_test',
      load_time_ms: 123.46,
    });
  } finally {
    await cleanup();
  }

  // Cleanup restored aggregates to the real PUBLISHED rows.
  const finalSummary = summaryFromRow(await getRestaurantLight(5));
  const counts = await query(
    `SELECT count(*)::int AS count,
            COALESCE(sum(rating), 0)::int AS total,
            ARRAY[
              count(*) FILTER (WHERE rating = 1),
              count(*) FILTER (WHERE rating = 2),
              count(*) FILTER (WHERE rating = 3),
              count(*) FILTER (WHERE rating = 4),
              count(*) FILTER (WHERE rating = 5)
            ]::int[] AS buckets
       FROM reviews
      WHERE restaurant_id = 5 AND status = 'PUBLISHED'`
  );
  const expected = counts[0];
  assert.equal(finalSummary.reviewCount, expected.count);
  assert.deepEqual(finalSummary.ratingBuckets, expected.buckets);
  assert.equal(
    finalSummary.avgRating,
    expected.count === 0 ? 0 : Math.round((expected.total / expected.count) * 10) / 10
  );

  const leftOver = await query(
    "SELECT count(*)::int AS count FROM reviews WHERE restaurant_id = 5 AND idempotency_key LIKE $1",
    [`test-int-${runId}-%`]
  );
  assert.equal(leftOver[0].count, 0);
});
