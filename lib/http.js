import crypto from 'node:crypto';
import { getEnv } from './env.js';

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export function getHeader(req, name) {
  const target = name.toLowerCase();
  const headers = req.headers || {};
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === target) return headers[key];
  }
  return undefined;
}

export function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  const headers = { ...BASE_HEADERS, 'Content-Length': Buffer.byteLength(body), ...extraHeaders };
  res.writeHead(status, headers);
  res.end(body);
}

export function sendError(res, status, code, message, extra = {}, extraHeaders = {}) {
  sendJson(res, status, { error: { code, message, ...extra } }, extraHeaders);
}

export function parseCookies(req) {
  const header = getHeader(req, 'cookie');
  const cookies = {};
  if (!header) return cookies;
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
}

export function appendCookie(res, cookie) {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookie]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookie]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookie]);
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

/**
 * Guest identity: an HttpOnly, first-party cookie containing a random UUID.
 * No login wall, no PII. The same ID powers the 24-hour rate limit.
 */
export function ensureClientId(req, res) {
  const cookies = parseCookies(req);
  let clientId = cookies.zl_uid;
  let created = false;

  if (!isValidUuid(clientId)) {
    clientId = crypto.randomUUID();
    created = true;
    const forwardedProto = String(getHeader(req, 'x-forwarded-proto') || '');
    const encrypted = Boolean(req.socket && req.socket.encrypted);
    const secure = forwardedProto === 'https' || encrypted;
    appendCookie(
      res,
      `zl_uid=${clientId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure ? '; Secure' : ''}`
    );
  }

  return { clientId, created };
}

export function getIpHash(req) {
  const forwarded = String(getHeader(req, 'x-forwarded-for') || '').split(',')[0].trim();
  const ip =
    forwarded ||
    String(getHeader(req, 'x-real-ip') || '') ||
    (req.socket && req.socket.remoteAddress) ||
    'unknown';
  const salt = getEnv('IP_HASH_SALT', 'zomato-lite-local-salt');
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 40);
}

const MAX_BODY_BYTES = 24 * 1024;

/** Reads and parses a JSON body for both Vercel (pre-parsed) and plain Node. */
export async function readJsonBody(req) {
  let raw = req.body;

  if (raw === undefined || raw === null || raw === '') {
    if (req.method === 'GET' || req.method === 'HEAD' || req.readableEnded) {
      return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Request body must be valid JSON.' };
    }
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' };
        }
        chunks.push(Buffer.from(chunk));
      }
      raw = Buffer.concat(chunks);
    } catch {
      return { ok: false, status: 400, code: 'INVALID_BODY', message: 'Could not read the request body.' };
    }
  }

  if (Buffer.isBuffer(raw)) raw = raw.toString('utf8');
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
      return { ok: false, status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' };
    }
    if (!raw.trim()) {
      return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Request body must be valid JSON.' };
    }
    try {
      raw = JSON.parse(raw);
    } catch {
      return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Request body must be valid JSON.' };
    }
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, status: 400, code: 'INVALID_JSON', message: 'Request body must be a JSON object.' };
  }

  return { ok: true, value: raw };
}

export function isAdminRequest(req) {
  const expected = getEnv('ADMIN_TOKEN');
  if (!expected) return { ok: false, configured: false };
  const header = String(getHeader(req, 'authorization') || '');
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : '';
  const token = bearer || String(getHeader(req, 'x-admin-token') || '');
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);
  return { ok: match, configured: true };
}
