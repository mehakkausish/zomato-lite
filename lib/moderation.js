/**
 * Synchronous Trust & Safety checks. Pure functions — safe to unit test.
 *
 * Two tiers:
 *  1. Hard block (profanity / abuse): never stored; the form shows a gentle
 *     inline prompt and keeps everything the diner typed.
 *  2. Soft flag (links, phone numbers, shouting, spam phrasing): stored as
 *     PENDING_MODERATION and routed to the manual moderation queue.
 */

const BLOCKED_WORDS = [
  // English
  'fuck', 'fucked', 'fucker', 'fucking', 'motherfucker', 'shit', 'shitty', 'bullshit',
  'bitch', 'bitches', 'bastard', 'asshole', 'assholes', 'dick', 'dickhead', 'cunt',
  'pussy', 'whore', 'slut', 'nigger', 'nigga', 'faggot', 'retard', 'retarded',
  'rape', 'rapist', 'porn', 'sex', 'nude', 'nudes',
  // Hindi / Hinglish (transliterated)
  'chutiya', 'chutiye', 'chutya', 'madarchod', 'madarchood', 'bhenchod', 'behenchod',
  'bhosdike', 'bhosdi', 'bhosda', 'randi', 'randwa', 'harami', 'haramkhor', 'kanjar',
  'kutta', 'kutte', 'kutti', 'kamina', 'kamine', 'saala', 'saali', 'gandu', 'gaand',
  'lodu', 'chodu', 'jhatu', 'tatti', 'haggu', 'bhadwa', 'bhadwe', 'gashti',
  'lund', 'choot', 'chut', 'bkl', 'bhosd',
];

function escapeRegex(char) {
  return char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Each letter may repeat, so "fuuuck" and "chutiyaaa" are still caught. */
const BLOCKED_PATTERNS = BLOCKED_WORDS.map((word) => {
  const source = [...word].map((letter) => `${escapeRegex(letter)}+`).join('');
  return new RegExp(`^${source}$`);
});

const LEET_MAP = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i',
};

/**
 * Normalises text for abuse matching:
 * lowercase, leetspeak folded, zero-width stripped, and single-character
 * separators between letters removed ("f.u.c.k" → "fuck").
 */
export function normalizeForAbuse(text) {
  let value = String(text || '')
    .normalize('NFKC')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .toLowerCase()
    .replace(/[0134578@$!]/g, (char) => LEET_MAP[char] || char);

  // Join letters split by . _ * - with single-character separators.
  value = value.replace(/([a-z0-9])[._*\-](?=[a-z0-9])/g, '$1');
  value = value.replace(/([a-z0-9])[._*\-](?=[a-z0-9])/g, '$1');
  return value;
}

/** Returns the matched blocked word, or null when the text is clean. */
export function findProfanity(text) {
  const normalized = normalizeForAbuse(text);
  const tokens = normalized.split(/[^a-z0-9]+/).filter(Boolean);

  for (const token of tokens) {
    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(token)) return pattern.source;
    }
  }

  // Catch spaced-out single letters: "f u c k" or "I f u c k".
  let singleRun = '';
  for (const token of tokens) {
    if (token.length !== 1) {
      singleRun = '';
      continue;
    }
    singleRun += token;
    if (singleRun.length < 3) continue;
    for (let start = 0; start < singleRun.length; start += 1) {
      const candidate = singleRun.slice(start);
      for (const pattern of BLOCKED_PATTERNS) {
        if (pattern.test(candidate)) return pattern.source;
      }
    }
  }

  return null;
}

const SPAM_PATTERNS = [
  { reason: 'link', pattern: /(https?:\/\/|www\.)/i },
  {
    reason: 'link',
    pattern: /[a-z0-9-]+\.(com|net|org|in|co|io|ly|me|shop|xyz|info|biz|ru|link|site|online)(\b|\/)/i,
  },
  { reason: 'email', pattern: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i },
  { reason: 'phone', pattern: /(?:\+?91[\s-]?)?[6-9]\d{9}\b/ },
  { reason: 'phone', pattern: /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/ },
  { reason: 'phone', pattern: /(?:\d[\s-]?){11,}\d/ },
  { reason: 'repeated_chars', pattern: /(.)\1{11,}/ },
  { reason: 'repeated_punctuation', pattern: /[!?]{6,}/ },
  {
    reason: 'spam_phrase',
    pattern: /\b(whatsapp|telegram|dm me|click here|free money|promo code|visit my|subscribe to|follow me|call now|earn money|work from home|instant loan|casino|betting site)\b/i,
  },
];

/** Soft spam signals. Returns a de-duplicated list of reasons. */
export function detectSpam(text) {
  const value = String(text || '');
  const reasons = [];
  for (const { reason, pattern } of SPAM_PATTERNS) {
    if (pattern.test(value) && !reasons.includes(reason)) reasons.push(reason);
  }

  const letters = value.replace(/[^A-Za-z]/g, '');
  if (letters.length >= 30) {
    const upper = value.replace(/[^A-Z]/g, '').length;
    if (upper / letters.length > 0.75) reasons.push('shouting');
  }

  return reasons;
}

/**
 * Decide what to do with a review.
 * @returns {{decision: 'PUBLISHED'|'PENDING_MODERATION'|'BLOCKED', field?: string, reason?: string}}
 */
export function moderateReview({ authorName, comment }) {
  if (findProfanity(authorName)) {
    return { decision: 'BLOCKED', field: 'authorName', reason: 'profanity_name' };
  }
  if (findProfanity(comment)) {
    return { decision: 'BLOCKED', field: 'comment', reason: 'profanity_comment' };
  }

  const spam = detectSpam([comment, authorName].filter(Boolean).join('\n'));
  if (spam.length > 0) {
    return {
      decision: 'PENDING_MODERATION',
      field: 'comment',
      reason: spam.join(','),
    };
  }

  return { decision: 'PUBLISHED' };
}

export const PROFANITY_NOTICE =
  'Please keep feedback respectful so everyone can read it.';
