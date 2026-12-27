# Zomato Lite — Restaurant Reviews

> Honest reviews, fast decisions. A review listing and submission experience built for low-bandwidth phones and mid-tier devices.

**Live:** https://zomato-lite-three-jade.vercel.app

Zomato Lite is a small two-page review product (listing + submission) wrapped in a restaurant menu page, backed by Neon PostgreSQL and one serverless API. The frontend is plain HTML, CSS and JavaScript — no framework, no chart library, no icon font, no external images.

## Routes

| Route | Page |
| --- | --- |
| `/` | Outlet discovery — 5 Ludhiana restaurants with live rating summaries |
| `/restaurant/:id` | Restaurant page: menu, clickable rating pill, "Rate this restaurant" CTA and bottom review banner |
| `/restaurant/:id/reviews` | Reviews listing (`?filter=all\|recent\|positive\|critical&sort=recent\|helpful`) |
| `/restaurant/:id/reviews/new` | Review compose form |

Seeded outlets:

| # | Restaurant | Reviews | Rating | Buckets 1★→5★ |
| - | --- | --- | --- | --- |
| 1 | Ludhiana Burrito | 128 | 4.3 | 4, 6, 12, 31, 75 |
| 2 | Amritsari Dhaba | 64 | 4.4 | 1, 2, 6, 15, 40 |
| 3 | Lassi Lane Café | 36 | 4.1 | 1, 2, 5, 12, 16 |
| 4 | Sector 32 Chaat Corner | 24 | 3.9 | 1, 2, 4, 8, 9 |
| 5 | Tandoori Trails | 0 | — | empty-state showcase |

## What is implemented

### Reviews listing

- Rating summary with average, star meter, count and **CSS-only 5→1★ distribution bars** (no chart library).
- Filter chips **All / Recent / Positive (4–5★) / Critical (1–2★)** with true counts for every filter regardless of the active one, plus **Recent / Helpful** sort. Filter and sort state lives in the URL so links are shareable.
- Cursor-paginated feed with **Load 10 more** and a `Showing X of Y` counter.
- Review cards: author, avatar initial, **Verified Diner** badge when the seeded order is verified, star rating chip, relative time ("4d ago"), tag chips, and comment text truncated at **160 characters** with a keyboard-accessible **Read more / Show less** toggle.
- Zero-review empty state ("No reviews yet — be the first to review …") and zero-result filter states.
- Sticky **Write a review** CTA on mobile and a sticky sidebar CTA on desktop.
- Full analytics instrumentation (`review_list_viewed`, `review_filter_applied`, `review_load_more_clicked`).

### Compose & submission

- **Required 5★ selector** — 52–61 px targets, labels *Terrible / Poor / Okay / Good / Loved it*, hover preview, arrow-key + Enter/Space keyboard support and proper `radiogroup` semantics.
- **Contextual quick tags** (max 3) — positive tags for 4–5★, negative tags for 1–3★. Changing the rating to the other sentiment clears incompatible tags instead of leaving invalid state.
- Optional comment (10–300 characters) with live counter and clear inline validation, plus a display name field prefilled with a friendly guest alias such as `Guest 533`.
- Submit stays disabled until a rating is chosen; spinner while submitting.
- **Success:** redirects to the listing with `?new=<reviewId>`, highlights and scrolls to the new review, shows a toast and refreshes the rating summary.
- **Draft persistence:** the in-progress review is saved to `sessionStorage` per restaurant, including rating, tags, comment, name, attempt count and idempotency key. Failed network attempts keep everything and offer **Retry** without creating duplicates.
- **Network-drop banner** with a Retry action; the same idempotency key is replayed so a timed-out request that actually landed never double-posts.
- **Profanity (422):** inline field error with the exact message *"Please keep feedback respectful so everyone can read it."*; the form, rating, tags and comment are preserved for editing.
- **Soft spam (202):** redirects to the listing with a "queued for a quick check" notice. The pending review stays out of the public listing and summary until approved.
- **Rate limit (429):** explains the 24-hour rule with the next allowed time and a link back to reviews; the form is preserved.
- **Already reviewed / pending eligibility:** compose banner explains the state and disables submission.

### Backend

- **Neon PostgreSQL** (HTTP driver, no connection pool to exhaust on serverless) with tables `restaurants`, `reviews`, `analytics_events`.
- **Aggregate cache on `restaurants`** — `avg_rating`, `review_count`, `rating_sum` and `rating_buckets` are updated in the same transaction as a review insert/approval/rejection. Listing and catalogue reads never aggregate over all reviews.
- **Cache** — in-memory TTL (60 s) per warm instance, with optional **Upstash Redis REST** shared cache. Cache keys include the restaurant's `cache_version`, so aggregate writes are visible immediately without an explicit invalidation call.
- **Guest identity** — `HttpOnly`, `SameSite=Lax` UUID cookie (`zl_uid`, 1 year) set on first API touch. No login wall.
- **Rate limiting** — one review per guest per restaurant per 24 hours, plus an IP-velocity guard (6 reviews/hour per hashed IP). IPs are stored only as salted hashes (`IP_HASH_SALT`).
- **Idempotency** — `idempotencyKey` in the body or `Idempotency-Key` header, unique per `(restaurant_id, idempotency_key)`. Replays return the original review with `replayed: true` and never double-count.
- **Moderation** — hard-block profanity (comment or display name) with 422 and nothing written; soft-flag spam (links, emails, phone numbers, promo phrasing, shouting, repeated characters/punctuation) into `PENDING_MODERATION` with 202. See [Moderation](#moderation).
- **Admin moderation queue** — protected by `ADMIN_TOKEN`; approve/reject is idempotent and moves aggregate counts atomically.
- **Analytics ingest** — `POST /api/v1/events` accepts only allowlisted event names and sanitises property keys/types; analytics failures never affect the review flow.
- **Security headers** — strict CSP (`self` only), `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies, HSTS via Vercel.

### Performance & accessibility

- Critical path transferred gzip: **app.js ≈ 17.9 KB, styles.css ≈ 11.7 KB, index.html ≈ 1.1 KB** (≈ 30.7 KB total, under the 18 KB JS budget). Budgets are printed by `npm run build`.
- System font stack; zero web fonts, zero external requests, zero images beyond the inline SVG favicon; emoji/gradient tiles for restaurant artwork.
- Minified with esbuild at build time only — the browser still receives plain dependency-free JS/CSS.
- Skeleton loader, `aria-live` regions for toasts/errors/counters, skip link, visible focus styles, ≥ 48 px star targets, `prefers-reduced-motion` handling, no horizontal overflow down to 320 px.
- Content-hashed asset query string (`?v=<buildId>`) on every build.

## Architecture

```
Browser (static SPA in dist/)
   │  fetch /api/v1/*  (same origin)
   ▼
Vercel serverless function  api/index.js   ──►  lib/api.js (router)
                                                   │
                         ┌─────────────────────────┼──────────────────────┐
                         ▼                         ▼                      ▼
                 lib/validation.js        lib/moderation.js        lib/reviews.js
                                                                    │      │
                                                                    ▼      ▼
                                                              Neon Postgres  cache.js
                                                                           (memory / Upstash)
```

- `api/index.js` is the single Vercel function. `vercel.json` rewrites `/api/(.*)` to it while preserving the original URL, so `lib/api.js` routes on the full path.
- `scripts/serve.mjs` is the local preview server. It serves `dist/` with SPA fallback and mounts the **same** `lib/api.js` router, so local and production behaviour match.
- SPA routes are rewritten to `/index.html` in `vercel.json` (do not enable `cleanUrls`; Vercel's rewrite `check` then fails on the overridden `index.html` path).

### Project layout

```
api/index.js            Vercel serverless entry point
lib/api.js              Router, status codes, error mapping
lib/reviews.js          SQL, listing/filter/sort/cursor, submission, moderation, analytics
lib/validation.js       Pure input validation + query parsing
lib/moderation.js       Profanity + spam heuristics
lib/constants.js        Shared tags, filters, limits, event allowlist
lib/cache.js            In-memory TTL + optional Upstash REST cache
lib/db.js               Neon client + transaction helper
lib/http.js             Guest cookie, admin auth, IP hashing, JSON helpers
lib/env.js              Minimal .env loader
app.js / styles.css     Unminified SPA source
index.html              SPA shell (__BUILD_ID__ stamped at build)
scripts/build.mjs       esbuild minify + copy assets → dist/
scripts/serve.mjs       Local preview server
scripts/db.mjs          Schema, seed, reset, moderation CLI
scripts/seed-data.mjs   Deterministic catalogue, menus and 252 reviews
tests/                  node:test unit + DB integration tests
```

## API

Base path: `/api/v1`. JSON in/out. Errors use `{ "error": { "code", "message", "field?", "fields?" } }`.

| Method & path | Purpose |
| --- | --- |
| `GET /health` | `{ ok, db: "up"\|"down", latencyMs }` (503 when DB is down) |
| `GET /restaurants` | Catalogue with cached `summary` on each restaurant |
| `GET /restaurants/:id` | Restaurant + menu sections/items + `summary` |
| `GET /restaurants/:id/reviews` | Listing. Query: `filter=all\|recent\|positive\|critical`, `sort=recent\|helpful`, `cursor=<opaque>`, `limit=1..20` (default 10) |
| `GET /restaurants/:id/reviews/eligibility` | `{ canReview, nextAllowedAt, existingReview }` for the current guest cookie |
| `POST /restaurants/:id/reviews` | Create review. Body: `{ rating, tags?, comment?, authorName?, idempotencyKey? }` |
| `POST /events` | Analytics batch `{ events: [{ name, properties?, sessionId? }] }` → 204 |
| `GET /admin/moderation?status=PENDING_MODERATION` | Moderation queue (requires `Authorization: Bearer <ADMIN_TOKEN>` or `x-admin-token`) |
| `POST /admin/moderation/:reviewId` | Body `{ action: "approve" \| "reject" }` → `{ review, summary, changed }` |

`GET /restaurants/:id/reviews` response:

```json
{
  "restaurant": { "id": 1, "name": "Ludhiana Burrito", "cuisine": "Mexican · Wraps", "area": "Sector 32", "city": "Ludhiana", "emoji": "🌯", "accent": "coral" },
  "summary": { "avgRating": 4.3, "reviewCount": 128, "ratingBuckets": [4, 6, 12, 31, 75] },
  "reviews": [
    { "id": "…", "authorName": "…", "rating": 5, "tags": ["Good Value"], "comment": "…", "isVerifiedOrder": true, "status": "PUBLISHED", "helpfulCount": 3, "createdAt": "…" }
  ],
  "total": 128,
  "nextCursor": "…",
  "filter": "all",
  "sort": "recent",
  "filterCounts": { "all": 128, "recent": 28, "positive": 106, "critical": 10 }
}
```

`POST /restaurants/:id/reviews` status contract:

| Status | When | Body highlights |
| --- | --- | --- |
| `201` | Published | `{ review, summary, pending: false, replayed }` |
| `202` | Soft-flagged for moderation | `{ review, pending: true, replayed, message }` |
| `422` | Validation (`VALIDATION_ERROR`), comment profanity (`PROFANITY_DETECTED`), name profanity (`PROFANITY_NAME`) | `error.field` / `error.fields`; form is preserved client-side |
| `429` | Guest already reviewed in 24 h (`RATE_LIMITED`, includes `nextAllowedAt`, `existingReview`) or IP velocity (`TOO_MANY_REQUESTS`) | — |
| `400` | Malformed JSON (`INVALID_JSON`), invalid filter/sort (`INVALID_QUERY`), invalid cursor (`INVALID_CURSOR`) | — |
| `404` | Unknown restaurant (`RESTAURANT_NOT_FOUND`) | — |

`rating` is required (integer 1–5). `tags` is an allowlist and must match the rating's sentiment (positive tags for 4–5★, negative for 1–3★), max 3. `comment` is optional; when present it must be 10–300 characters after cleaning. `authorName` is optional, max 40 characters, default `Guest Diner`. Validation failures return 422 with all field errors.

Allowed tags:

- **Positive (4–5★):** Great Taste, Fresh & Hot, Good Value, Neat Packaging, Fast Service
- **Negative (1–3★):** Cold Food, Small Portion, Too Spicy/Bland, Delayed, Poor Packaging

Analytics event allowlist: `review_list_viewed`, `review_filter_applied`, `review_load_more_clicked`, `review_compose_started`, `review_rating_selected`, `review_tag_toggled`, `review_submitted_success`, `review_submitted_failed`, `add_to_cart`. Unknown names are dropped; nested objects and non-scalar values are discarded; keys are restricted to a safe identifier pattern and a scalar allowlist.

## Moderation

Rules live in `lib/moderation.js` and are pure functions, unit-tested without a database.

1. **Normalise** — lowercase, fold leetspeak (`1→i`, `0→o`, `@→a`, `$→s`, …), strip zero-width characters and punctuation used as separators, collapse repeated letters so spacing tricks like `f u c k` or `fuuuck` still match.
2. **Hard block** — profanity in `authorName` first (`PROFANITY_NAME`), then in `comment` (`PROFANITY_DETECTED`). English and common Hinglish abuse are covered. Returns **422**, writes nothing, and the client keeps the draft.
3. **Soft flags** — links/domains, email addresses, phone numbers, promo phrases (promo code, WhatsApp, discount, …), SHOUTING and repeated characters/punctuation. Any hit means the review is stored with status `PENDING_MODERATION`, returns **202**, is excluded from public listing and aggregates, and appears in the admin queue with a flag note. Replay of the same idempotency key returns the same pending review.
4. **Publish** — clean reviews are stored as `PUBLISHED` with `is_verified_order = false` (new guest submissions are never marked verified) and aggregates are bumped atomically.

Admin moderation is available via API or CLI:

```bash
# API
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://zomato-lite-three-jade.vercel.app/api/v1/admin/moderation

curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"action":"approve"}' \
  https://zomato-lite-three-jade.vercel.app/api/v1/admin/moderation/<review-id>

# CLI (uses local .env)
npm run db:moderate -- list
npm run db:moderate -- approve <review-id>
npm run db:moderate -- reject <review-id>
```

Approving a pending review publishes it and adds it to the aggregate; rejecting marks it `HIDDEN`. Both are safe to repeat (`changed: false` on repeat).

## Database

```
restaurants
  id (pk), name, cuisine, area, city, address, eta, price_for_two,
  emoji, accent, tagline, menu jsonb,
  avg_rating numeric(2,1), review_count int, rating_sum int,
  rating_buckets int[5], cache_version int, created_at

reviews
  review_id uuid pk, restaurant_id → restaurants(id),
  user_id (guest UUID), ip_hash, author_name, rating (1..5), tags text[] (≤3),
  comment (≤300), is_verified_order bool, status (PUBLISHED|PENDING_MODERATION|HIDDEN),
  idempotency_key, helpful_count, moderation_note, created_at, updated_at
  unique (restaurant_id, idempotency_key) where key is not null
  indexes: (restaurant_id, status, created_at desc), (restaurant_id, status, rating),
           (restaurant_id, status, helpful_count desc), (user_id, …), (ip_hash, …)

analytics_events
  id bigserial, event_name, properties jsonb, session_id, user_id, ip_hash, created_at
```

`rating_buckets` is ordered `[1★, 2★, 3★, 4★, 5★]`; the listing renders bars 5→1 by reading the array in reverse. The API returns `ratingBuckets` in 1★→5★ order.

## Local development

Requirements: Node.js ≥ 20 and a Neon PostgreSQL database.

```bash
cp .env.example .env          # fill in DATABASE_URL, ADMIN_TOKEN, IP_HASH_SALT
npm install
npm run db:setup              # create tables + seed if empty
npm run dev                   # build & serve on http://127.0.0.1:4173
```

Other scripts:

```bash
npm run build                 # minify → dist/ with size report
npm run preview               # serve existing dist/ (no rebuild)
npm run db:reset -- --yes     # drop, recreate and reseed (development only)
npm run db:moderate -- list   # moderation queue in terminal
npm test                      # unit tests + DB integration test
```

`npm test` skips the DB integration test when `DATABASE_URL` is absent. The integration test creates temporary reviews on restaurant #5, exercises create/replay/rate-limit/profanity/spam/admin/analytics, then deletes its rows and recomputes restaurant #5's aggregates back to the real state.

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Neon Postgres connection string (`sslmode=require`) |
| `ADMIN_TOKEN` | yes for admin | Long random string; send as `Authorization: Bearer …`. Admin endpoints return 503 `ADMIN_NOT_CONFIGURED` when unset |
| `IP_HASH_SALT` | recommended | Salt for IP hashing; set a unique value per environment |
| `UPSTASH_REDIS_REST_URL` | optional | Shared TTL cache; omit to use per-instance memory cache only |
| `UPSTASH_REDIS_REST_TOKEN` | optional | Required with the Upstash URL |

`.env` is loaded by `lib/env.js` for local scripts/dev only; real environment variables (e.g. on Vercel) always win. `.env` is git-ignored — never commit secrets.

## Deployment (Vercel)

The live app is a Vercel project named `zomato-lite` with:

- Build command `npm run build`, output directory `dist/`, Node function `api/index.js`.
- Production/preview env vars: `DATABASE_URL`, `ADMIN_TOKEN`, `IP_HASH_SALT` (and Upstash pair if used).
- `vercel.json` rewrites `/api/(.*)` → `/api`, `/restaurant/:id`, `/restaurant/:id/reviews` and `/restaurant/:id/reviews/new` → `/index.html`, and adds security/cache headers.

To deploy your own copy:

```bash
npx vercel link            # create/link a project
npx vercel env add DATABASE_URL production
npx vercel env add ADMIN_TOKEN production
npx vercel env add IP_HASH_SALT production
npx vercel --prod
```

## Testing

- `tests/moderation.test.mjs` — normalisation, profanity incl. leetspeak/spacing/Hinglish, false-positive checks, spam signals, pending vs published decisions.
- `tests/validation.test.mjs` — rating, tag allowlist/sentiment/count, comment length + cleaning, display name, idempotency key format, query parsing, malformed payloads.
- `tests/integration.test.mjs` — real database round-trip: listing contract, cursor paging, filters/sort, 128-seed sanity, publish + aggregate bump + cache version, idempotent replay, 24 h limit, profanity not stored, spam pending + hidden, admin approve/reject idempotency, analytics allowlist/sanitisation, cleanup verification.

```bash
npm test
```

## Performance notes & trade-offs

- **Budgets:** JS shipped gzip is ~17.9 KB (< 18 KB target). The browser makes no external requests. The build fails loudly if `index.html` loses its build-id placeholder.
- **Observed latency (sample, not a formal load test):** warm local listing responses ≈ 280–940 ms with Neon HTTP; a cold first request in dev took ≈ 2–3 s. On Vercel production, sampled listing/catalogue requests were ≈ 280–340 ms warm. The P95 < 1.2 s, API error rate < 0.3% and spam/profanity leak < 1.5% targets are design goals and have not been validated under sustained concurrent load.
- **Cache invalidation:** aggregate writes increment `restaurants.cache_version`; catalogue/list cache keys embed the summed/individual cache version. No explicit invalidation endpoint is needed, and stale reads are bounded by the 60 s TTL.
- **Guest identity:** reviews are tied to an HttpOnly cookie, not an account. Clearing cookies or using another browser bypasses the 24 h per-guest limit, which is why the salted-IP velocity guard exists. This is a deliberate conversion trade-off versus an OTP login wall; a login/OTP flow or stronger device binding would be the next step if abuse becomes material.
- **Soft vs hard moderation:** profanity is always blocked before publish. Spam heuristics only queue for human review rather than auto-rejecting, so false positives cost a short delay instead of a lost review. Moderation is heuristic + admin queue; there is no third-party ML classifier.
- **Helpful votes:** `helpfulCount` is seeded and sortable, but the upvote UI is intentionally out of scope for v1.0 (planned v1.2).
- **Not in v1:** photos/videos, threaded replies, likes, AI review summaries, dish galleries, social profiles, offline sync queue, and editing/deleting your own review (v1.1). The menu cart is a session-only display affordance on the restaurant page, not an ordering backend.
- **Seed data:** deterministic, generated by `scripts/seed-data.mjs`; comments are templates and a subset are intentionally longer than 160 characters (and some tag-only) to exercise truncation and optional-text rendering.
