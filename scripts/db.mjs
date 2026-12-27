#!/usr/bin/env node
/**
 * Database setup, seeding and moderation CLI.
 *
 *   npm run db:setup            create schema + seed (only when empty)
 *   npm run db:reset -- --yes   drop tables, recreate and reseed (dev only)
 *   npm run db:moderate -- list
 *   npm run db:moderate -- approve <review-id>
 *   npm run db:moderate -- reject <review-id>
 */
import { query, transaction } from '../lib/db.js';
import {
  listModerationQueue,
  moderateReviewByAdmin,
  summaryFromRow,
} from '../lib/reviews.js';
import { REVIEW_STATUS } from '../lib/constants.js';
import { restaurantSeed, buildSeedReviews } from './seed-data.mjs';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS restaurants (
     id integer PRIMARY KEY,
     name text NOT NULL,
     cuisine text NOT NULL,
     area text NOT NULL,
     city text NOT NULL DEFAULT 'Ludhiana',
     address text NOT NULL,
     eta text NOT NULL,
     price_for_two integer NOT NULL CHECK (price_for_two >= 0),
     emoji text NOT NULL,
     accent text NOT NULL,
     tagline text NOT NULL,
     menu jsonb NOT NULL DEFAULT '[]'::jsonb,
     avg_rating numeric(2,1) NOT NULL DEFAULT 0,
     review_count integer NOT NULL DEFAULT 0,
     rating_sum integer NOT NULL DEFAULT 0,
     rating_buckets integer[] NOT NULL DEFAULT '{0,0,0,0,0}',
     cache_version integer NOT NULL DEFAULT 1,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS reviews (
     review_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     restaurant_id integer NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
     user_id text,
     ip_hash text,
     author_name varchar(40) NOT NULL,
     rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
     tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 3),
     comment text CHECK (comment IS NULL OR char_length(comment) <= 300),
     is_verified_order boolean NOT NULL DEFAULT false,
     status text NOT NULL DEFAULT 'PUBLISHED'
       CHECK (status IN ('PUBLISHED', 'PENDING_MODERATION', 'HIDDEN')),
     idempotency_key text,
     helpful_count integer NOT NULL DEFAULT 0 CHECK (helpful_count >= 0),
     moderation_note text,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS reviews_idempotency_idx
     ON reviews (restaurant_id, idempotency_key)
     WHERE idempotency_key IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS reviews_restaurant_recent_idx
     ON reviews (restaurant_id, status, created_at DESC, review_id DESC)`,
  `CREATE INDEX IF NOT EXISTS reviews_restaurant_rating_idx
     ON reviews (restaurant_id, status, rating)`,
  `CREATE INDEX IF NOT EXISTS reviews_restaurant_helpful_idx
     ON reviews (restaurant_id, status, helpful_count DESC, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS reviews_user_rate_idx
     ON reviews (user_id, restaurant_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS reviews_ip_rate_idx
     ON reviews (ip_hash, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS analytics_events (
     id bigserial PRIMARY KEY,
     event_name text NOT NULL,
     properties jsonb NOT NULL DEFAULT '{}'::jsonb,
     session_id text,
     user_id text,
     ip_hash text,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS analytics_events_name_time_idx
     ON analytics_events (event_name, created_at DESC)`,
];

async function createSchema() {
  for (const statement of SCHEMA) {
    await query(statement);
  }
}

async function seedDatabase() {
  const now = new Date();

  for (const restaurant of restaurantSeed) {
    const reviews = buildSeedReviews(restaurant, now);
    const summary = reviews.reduce(
      (acc, review) => {
        acc.count += 1;
        acc.sum += review.rating;
        acc.buckets[review.rating - 1] += 1;
        return acc;
      },
      { count: 0, sum: 0, buckets: [0, 0, 0, 0, 0] }
    );
    const avg = summary.count === 0 ? 0 : Math.round((summary.sum / summary.count) * 10) / 10;

    await transaction((txn) => {
      const queries = [
        txn(
          `INSERT INTO restaurants
             (id, name, cuisine, area, city, address, eta, price_for_two, emoji, accent,
              tagline, menu, avg_rating, review_count, rating_sum, rating_buckets, cache_version)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15,$16::int[],1)`,
          [
            restaurant.id,
            restaurant.name,
            restaurant.cuisine,
            restaurant.area,
            restaurant.city,
            restaurant.address,
            restaurant.eta,
            restaurant.priceForTwo,
            restaurant.emoji,
            restaurant.accent,
            restaurant.tagline,
            JSON.stringify(restaurant.menu),
            avg,
            summary.count,
            summary.sum,
            summary.buckets,
          ]
        ),
      ];

      if (reviews.length > 0) {
        const params = [];
        const rows = reviews.map((review, index) => {
          const base = index * 10;
          params.push(
            review.reviewId,
            review.restaurantId,
            review.authorName,
            review.rating,
            review.tags,
            review.comment,
            review.isVerifiedOrder,
            review.status,
            review.helpfulCount,
            review.createdAt.toISOString()
          );
          return `($${base + 1}::uuid, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}::text[], $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}::timestamptz)`;
        });

        queries.push(
          txn(
            `INSERT INTO reviews
               (review_id, restaurant_id, author_name, rating, tags, comment,
                is_verified_order, status, helpful_count, created_at)
             VALUES ${rows.join(', ')}`,
            params
          )
        );
      }

      return queries;
    });

    console.log(
      `  seeded #${restaurant.id} ${restaurant.name} — ${summary.count} reviews, avg ${avg.toFixed(1)}`
    );
  }
}

async function seedIfEmpty() {
  const rows = await query('SELECT count(*)::int AS count FROM restaurants');
  if (Number(rows[0].count) > 0) {
    console.log('Database already has restaurants — skipping seed. Use "npm run db:reset -- --yes" to rebuild.');
    return;
  }
  console.log('Seeding Zomato Lite catalogue…');
  await seedDatabase();
}

async function resetDatabase() {
  if (!process.argv.includes('--yes')) {
    console.error('Refusing to drop tables without --yes. Run: npm run db:reset -- --yes');
    process.exit(1);
  }
  console.log('Dropping existing tables…');
  await query('DROP TABLE IF EXISTS analytics_events, reviews, restaurants CASCADE');
  await createSchema();
  console.log('Seeding fresh data…');
  await seedDatabase();
}

async function printHealth() {
  const rows = await query(
    `SELECT id, name, avg_rating, review_count, rating_buckets FROM restaurants ORDER BY id`
  );
  for (const row of rows) {
    const summary = summaryFromRow(row);
    console.log(
      `  #${row.id} ${row.name}: ${summary.avgRating.toFixed(1)}★ · ${summary.reviewCount} reviews · buckets [${summary.ratingBuckets.join(', ')}]`
    );
  }
  const statuses = await query(
    `SELECT status, count(*)::int AS count FROM reviews GROUP BY status ORDER BY status`
  );
  console.log('  statuses:', statuses.map((row) => `${row.status}=${row.count}`).join(', '));
}

async function runModeration() {
  const [command, id] = process.argv.slice(3);
  if (!command || command === 'list') {
    const status = ['PUBLISHED', 'PENDING_MODERATION', 'HIDDEN'].includes(id)
      ? id
      : REVIEW_STATUS.PENDING;
    const reviews = await listModerationQueue(status);
    console.log(`${status}: ${reviews.length} review(s)`);
    for (const review of reviews) {
      console.log(
        `  ${review.id} · restaurant #${review.restaurantId} · ${review.rating}★ · ${review.authorName} · ${review.createdAt}`
      );
      if (review.comment) console.log(`    "${review.comment}"`);
      if (review.moderationNote) console.log(`    flags: ${review.moderationNote}`);
    }
    return;
  }
  if ((command === 'approve' || command === 'reject') && id) {
    const result = await moderateReviewByAdmin(id, command);
    if (result.notFound) {
      console.error('Review not found.');
      process.exit(1);
    }
    console.log(`${command}d ${id}: status=${result.review.status}, changed=${result.changed}`);
    console.log('  summary:', result.summary);
    return;
  }
  console.error('Usage: npm run db:moderate -- list | approve <id> | reject <id>');
  process.exit(1);
}

async function main() {
  const command = process.argv[2] || 'setup';
  if (command === 'setup') {
    console.log('Creating schema (if not present)…');
    await createSchema();
    await seedIfEmpty();
    await printHealth();
  } else if (command === 'reset') {
    await resetDatabase();
    await printHealth();
  } else if (command === 'moderate') {
    await runModeration();
  } else {
    console.error(`Unknown command: ${command}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Database command failed:', error.message);
  process.exit(1);
});
