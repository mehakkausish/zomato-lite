import {
  ensureClientId,
  getHeader,
  getIpHash,
  isAdminRequest,
  isValidUuid,
  readJsonBody,
  sendError,
  sendJson,
} from './http.js';
import { query } from './db.js';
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
} from './reviews.js';
import { parseRestaurantId, parseReviewQuery, validateReviewInput } from './validation.js';
import { PROFANITY_NOTICE } from './moderation.js';
import { REVIEW_STATUS } from './constants.js';

function normalizePath(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = url.pathname;
  }
  pathname = pathname.replace(/\/+$/, '') || '/';
  if (!pathname.startsWith('/api')) pathname = `/api${pathname.startsWith('/') ? '' : '/'}${pathname}`;
  return pathname;
}

function methodNotAllowed(res, allowed) {
  sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Method not allowed for this endpoint.', {}, {
    Allow: allowed.join(', '),
  });
}

async function handleListRestaurants(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, ['GET']);
  const { restaurants, cached } = await listRestaurants();
  sendJson(res, 200, { restaurants }, { 'X-Cache': cached ? 'HIT' : 'MISS' });
}

async function handleGetRestaurant(req, res, rawId) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, ['GET']);
  const id = parseRestaurantId(rawId);
  if (!id) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');
  const result = await getRestaurant(id);
  if (!result) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');
  sendJson(res, 200, { restaurant: result.restaurant }, { 'X-Cache': result.cached ? 'HIT' : 'MISS' });
}

async function handleListReviews(req, res, rawId, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, ['GET', 'POST']);
  const id = parseRestaurantId(rawId);
  if (!id) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');

  const searchParams = url.searchParams;
  const { filter, sort, limit, cursor, filterValid, sortValid } = parseReviewQuery(searchParams);
  if ((searchParams.has('filter') && !filterValid) || (searchParams.has('sort') && !sortValid)) {
    return sendError(res, 400, 'INVALID_QUERY', 'That filter or sort option is not available.');
  }

  const result = await listReviews({ restaurantId: id, filter, sort, cursor, limit });
  if (!result) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');

  const { cached, ...payload } = result;
  sendJson(res, 200, { ...payload, filter, sort }, { 'X-Cache': cached ? 'HIT' : 'MISS' });
}

async function handleEligibility(req, res, rawId, clientId) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, ['GET']);
  const id = parseRestaurantId(rawId);
  if (!id) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');
  const restaurant = await getRestaurantLight(id);
  if (!restaurant) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');
  const eligibility = await getEligibility(id, clientId);
  sendJson(res, 200, eligibility, { Vary: 'Cookie' });
}

async function handleCreateReview(req, res, rawId, { clientId, ipHash }) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['GET', 'POST']);
  const id = parseRestaurantId(rawId);
  if (!id) return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');

  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) {
    return sendError(res, bodyResult.status, bodyResult.code, bodyResult.message);
  }

  const headerKey = String(getHeader(req, 'idempotency-key') || '').trim();
  const payload = {
    ...bodyResult.value,
    idempotencyKey: bodyResult.value.idempotencyKey || headerKey || undefined,
  };

  const validation = validateReviewInput(payload);
  if (!validation.ok) {
    const fields = validation.errors;
    const firstField = Object.keys(fields)[0];
    return sendError(res, 422, 'VALIDATION_ERROR', fields[firstField], { fields });
  }

  const result = await createReview({
    restaurantId: id,
    input: validation.value,
    userId: clientId,
    ipHash,
  });

  if (result.notFound) {
    return sendError(res, 404, 'RESTAURANT_NOT_FOUND', 'We could not find that restaurant.');
  }

  if (result.rateLimited) {
    return sendError(
      res,
      429,
      'RATE_LIMITED',
      'You have already shared a review for this restaurant in the last 24 hours. Please check back later.',
      {
        nextAllowedAt: result.nextAllowedAt,
        existingReview: result.existingReview,
      }
    );
  }

  if (result.velocityLimited) {
    return sendError(
      res,
      429,
      'TOO_MANY_REQUESTS',
      'That is a lot of reviews in a short time. Please take a breather and try again a little later.'
    );
  }

  if (result.blocked) {
    return sendError(
      res,
      422,
      result.field === 'authorName' ? 'PROFANITY_NAME' : 'PROFANITY_DETECTED',
      result.field === 'authorName'
        ? 'Please use a display name that is respectful to everyone.'
        : PROFANITY_NOTICE,
      { field: result.field }
    );
  }

  if (result.pending) {
    return sendJson(res, 202, {
      review: result.review,
      pending: true,
      replayed: result.replayed,
      message:
        'Thanks! Your review is queued for a quick check and will appear once approved.',
    });
  }

  return sendJson(res, 201, {
    review: result.review,
    summary: result.summary,
    pending: false,
    replayed: result.replayed,
  });
}

async function handleEvents(req, res, { clientId, ipHash }) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) {
    return sendError(res, bodyResult.status, bodyResult.code, bodyResult.message);
  }
  const events = Array.isArray(bodyResult.value.events)
    ? bodyResult.value.events
    : [bodyResult.value];
  try {
    await recordEvents(events, { userId: clientId, ipHash });
  } catch (error) {
    // Analytics must never break the product experience.
    console.error('analytics_ingest_failed', error && error.message);
  }
  res.writeHead(204, { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end();
}

async function handleAdmin(req, res, url, adminPath) {
  const auth = isAdminRequest(req);
  if (!auth.configured) {
    return sendError(res, 503, 'ADMIN_NOT_CONFIGURED', 'Moderation access is not configured.');
  }
  if (!auth.ok) {
    return sendError(res, 401, 'UNAUTHORIZED', 'A valid admin token is required.');
  }

  const match = /^\/api\/v1\/admin\/moderation(?:\/([^/]+))?$/.exec(adminPath);
  if (!match) return sendError(res, 404, 'API_ROUTE_NOT_FOUND', 'That API route does not exist.');

  if (!match[1]) {
    if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
    const status = url.searchParams.get('status') || REVIEW_STATUS.PENDING;
    const reviews = await listModerationQueue(status);
    return sendJson(res, 200, { status, reviews });
  }

  if (req.method !== 'POST' && req.method !== 'PATCH') return methodNotAllowed(res, ['POST']);
  const reviewId = match[1];
  if (!isValidUuid(reviewId)) {
    return sendError(res, 404, 'REVIEW_NOT_FOUND', 'We could not find that review.');
  }
  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) {
    return sendError(res, bodyResult.status, bodyResult.code, bodyResult.message);
  }
  const action = bodyResult.value.action;
  if (action !== 'approve' && action !== 'reject') {
    return sendError(res, 422, 'INVALID_ACTION', 'Action must be "approve" or "reject".');
  }
  const result = await moderateReviewByAdmin(reviewId, action);
  if (result.notFound) return sendError(res, 404, 'REVIEW_NOT_FOUND', 'We could not find that review.');
  return sendJson(res, 200, result);
}

async function handleHealth(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, ['GET']);
  const started = Date.now();
  try {
    await query('SELECT 1 AS ok');
    sendJson(res, 200, { ok: true, db: 'up', latencyMs: Date.now() - started });
  } catch {
    sendJson(res, 503, { ok: false, db: 'down', latencyMs: Date.now() - started });
  }
}

/** Main API router shared by the Vercel function and the local dev server. */
export async function handleApiRequest(req, res) {
  let url;
  try {
    url = new URL(req.url || '/', 'http://localhost');
  } catch {
    return sendError(res, 400, 'BAD_REQUEST', 'Invalid request URL.');
  }

  const pathname = normalizePath(url);
  const ipHash = getIpHash(req);

  try {
    if (pathname === '/api/v1/health') return await handleHealth(req, res);

    if (pathname === '/api/v1/admin/moderation' || pathname.startsWith('/api/v1/admin/moderation/')) {
      return await handleAdmin(req, res, url, pathname);
    }

    const { clientId } = ensureClientId(req, res);

    if (pathname === '/api/v1/restaurants') {
      return await handleListRestaurants(req, res);
    }

    if (pathname === '/api/v1/events') {
      return await handleEvents(req, res, { clientId, ipHash });
    }

    let match = /^\/api\/v1\/restaurants\/([^/]+)\/reviews\/eligibility$/.exec(pathname);
    if (match) return await handleEligibility(req, res, match[1], clientId);

    match = /^\/api\/v1\/restaurants\/([^/]+)\/reviews$/.exec(pathname);
    if (match) {
      if (req.method === 'POST') {
        return await handleCreateReview(req, res, match[1], { clientId, ipHash });
      }
      return await handleListReviews(req, res, match[1], url);
    }

    match = /^\/api\/v1\/restaurants\/([^/]+)$/.exec(pathname);
    if (match) return await handleGetRestaurant(req, res, match[1]);

    return sendError(res, 404, 'API_ROUTE_NOT_FOUND', 'That API route does not exist.');
  } catch (error) {
    if (error && (error.code === 'INVALID_CURSOR' || error.status === 400)) {
      return sendError(res, 400, error.code || 'BAD_REQUEST', error.message || 'Invalid request.');
    }
    const message = String((error && error.message) || error);
    console.error('api_request_failed', pathname, message);
    if (res.headersSent) {
      try { res.end(); } catch { /* noop */ }
      return undefined;
    }
    if (/DATABASE_URL|fetch failed|ECONN|ENOTFOUND|timeout|connect/i.test(message)) {
      return sendError(
        res,
        503,
        'SERVICE_UNAVAILABLE',
        'Reviews are taking a short break. Please try again in a moment.'
      );
    }
    return sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'Something went wrong on our side. Please try again.'
    );
  }
}
