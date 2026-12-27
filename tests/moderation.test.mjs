import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFANITY_NOTICE,
  detectSpam,
  findProfanity,
  moderateReview,
  normalizeForAbuse,
} from '../lib/moderation.js';

test('normalizeForAbuse folds leetspeak and strips zero-width characters', () => {
  assert.equal(normalizeForAbuse('Sh1t'), 'shit');
  assert.equal(normalizeForAbuse('F.u.c.k'), 'fuck');
  assert.equal(normalizeForAbuse('fu\u200Bck'), 'fuck');
  assert.equal(normalizeForAbuse('@sshole'), 'asshole');
});

test('findProfanity catches English, leetspeak, spacing and Hinglish abuse', () => {
  const blocked = [
    'This is fucking awful',
    'What a sh1t show',
    'absolute b!tch behaviour',
    'f u c k this place',
    'you are a chutiya',
    'madarchod service',
    'bkl restaurant',
    'fuuucking cold food',
  ];
  for (const text of blocked) {
    assert.ok(findProfanity(text), `expected profanity match for: ${text}`);
  }
});

test('findProfanity leaves ordinary words and clean reviews alone', () => {
  const clean = [
    'The classic burrito was delicious and fresh.',
    'Great analysis of the menu — lovely packaging.',
    "I'd order the paneer tikka again in a heartbeat.",
    'Scunthorpe-style place names should not trip the filter: Cockburn Street is fine.',
    'Fresh lime soda, warm gulab jamun and quick service.',
    '',
    null,
  ];
  for (const text of clean) {
    assert.equal(findProfanity(text), null, `unexpected match for: ${text}`);
  }
});

test('profanity in comment is blocked and keeps the exact user-facing notice', () => {
  const result = moderateReview({
    authorName: 'Asha',
    comment: 'The food was cold and fucking terrible.',
  });
  assert.deepEqual(result, {
    decision: 'BLOCKED',
    field: 'comment',
    reason: 'profanity_comment',
  });
  assert.equal(PROFANITY_NOTICE, 'Please keep feedback respectful so everyone can read it.');
});

test('profanity in display name is blocked before the comment is checked', () => {
  const result = moderateReview({
    authorName: 'fucking critic',
    comment: 'Cold food and slow delivery, would not order again.',
  });
  assert.deepEqual(result, {
    decision: 'BLOCKED',
    field: 'authorName',
    reason: 'profanity_name',
  });
});

test('detectSpam flags links, emails, phone numbers, shouting and promo phrasing', () => {
  assert.ok(detectSpam('Check out https://example.com for more').includes('link'));
  assert.ok(detectSpam('Visit cheap-deals-example.com today').includes('link'));
  assert.ok(detectSpam('Mail me at promo@example.com').includes('email'));
  assert.ok(detectSpam('Call 98765 43210 for a discount').includes('phone'));
  assert.ok(detectSpam('Use promo code FREE and WhatsApp me').includes('spam_phrase'));
  assert.ok(detectSpam('AMAZING FOOD AMAZING FOOD AMAZING FOOD AMAZING').includes('shouting'));
  assert.ok(detectSpam('So good!!!!!!!!!!!!!!').includes('repeated_punctuation'));
  assert.ok(detectSpam('soooooooooooo good').includes('repeated_chars'));
  assert.deepEqual(detectSpam('Fresh, hot and tasty. Would order again.'), []);
});

test('soft spam signals route reviews to PENDING_MODERATION instead of blocking', () => {
  const result = moderateReview({
    authorName: 'Diner',
    comment: 'Visit www.cheap-deals-example.com and use promo code FREE for discounts.',
  });
  assert.equal(result.decision, 'PENDING_MODERATION');
  assert.match(result.reason, /link/);
  assert.match(result.reason, /spam_phrase/);
});

test('clean review is published and empty optional text is accepted', () => {
  assert.deepEqual(
    moderateReview({ authorName: 'Meera', comment: 'Loved the burrito bowls, fresh and filling.' }),
    { decision: 'PUBLISHED' }
  );
  assert.deepEqual(moderateReview({ authorName: 'Meera', comment: null }), { decision: 'PUBLISHED' });
  assert.deepEqual(moderateReview({ authorName: 'Meera', comment: '' }), { decision: 'PUBLISHED' });
});
