import { getEnv } from './env.js';

/**
 * Lightweight TTL cache.
 *
 * - Uses Upstash Redis REST when UPSTASH_REDIS_REST_URL / _TOKEN are set.
 * - Always mirrors entries into a per-instance in-memory map. On Vercel this
 *   keeps warm lambdas fast even without external Redis, while Upstash gives
 *   shared invalidation-free reads via versioned keys.
 */

const MEMORY_LIMIT = 250;

function memory() {
  if (!globalThis.__zomatoLiteCache) globalThis.__zomatoLiteCache = new Map();
  return globalThis.__zomatoLiteCache;
}

function upstash() {
  const url = getEnv('UPSTASH_REDIS_REST_URL').replace(/\/+$/, '');
  const token = getEnv('UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) return null;
  return { url, token };
}

function memoryGet(key) {
  const store = memory();
  const hit = store.get(key);
  if (!hit) return undefined;
  if (hit.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  // Refresh recency for simple LRU-ish eviction.
  store.delete(key);
  store.set(key, hit);
  return hit.value;
}

function memorySet(key, value, ttlSeconds) {
  const store = memory();
  if (store.has(key)) store.delete(key);
  store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  while (store.size > MEMORY_LIMIT) {
    const oldest = store.keys().next().value;
    store.delete(oldest);
  }
}

export async function cacheGet(key) {
  const config = upstash();
  if (config) {
    try {
      const response = await fetch(`${config.url}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${config.token}` },
        signal: AbortSignal.timeout(1500),
      });
      if (response.ok) {
        const body = await response.json();
        if (typeof body.result === 'string') {
          const value = JSON.parse(body.result);
          memorySet(key, value, 60);
          return value;
        }
      }
    } catch {
      // Fall through to the in-memory cache — Redis must never break a request.
    }
  }
  return memoryGet(key);
}

export async function cacheSet(key, value, ttlSeconds = 60) {
  memorySet(key, value, ttlSeconds);

  const config = upstash();
  if (config) {
    try {
      await fetch(`${config.url}/set/${encodeURIComponent(key)}?EX=${ttlSeconds}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.token}`,
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify(value),
        signal: AbortSignal.timeout(1500),
      });
    } catch {
      // Cache writes are best-effort.
    }
  }
}

export function cacheClearMemory() {
  memory().clear();
}
