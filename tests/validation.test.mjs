import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTHOR_MAX,
  COMMENT_MAX,
  COMMENT_MIN,
  cleanAuthorName,
  cleanText,
  parseRestaurantId,
  parseReviewQuery,
  tagsForRating,
  validateReviewInput,
} from '../lib/validation.js';
import { NEGATIVE_TAGS, POSITIVE_TAGS } from '../lib/constants.js';

test('minimal rating-only payload is valid and applies safe defaults', () => {
  const result = validateReviewInput({ rating: 5 });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, {
    rating: 5,
    tags: [],
    comment: null,
    authorName: 'Guest Diner',
    idempotencyKey: null,
  });
});

test('rating is required and must be an integer from 1 to 5', () => {
  for (const rating of [undefined, null, 0, 6, 3.5, 'five', NaN, Infinity]) {
    const result = validateReviewInput({ rating });
    assert.equal(result.ok, false, `rating ${String(rating)} should fail`);
    assert.ok(result.errors.rating);
  }
  for (const rating of [1, 2, 3, 4, 5, '4']) {
    assert.equal(validateReviewInput({ rating }).ok, true, `rating ${String(rating)} should pass`);
  }
});

test('tags are validated against the allowlist, count limit and rating sentiment', () => {
  assert.equal(tagsForRating(4), POSITIVE_TAGS);
  assert.equal(tagsForRating(5), POSITIVE_TAGS);
  assert.equal(tagsForRating(3), NEGATIVE_TAGS);
  assert.equal(tagsForRating(1), NEGATIVE_TAGS);

  const positive = validateReviewInput({
    rating: 5,
    tags: ['Great Taste', 'Fresh & Hot', 'Good Value'],
  });
  assert.equal(positive.ok, true);
  assert.deepEqual(positive.value.tags, ['Great Taste', 'Fresh & Hot', 'Good Value']);

  const threeStar = validateReviewInput({ rating: 3, tags: ['Cold Food', 'Delayed'] });
  assert.equal(threeStar.ok, true);

  assert.equal(validateReviewInput({ rating: 5, tags: ['Cold Food'] }).ok, false);
  assert.equal(validateReviewInput({ rating: 3, tags: ['Great Taste'] }).ok, false);
  assert.equal(
    validateReviewInput({
      rating: 5,
      tags: ['Great Taste', 'Fresh & Hot', 'Good Value', 'Fast Service'],
    }).ok,
    false
  );
  assert.equal(validateReviewInput({ rating: 5, tags: ['Not A Real Tag'] }).ok, false);
  assert.equal(validateReviewInput({ rating: 5, tags: 'Great Taste' }).ok, false);
});

test('duplicate tags are de-duplicated and blank tags ignored', () => {
  const result = validateReviewInput({
    rating: 4,
    tags: ['Great Taste', 'Great Taste', '  ', 'Fast Service'],
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value.tags, ['Great Taste', 'Fast Service']);
});

test('comment is optional, trimmed and must be 10–300 characters when present', () => {
  for (const comment of [undefined, null, '', '    ', '\n\t']) {
    const result = validateReviewInput({ rating: 4, comment });
    assert.equal(result.ok, true);
    assert.equal(result.value.comment, null);
  }

  const tooShort = validateReviewInput({ rating: 4, comment: 'Too short' });
  assert.equal(tooShort.ok, false);
  assert.match(tooShort.errors.comment, /at least 10/i);

  const min = 'a'.repeat(COMMENT_MIN);
  const max = 'a'.repeat(COMMENT_MAX);
  assert.equal(validateReviewInput({ rating: 4, comment: `  ${min}  ` }).ok, true);
  assert.equal(validateReviewInput({ rating: 4, comment: max }).ok, true);
  assert.equal(validateReviewInput({ rating: 4, comment: 'a'.repeat(COMMENT_MAX + 1) }).ok, false);
  assert.equal(validateReviewInput({ rating: 4, comment: 1234567890 }).ok, false);
});

test('comment cleaning strips zero-width and control characters and normalises newlines', () => {
  const raw = 'Great food\u200B and fast service\r\nSecond line\u0007 here';
  const result = validateReviewInput({ rating: 5, comment: raw });
  assert.equal(result.ok, true);
  assert.equal(result.value.comment, 'Great food and fast service\nSecond line here');
  assert.equal(cleanText('  hello\uFEFF world  '), 'hello world');
});

test('display name is cleaned, optional and capped at 40 characters', () => {
  assert.equal(cleanAuthorName('  Asha   Kaur \n '), 'Asha Kaur');
  assert.equal(validateReviewInput({ rating: 5, authorName: '   ' }).value.authorName, 'Guest Diner');
  assert.equal(validateReviewInput({ rating: 5, authorName: 'A'.repeat(AUTHOR_MAX) }).ok, true);
  const tooLong = validateReviewInput({ rating: 5, authorName: 'A'.repeat(AUTHOR_MAX + 1) });
  assert.equal(tooLong.ok, false);
  assert.ok(tooLong.errors.authorName);
  assert.equal(validateReviewInput({ rating: 5, authorName: 42 }).ok, false);
});

test('idempotency key accepts URL-safe strings between 8 and 100 characters', () => {
  assert.equal(validateReviewInput({ rating: 5, idempotencyKey: 'abc_DEF-123' }).value.idempotencyKey, 'abc_DEF-123');
  assert.equal(validateReviewInput({ rating: 5, idempotencyKey: 'short' }).ok, false);
  assert.equal(validateReviewInput({ rating: 5, idempotencyKey: 'has spaces inside' }).ok, false);
  assert.equal(validateReviewInput({ rating: 5, idempotencyKey: 'x'.repeat(101) }).ok, false);
});

test('malformed payloads fail gracefully instead of throwing', () => {
  for (const payload of [null, undefined, 'text', 42, [], { rating: 5, tags: [null] }]) {
    const result = validateReviewInput(payload);
    assert.equal(result.ok, false);
  }
});

test('parseReviewQuery applies defaults and clamps invalid values', () => {
  const defaults = parseReviewQuery(new URLSearchParams());
  assert.equal(defaults.filter, 'all');
  assert.equal(defaults.sort, 'recent');
  assert.equal(defaults.limit, 10);
  assert.equal(defaults.cursor, null);

  const valid = parseReviewQuery(
    new URLSearchParams('filter=critical&sort=helpful&limit=20&cursor=abc')
  );
  assert.deepEqual(valid, {
    filter: 'critical',
    sort: 'helpful',
    limit: 20,
    cursor: 'abc',
    filterValid: true,
    sortValid: true,
  });

  const badFilter = parseReviewQuery(new URLSearchParams('filter=weird&sort=nope&limit=500'));
  assert.equal(badFilter.filter, 'all');
  assert.equal(badFilter.sort, 'recent');
  assert.equal(badFilter.limit, 10);
  assert.equal(badFilter.filterValid, false);
  assert.equal(badFilter.sortValid, false);
});

test('parseRestaurantId accepts positive integers only', () => {
  assert.equal(parseRestaurantId('1'), 1);
  assert.equal(parseRestaurantId(5), 5);
  for (const raw of ['0', '-1', 'abc', '1.5', '1e3', '', null, undefined, '999999999999']) {
    assert.equal(parseRestaurantId(raw), null, `${String(raw)} should be rejected`);
  }
});
