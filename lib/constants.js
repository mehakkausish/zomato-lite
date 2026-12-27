export const POSITIVE_TAGS = [
  'Great Taste',
  'Fresh & Hot',
  'Good Value',
  'Neat Packaging',
  'Fast Service',
];

export const NEGATIVE_TAGS = [
  'Cold Food',
  'Small Portion',
  'Too Spicy/Bland',
  'Delayed',
  'Poor Packaging',
];

export const ALL_TAGS = [...POSITIVE_TAGS, ...NEGATIVE_TAGS];

export const FILTERS = ['all', 'recent', 'positive', 'critical'];
export const SORTS = ['recent', 'helpful'];

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 20;

/** "Recent" filter window. */
export const RECENT_WINDOW_DAYS = 30;

/** One active review per diner per restaurant per 24 hours. */
export const REVIEW_COOLDOWN_HOURS = 24;

/** Velocity guard for suspicious bursts across outlets. */
export const VELOCITY_LIMIT_PER_HOUR = 6;

export const REVIEW_STATUS = {
  PUBLISHED: 'PUBLISHED',
  PENDING: 'PENDING_MODERATION',
  HIDDEN: 'HIDDEN',
};

/** Analytics events accepted by POST /api/v1/events. */
export const EVENT_NAMES = [
  'review_list_viewed',
  'review_filter_applied',
  'review_load_more_clicked',
  'review_compose_started',
  'review_rating_selected',
  'review_tag_toggled',
  'review_submitted_success',
  'review_submitted_failed',
  'add_to_cart',
];

export const TAGS_BY_SENTIMENT = {
  positive: POSITIVE_TAGS,
  negative: NEGATIVE_TAGS,
};
