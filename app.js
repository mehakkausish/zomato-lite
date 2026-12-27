/* Zomato Lite — Reviews
 * Zero-dependency SPA: home, restaurant menu, review listing, review compose.
 * Runs on the same API router locally and on Vercel.
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------------

  const POSITIVE_TAGS = ['Great Taste', 'Fresh & Hot', 'Good Value', 'Neat Packaging', 'Fast Service'];
  const NEGATIVE_TAGS = ['Cold Food', 'Small Portion', 'Too Spicy/Bland', 'Delayed', 'Poor Packaging'];
  const FILTERS = ['all', 'recent', 'positive', 'critical'];
  const PAGE_SIZE = 10;
  const COMMENT_MIN = 10;
  const COMMENT_MAX = 300;
  const AUTHOR_MAX = 40;
  const MAX_TAGS = 3;
  const RATING_LABELS = { 1: 'Terrible', 2: 'Poor', 3: 'Okay', 4: 'Good', 5: 'Loved it' };
  const FILTER_NAMES = { all: 'All', recent: 'Recent', positive: 'Positive', critical: 'Critical' };
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const DRAFT_PREFIX = 'zl_draft_';

  const STAR_PATH =
    'M12 2.6l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.61l-5.88 3.1 1.12-6.55L2.48 9.52l6.58-.96L12 2.6Z';

  const ICON = {
    star: `<svg class="icon icon--star" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" fill="currentColor"/></svg>`,
    arrowRight: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowLeft: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    verified: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".14"/><path d="m7.6 12.2 2.9 2.9 6-6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    shield: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5.2c0 4.3 2.9 8.2 7 9.8 4.1-1.6 7-5.5 7-9.8V6l-7-3Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="m8.7 12 2.2 2.2 4.4-4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    pencil: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.2-10.2a2.2 2.2 0 0 0-3.1-3.1L5 16.9V20Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="m13.6 8.2 2.9 2.9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    plus: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    minus: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    check: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    close: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    clock: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 7.6V12l3 1.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    pin: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.4" fill="currentColor"/></svg>`,
    bag: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.6 8.5h12.8l.9 11.2a1.4 1.4 0 0 1-1.4 1.5H6.1a1.4 1.4 0 0 1-1.4-1.5l.9-11.2Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 9V7a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    alert: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 7.4v5.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="16.4" r="1.2" fill="currentColor"/></svg>`,
    refresh: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 11a7.7 7.7 0 0 0-14-3.8M4.5 4v4.2h4.2M4.5 13a7.7 7.7 0 0 0 14 3.8M19.5 20v-4.2h-4.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    bolt: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 2.4 4.8 13.6h6.1L9.8 21.6l8.4-11.4h-6.1l1.1-7.8Z" fill="currentColor"/></svg>`,
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // ---------------------------------------------------------------------------
  // Small utilities
  // ---------------------------------------------------------------------------

  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value === undefined || value === null ? '' : value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
  }

  function storeGet(storage, key, fallback = null) {
    try {
      const raw = storage.getItem(key);
      return raw === null ? fallback : raw;
    } catch {
      return fallback;
    }
  }

  function storeSet(storage, key, value) {
    try {
      storage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function storeRemove(storage, key) {
    try {
      storage.removeItem(key);
    } catch {
      /* private mode / quota — ignore */
    }
  }

  function jsonGet(storage, key, fallback = null) {
    const raw = storeGet(storage, key, null);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function jsonSet(storage, key, value) {
    return storeSet(storage, key, JSON.stringify(value));
  }

  function createKey() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const random = (Math.random() * 16) | 0;
      const value = char === 'x' ? random : (random & 0x3) | 0x8;
      return value.toString(16);
    });
  }

  function money(value) {
    return `₹${Number(value).toLocaleString('en-IN')}`;
  }

  function timeAgo(iso) {
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return '';
    const diffMinutes = Math.max(0, Math.floor((Date.now() - then) / 60000));
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const hours = Math.floor(diffMinutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    if (days < 365) return `${Math.floor(days / 30)}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
  }

  function exactDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  }

  function dateTimeLong(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'a little later';
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }

  function avatarIndex(name) {
    let sum = 0;
    for (const char of String(name || '')) sum = (sum + char.charCodeAt(0)) % 6;
    return sum;
  }

  function initialOf(name) {
    const match = String(name || '').trim().match(/[a-z0-9]/i);
    return match ? match[0].toUpperCase() : 'G';
  }

  function starsRow(count) {
    return Array.from({ length: 5 }, (_, index) => `<span class="star-glyph${index < count ? ' is-on' : ''}">${ICON.star}</span>`).join('');
  }

  function starMeter(average, extraClass = '') {
    const safe = Math.max(0, Math.min(5, Number(average) || 0));
    const width = Math.round((safe / 5) * 1000) / 10;
    return `<span class="star-meter ${extraClass}" role="img" aria-label="${safe.toFixed(1)} out of 5 stars">
      <span class="star-meter__base">${starsRow(5)}</span>
      <span class="star-meter__fill" style="width:${width}%"><span class="star-meter__row">${starsRow(5)}</span></span>
    </span>`;
  }

  function setMeta(title, description) {
    document.title = title;
    if (description) {
      const meta = $('meta[name="description"]');
      if (meta) meta.setAttribute('content', description);
    }
  }

  // ---------------------------------------------------------------------------
  // API client
  // ---------------------------------------------------------------------------

  class ApiError extends Error {
    constructor(message, details = {}) {
      super(message);
      this.name = 'ApiError';
      this.status = details.status || 0;
      this.code = details.code || 'NETWORK_ERROR';
      this.field = details.field || null;
      this.fields = details.fields || null;
      this.details = details.details || null;
    }
  }

  async function api(path, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeout || 12000);
    try {
      const response = await fetch(path, {
        method: options.method || 'GET',
        headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
        body: options.body,
        credentials: 'same-origin',
        signal: controller.signal,
      });
      const text = await response.text();
      let data = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }
      }
      if (!response.ok) {
        const error = (data && data.error) || {};
        throw new ApiError(error.message || 'Something went wrong. Please try again.', {
          status: response.status,
          code: error.code || 'HTTP_ERROR',
          field: error.field,
          fields: error.fields,
          details: error,
        });
      }
      return data;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error && error.name === 'AbortError') {
        throw new ApiError('The request timed out. Check your connection and try again.', { code: 'TIMEOUT' });
      }
      throw new ApiError('Could not reach Zomato Lite. Check your connection and try again.', { code: 'NETWORK_ERROR' });
    } finally {
      clearTimeout(timeout);
    }
  }

  // ---------------------------------------------------------------------------
  // Analytics: queued, batched, sent with sendBeacon so nothing blocks the UI
  // ---------------------------------------------------------------------------

  const analytics = { queue: [], timer: null, sessionId: null };

  function analyticsSession() {
    if (analytics.sessionId) return analytics.sessionId;
    let id = storeGet(sessionStorage, 'zl_sid', null);
    if (!id) {
      id = createKey();
      storeSet(sessionStorage, 'zl_sid', id);
    }
    analytics.sessionId = id;
    return id;
  }

  function track(name, properties = {}) {
    analytics.queue.push({ name, properties, sessionId: analyticsSession() });
    if (!analytics.timer) analytics.timer = setTimeout(() => flushAnalytics(), 300);
  }

  function flushAnalytics() {
    if (analytics.timer) {
      clearTimeout(analytics.timer);
      analytics.timer = null;
    }
    if (analytics.queue.length === 0) return;
    const events = analytics.queue.splice(0, 20);
    const payload = JSON.stringify({ events });
    try {
      if (navigator.sendBeacon) {
        const sent = navigator.sendBeacon('/api/v1/events', new Blob([payload], { type: 'application/json' }));
        if (sent) return;
      }
    } catch {
      /* fall through to fetch */
    }
    try {
      fetch('/api/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        credentials: 'same-origin',
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* analytics must never break the app */
    }
  }

  window.addEventListener('pagehide', flushAnalytics);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAnalytics();
  });

  // ---------------------------------------------------------------------------
  // App state, routing and toasts
  // ---------------------------------------------------------------------------

  const state = {
    route: null,
    renderToken: 0,
    home: null,
    restaurant: null,
    cart: {},
    listing: null,
    compose: null,
    sheetOpen: false,
  };

  function parseRoute() {
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const search = location.search || '';
    if (pathname === '/' || pathname === '/index.html') return { name: 'home', search };

    let match = /^\/restaurant\/(\d+)$/.exec(pathname);
    if (match) return { name: 'restaurant', id: match[1], search };

    match = /^\/restaurant\/(\d+)\/reviews$/.exec(pathname);
    if (match) return { name: 'reviews', id: match[1], search };

    match = /^\/restaurant\/(\d+)\/reviews\/new$/.exec(pathname);
    if (match) return { name: 'compose', id: match[1], search };

    return { name: 'notFound', search };
  }

  function navigate(url, options = {}) {
    const target = new URL(url, location.origin);
    if (target.origin !== location.origin) {
      location.href = url;
      return;
    }
    const next = target.pathname + target.search + target.hash;
    const current = location.pathname + location.search + location.hash;
    if (next === current) {
      handleRoute();
      return;
    }
    if (options.replace) history.replaceState({}, '', next);
    else history.pushState({}, '', next);
    handleRoute();
  }

  function handleRoute() {
    const route = parseRoute();
    state.route = route;
    state.renderToken += 1;
    const token = state.renderToken;
    state.home = null;
    state.restaurant = null;
    state.listing = null;
    state.compose = null;
    closeSheet();
    window.scrollTo(0, 0);
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }

    if (route.name === 'home') renderHome(token);
    else if (route.name === 'restaurant') renderRestaurant(token, route);
    else if (route.name === 'reviews') renderReviews(token, route);
    else if (route.name === 'compose') renderCompose(token, route);
    else renderNotFound();
  }

  function showToast(message, type = 'success') {
    const region = $('#toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');
    const icon = type === 'error' ? ICON.alert : ICON.verified;
    toast.innerHTML = `<span class="toast__icon">${icon}</span><span class="toast__text">${esc(message)}</span>`;
    region.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 260);
    }, 4200);
  }

  // ---------------------------------------------------------------------------
  // Home / outlet discovery
  // ---------------------------------------------------------------------------

  function ratingPill(summary, extraClass = '') {
    if (!summary || summary.reviewCount === 0) {
      return `<span class="rating-pill rating-pill--new ${extraClass}"><span class="rating-pill__new">New</span><span class="rating-pill__sep">·</span><span>No reviews yet</span></span>`;
    }
    return `<span class="rating-pill ${extraClass}">
      <span class="rating-pill__star">${ICON.star}</span>
      <strong>${Number(summary.avgRating).toFixed(1)}</strong>
      <span class="rating-pill__sep">·</span>
      <span class="rating-pill__count">${summary.reviewCount} review${summary.reviewCount === 1 ? '' : 's'}</span>
    </span>`;
  }

  function homeSkeletonMarkup() {
    return `<div class="page page--wide">
      <div class="boot-shell" role="status" aria-label="Loading outlets">
        <div class="boot-pulse boot-pulse--hero"></div>
        <div class="skeleton-grid">${'<div class="boot-pulse boot-pulse--card"></div>'.repeat(4)}</div>
      </div>
    </div>`;
  }

  function errorMarkup(title, message, retryAction = 'retry-route') {
    return `<div class="page page--narrow">
      <section class="state-card state-card--center">
        <div class="state-tile state-tile--warn">${ICON.alert}</div>
        <h1>${esc(title)}</h1>
        <p>${esc(message)}</p>
        <button type="button" class="btn btn-primary" data-action="${retryAction}">${ICON.refresh} Try again</button>
      </section>
    </div>`;
  }

  function homeMarkup(restaurants) {
    if (!restaurants || restaurants.length === 0) {
      return `<div class="page page--narrow"><section class="state-card state-card--center">
        <div class="state-tile">🍽️</div><h1>No outlets here yet</h1>
        <p>We're still setting the table in Ludhiana. Check back soon.</p>
      </section></div>`;
    }

    const hero = restaurants.find((item) => item.id === 1) || restaurants.find((item) => item.summary.reviewCount > 0) || restaurants[0];
    const heroAvg = hero.summary.reviewCount > 0 ? Number(hero.summary.avgRating).toFixed(1) : 'New';

    const cards = restaurants.map((restaurant) => {
      const summary = restaurant.summary;
      return `<a class="outlet-card" href="/restaurant/${restaurant.id}">
        <div class="outlet-art accent-${esc(restaurant.accent)}">
          <span class="outlet-emoji" aria-hidden="true">${esc(restaurant.emoji)}</span>
          <span class="outlet-eta">${ICON.clock} ${esc(restaurant.eta)}</span>
        </div>
        <div class="outlet-body">
          <div class="outlet-title-row">
            <h3>${esc(restaurant.name)}</h3>
            ${ratingPill(summary)}
          </div>
          <p class="outlet-cuisine">${esc(restaurant.cuisine)}</p>
          <p class="outlet-meta">${esc(restaurant.area)} · ${money(restaurant.priceForTwo)} for two</p>
          <p class="outlet-tagline">${esc(restaurant.tagline)}</p>
          <span class="outlet-link">${summary.reviewCount > 0 ? 'Read reviews' : 'Be the first to review'} ${ICON.arrowRight}</span>
        </div>
      </a>`;
    }).join('');

    return `<div class="page page--wide home-page">
      <section class="home-hero">
        <div class="hero-copy">
          <span class="eyebrow"><span class="eyebrow__dot"></span>Zomato Lite · Ludhiana</span>
          <h1>Order with confidence,<br /><em>not guesswork.</em></h1>
          <p class="hero-lede">Honest reviews from diners who've been there. See the why behind every rating in seconds — or add your own before the chai gets cold.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="/restaurant/1">Explore Ludhiana Burrito ${ICON.arrowRight}</a>
            <a class="btn btn-ghost btn-lg" href="/restaurant/1/reviews">Read reviews</a>
          </div>
          <dl class="hero-proof">
            <div><dt>${heroAvg}<span class="hero-proof__star">★</span></dt><dd>Diner rating at ${esc(hero.name)}</dd></div>
            <div><dt>${hero.summary.reviewCount}</dt><dd>Honest reviews and counting</dd></div>
            <div><dt>~10s</dt><dd>To share your own take</dd></div>
          </dl>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="hero-blob"></div>
          <div class="hero-card hero-card--main">
            <span class="hero-card__label">Loved by Ludhiana</span>
            <div class="hero-card__score"><strong>${heroAvg}</strong><span class="hero-card__star">★</span></div>
            <div class="hero-card__meter">${hero.summary.reviewCount > 0 ? starMeter(hero.summary.avgRating, 'star-meter--xl') : ''}</div>
            <p>${hero.summary.reviewCount} diners shared their take on ${esc(hero.name)}</p>
            <div class="hero-card__tags"><span>Great Taste</span><span>Fresh &amp; Hot</span><span>Good Value</span></div>
          </div>
          <div class="hero-card hero-card--float hero-card--top">
            <span class="hero-card__emoji">🌯</span>
            <div><strong>Butter Chicken Burrito</strong><span>Bestseller · ${money(269)}</span></div>
          </div>
          <div class="hero-card hero-card--float hero-card--bottom">
            <p class="hero-quote">“Finally, reviews I can finish before I finish deciding.”</p>
            <span class="hero-quote-by"><span class="avatar avatar--1 avatar--xs">M</span> Meera K. · Ludhiana</span>
          </div>
        </div>
      </section>

      <section class="value-strip" aria-label="Why Zomato Lite reviews are different">
        <div class="value-item"><span class="value-icon value-icon--red">${ICON.bolt}</span><div><strong>Scannable in seconds</strong><span>Ratings, tags and the short version — no essays.</span></div></div>
        <div class="value-item"><span class="value-icon value-icon--green">${ICON.shield}</span><div><strong>Screened for spam</strong><span>Every review is checked before it goes live.</span></div></div>
        <div class="value-item"><span class="value-icon value-icon--amber">${ICON.pencil}</span><div><strong>No login wall</strong><span>Rate, tap what stood out and submit in ~10 seconds.</span></div></div>
      </section>

      <section class="outlets-section">
        <div class="section-head">
          <div><span class="eyebrow">Popular near you</span><h2>Pick an outlet, read the room.</h2></div>
          <span class="section-note">${ICON.pin} Sector 32 · Ludhiana</span>
        </div>
        <div class="outlet-grid">${cards}</div>
      </section>
    </div>`;
  }

  async function renderHome(token) {
    setMeta('Zomato Lite — Honest reviews, fast decisions', 'Read honest diner reviews and share yours in under 15 seconds.');
    $('#main').innerHTML = homeSkeletonMarkup();
    try {
      const data = await api('/api/v1/restaurants');
      if (token !== state.renderToken) return;
      state.home = { restaurants: data.restaurants };
      $('#main').innerHTML = homeMarkup(data.restaurants);
    } catch (error) {
      if (token !== state.renderToken) return;
      $('#main').innerHTML = errorMarkup('We could not load outlets', error.message);
    }
  }

  // ---------------------------------------------------------------------------
  // Restaurant page + lightweight cart
  // ---------------------------------------------------------------------------

  function restaurantSkeletonMarkup() {
    return `<div class="page page--wide">
      <div class="boot-shell" role="status" aria-label="Loading restaurant">
        <div class="boot-pulse boot-pulse--restaurant"></div>
        <div class="skeleton-cols"><div class="boot-pulse boot-pulse--card"></div><div class="boot-pulse boot-pulse--card"></div></div>
      </div>
    </div>`;
  }

  function menuItems(restaurant) {
    return restaurant.menu.flatMap((category) => category.items || []);
  }

  function loadCart(restaurantId) {
    const saved = jsonGet(sessionStorage, `zl_cart_${restaurantId}`, {});
    const clean = {};
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      for (const [key, value] of Object.entries(saved)) {
        const qty = Number(value);
        if (Number.isInteger(qty) && qty > 0 && qty <= 20) clean[key] = qty;
      }
    }
    state.cart = clean;
  }

  function saveCart() {
    if (!state.restaurant) return;
    jsonSet(sessionStorage, `zl_cart_${state.restaurant.id}`, state.cart);
  }

  function cartCount() {
    return Object.values(state.cart).reduce((sum, qty) => sum + qty, 0);
  }

  function cartTotal() {
    if (!state.restaurant) return 0;
    const items = menuItems(state.restaurant);
    return items.reduce((sum, item) => sum + (state.cart[item.id] || 0) * item.price, 0);
  }

  function cartLines() {
    if (!state.restaurant) return [];
    return menuItems(state.restaurant)
      .filter((item) => state.cart[item.id] > 0)
      .map((item) => ({ item, qty: state.cart[item.id] }));
  }

  function dietMark(veg) {
    return `<span class="diet-mark ${veg ? 'diet-mark--veg' : 'diet-mark--nonveg'}" title="${veg ? 'Vegetarian' : 'Non-vegetarian'}" aria-label="${veg ? 'Vegetarian' : 'Non-vegetarian'}"><span></span></span>`;
  }

  function dishControlMarkup(item) {
    const qty = state.cart[item.id] || 0;
    if (qty === 0) {
      return `<button type="button" class="add-btn" data-action="cart-add" data-item-id="${esc(item.id)}" aria-label="Add ${esc(item.name)} to cart">ADD</button>`;
    }
    return `<div class="stepper" role="group" aria-label="Quantity for ${esc(item.name)}">
      <button type="button" class="stepper__btn" data-action="cart-dec" data-item-id="${esc(item.id)}" aria-label="Remove one ${esc(item.name)}">${ICON.minus}</button>
      <span class="stepper__qty" aria-live="polite">${qty}</span>
      <button type="button" class="stepper__btn" data-action="cart-inc" data-item-id="${esc(item.id)}" aria-label="Add one more ${esc(item.name)}">${ICON.plus}</button>
    </div>`;
  }

  function menuMarkup(restaurant) {
    return restaurant.menu.map((category) => {
      const items = (category.items || []).map((item) => `<article class="dish-card" data-item-id="${esc(item.id)}">
        <div class="dish-info">
          <div class="dish-badges">
            ${dietMark(item.veg)}
            ${item.bestseller ? `<span class="dish-badge dish-badge--best"><span aria-hidden="true">★</span> Bestseller</span>` : ''}
            ${item.spicy ? `<span class="dish-badge dish-badge--spicy">Spicy</span>` : ''}
          </div>
          <h3 class="dish-name">${esc(item.name)}</h3>
          <p class="dish-price">${money(item.price)}</p>
          <p class="dish-desc">${esc(item.description)}</p>
        </div>
        <div class="dish-side">
          <span class="dish-emoji" aria-hidden="true">${esc(category.emoji || restaurant.emoji)}</span>
          <div class="dish-ctrl" data-dish-ctrl="${esc(item.id)}">${dishControlMarkup(item)}</div>
        </div>
      </article>`).join('');

      return `<section class="menu-category" id="cat-${esc(category.id)}">
        <div class="menu-category__head">
          <h2>${esc(category.title)}</h2>
          <span>${(category.items || []).length} item${(category.items || []).length === 1 ? '' : 's'}</span>
        </div>
        <p class="menu-category__sub">${esc(category.subtitle || '')}</p>
        <div class="dish-grid">${items}</div>
      </section>`;
    }).join('');
  }

  function restaurantMarkup(restaurant) {
    const summary = restaurant.summary;
    const hasReviews = summary.reviewCount > 0;
    const ratingLink = hasReviews
      ? `<a class="rating-pill rating-pill--hero" href="/restaurant/${restaurant.id}/reviews" data-source="restaurant_page" aria-label="Rated ${Number(summary.avgRating).toFixed(1)} out of 5 from ${summary.reviewCount} reviews. Read reviews.">
          <span class="rating-pill__star">${ICON.star}</span><strong>${Number(summary.avgRating).toFixed(1)}</strong>
          <span class="rating-pill__sep">·</span><span class="rating-pill__count">${summary.reviewCount} review${summary.reviewCount === 1 ? '' : 's'}</span><span class="rating-pill__arrow">→</span>
        </a>`
      : `<a class="rating-pill rating-pill--hero rating-pill--new" href="/restaurant/${restaurant.id}/reviews" data-source="restaurant_page" aria-label="No reviews yet. Be the first to review.">
          <span class="rating-pill__new">New</span><span class="rating-pill__sep">·</span><span>No reviews yet</span><span class="rating-pill__arrow">→</span>
        </a>`;

    const categoryLinks = restaurant.menu.map((category, index) => `<a class="menu-nav__link${index === 0 ? ' is-active' : ''}" href="#cat-${esc(category.id)}">${esc(category.title)}<span>${(category.items || []).length}</span></a>`).join('');

    return `<div class="page page--wide">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">${ICON.arrowLeft} All outlets</a><span>/</span><span>${esc(restaurant.name)}</span></nav>

      <section class="restaurant-hero accent-${esc(restaurant.accent)}">
        <div class="restaurant-hero__art" aria-hidden="true">
          <span class="restaurant-hero__ring"></span>
          <span class="restaurant-hero__emoji">${esc(restaurant.emoji)}</span>
          <span class="restaurant-hero__stamp">${esc(restaurant.city)}<br /><strong>since 2026</strong></span>
        </div>
        <div class="restaurant-hero__body">
          <div class="chip-row">
            <span class="chip chip--glass">${esc(restaurant.cuisine)}</span>
            <span class="chip chip--open"><span class="live-dot"></span> Open now</span>
          </div>
          <h1>${esc(restaurant.name)}</h1>
          ${ratingLink}
          <p class="restaurant-tagline">${esc(restaurant.tagline)}</p>
          <div class="restaurant-meta">
            <span>${ICON.pin} ${esc(restaurant.address)}</span>
            <span>${ICON.clock} ${esc(restaurant.eta)}</span>
            <span>${ICON.bag} ${money(restaurant.priceForTwo)} for two</span>
          </div>
          <div class="restaurant-actions">
            <a class="btn btn-light" href="/restaurant/${restaurant.id}/reviews/new" data-source="restaurant_page">${ICON.pencil} Rate this restaurant</a>
            <a class="btn btn-soft" href="#menu">Browse menu</a>
          </div>
        </div>
      </section>

      <div class="menu-layout" id="menu">
        <aside class="menu-aside">
          <nav class="menu-nav" aria-label="Menu categories">
            <span class="menu-nav__label">On the menu</span>
            ${categoryLinks}
          </nav>
          <aside class="aside-review-card">
            <span class="eyebrow">Diner talk</span>
            ${hasReviews
              ? `<div class="aside-review-card__score"><strong>${Number(summary.avgRating).toFixed(1)}</strong><span>★</span><small>${summary.reviewCount} reviews</small></div>
                 <p>“${summary.avgRating >= 4.2 ? 'Big portions, proper flavours. Exactly what the reviews promised.' : 'Honest takes from diners who ordered before you.'}”</p>
                 <a class="text-link" href="/restaurant/${restaurant.id}/reviews" data-source="restaurant_page">Read all reviews ${ICON.arrowRight}</a>`
              : `<p><strong>No reviews yet.</strong> Tried something? Be the first to tell other diners what to order.</p>
                 <a class="text-link" href="/restaurant/${restaurant.id}/reviews/new" data-source="restaurant_page">Write the first review ${ICON.arrowRight}</a>`}
          </aside>
        </aside>
        <div class="menu-main">
          <div class="menu-head">
            <div><span class="eyebrow">The menu</span><h2>What are you craving?</h2></div>
            <span class="menu-head__note">Cooked to order · ${esc(restaurant.eta)}</span>
          </div>
          ${menuMarkup(restaurant)}
        </div>
      </div>

      <section class="menu-review-banner">
        <div class="menu-review-banner__copy">
          <span class="eyebrow eyebrow--light">Eaten here recently?</span>
          <h2>Share a 10-second review.</h2>
          <p>Pick a rating, tap what stood out, and you're done. No account, no long form.</p>
        </div>
        <a class="btn btn-light btn-lg" href="/restaurant/${restaurant.id}/reviews/new" data-source="restaurant_page">${ICON.pencil} Write a review</a>
      </section>

      <div id="cart-root"></div>
    </div>`;
  }

  function renderCartDock() {
    const root = $('#cart-root');
    if (!root || !state.restaurant) return;
    const count = cartCount();
    if (count === 0) {
      root.innerHTML = '';
      return;
    }
    const total = cartTotal();
    root.innerHTML = `<div class="cart-dock">
      <button type="button" class="cart-pill" data-action="open-cart" aria-label="View cart: ${count} item${count === 1 ? '' : 's'}, total ${money(total)}">
        <span class="cart-pill__count">${count}</span>
        <span class="cart-pill__label">${ICON.bag} View cart</span>
        <span class="cart-pill__total">${money(total)}</span>
      </button>
    </div>`;
  }

  function updateDishControls(itemId) {
    if (!state.restaurant) return;
    const item = menuItems(state.restaurant).find((entry) => entry.id === itemId);
    if (!item) return;
    $$(`[data-dish-ctrl="${itemId}"]`).forEach((node) => {
      node.innerHTML = dishControlMarkup(item);
    });
  }

  function updateCart(itemId, delta) {
    if (!state.restaurant) return;
    const item = menuItems(state.restaurant).find((entry) => entry.id === itemId);
    if (!item) return;
    const nextQty = Math.max(0, Math.min(20, (state.cart[itemId] || 0) + delta));
    if (nextQty === 0) delete state.cart[itemId];
    else state.cart[itemId] = nextQty;
    saveCart();
    updateDishControls(itemId);
    renderCartDock();
    if (delta > 0) {
      track('add_to_cart', {
        restaurant_id: Number(state.restaurant.id),
        item_id: item.id,
        item_name: item.name,
        price: item.price,
        quantity: nextQty,
        source_page: state.route ? state.route.name : 'restaurant',
        viewed_reviews: storeGet(sessionStorage, 'zl_viewed_reviews_for', '') === String(state.restaurant.id),
      });
    }
    if (state.sheetOpen) {
      if (cartCount() === 0) closeSheet();
      else renderSheet();
    }
  }

  function renderSheet() {
    const root = $('#sheet-root');
    const restaurant = state.restaurant;
    if (!root) return;
    if (!state.sheetOpen || !restaurant) {
      root.innerHTML = '';
      return;
    }
    const lines = cartLines();
    const total = cartTotal();
    const rows = lines.map(({ item, qty }) => `<li class="cart-line">
        ${dietMark(item.veg)}
        <div class="cart-line__info"><strong>${esc(item.name)}</strong><span>${money(item.price)} each</span></div>
        <div class="stepper stepper--sheet" role="group" aria-label="Quantity for ${esc(item.name)}">
          <button type="button" class="stepper__btn" data-action="cart-dec" data-item-id="${esc(item.id)}" aria-label="Remove one ${esc(item.name)}">${ICON.minus}</button>
          <span class="stepper__qty">${qty}</span>
          <button type="button" class="stepper__btn" data-action="cart-inc" data-item-id="${esc(item.id)}" aria-label="Add one more ${esc(item.name)}">${ICON.plus}</button>
        </div>
        <span class="cart-line__price">${money(item.price * qty)}</span>
      </li>`).join('');

    root.innerHTML = `<div class="sheet-overlay" data-action="close-cart"></div>
      <section class="cart-sheet" role="dialog" aria-modal="true" aria-labelledby="cart-sheet-title">
        <div class="sheet-handle" aria-hidden="true"></div>
        <header class="cart-sheet__head">
          <div><span class="eyebrow">${esc(restaurant.name)}</span><h2 id="cart-sheet-title">Your cart</h2></div>
          <button type="button" class="icon-btn" data-action="close-cart" aria-label="Close cart">${ICON.close}</button>
        </header>
        <ul class="cart-lines">${rows}</ul>
        <div class="cart-bill">
          <div><span>Item total</span><span>${money(total)}</span></div>
          <div><span>Delivery</span><span class="cart-bill__free">FREE</span></div>
          <div class="cart-bill__total"><span>To pay</span><span>${money(total)}</span></div>
        </div>
        <div class="cart-sheet__actions">
          <button type="button" class="btn btn-ghost" data-action="clear-cart">Clear cart</button>
          <button type="button" class="btn btn-primary" data-action="close-cart">Add more items</button>
        </div>
        <p class="cart-sheet__note">Your cart stays on this device for this session.</p>
      </section>`;
    document.body.classList.add('sheet-open');
    const closeBtn = $('.cart-sheet .icon-btn', root);
    if (closeBtn) closeBtn.focus();
  }

  function openSheet() {
    state.sheetOpen = true;
    renderSheet();
  }

  function closeSheet() {
    if (!state.sheetOpen) return;
    state.sheetOpen = false;
    document.body.classList.remove('sheet-open');
    const root = $('#sheet-root');
    if (root) root.innerHTML = '';
  }

  async function renderRestaurant(token, route) {
    const id = route.id;
    setMeta('Loading restaurant · Zomato Lite');
    $('#main').innerHTML = restaurantSkeletonMarkup();
    try {
      const data = await api(`/api/v1/restaurants/${id}`);
      if (token !== state.renderToken) return;
      state.restaurant = data.restaurant;
      loadCart(id);
      $('#main').innerHTML = restaurantMarkup(data.restaurant);
      document.title = `${data.restaurant.name} · Zomato Lite`;
      const meta = $('meta[name="description"]');
      if (meta) meta.setAttribute('content', `${data.restaurant.name} in ${data.restaurant.area}, Ludhiana — read diner reviews and share your own in 10 seconds.`);
      renderCartDock();
    } catch (error) {
      if (token !== state.renderToken) return;
      if (error.status === 404) {
        renderNotFound('restaurant');
        return;
      }
      $('#main').innerHTML = errorMarkup('We could not load this restaurant', error.message);
    }
  }

  // ---------------------------------------------------------------------------
  // Page 1 — Review listing
  // ---------------------------------------------------------------------------

  function parseReviewParams(search) {
    const params = new URLSearchParams(search || '');
    const filter = params.get('filter');
    const sort = params.get('sort');
    const newId = params.get('new');
    return {
      filter: FILTERS.includes(filter) ? filter : 'all',
      sort: sort === 'helpful' || sort === 'recent' ? sort : 'recent',
      newId: newId && UUID_RE.test(newId) ? newId : null,
    };
  }

  function takeFlash() {
    const flash = jsonGet(sessionStorage, 'zl_flash', null);
    storeRemove(sessionStorage, 'zl_flash');
    if (!flash || typeof flash !== 'object' || typeof flash.message !== 'string') return null;
    return { type: flash.type === 'pending' ? 'pending' : 'success', message: flash.message.slice(0, 240) };
  }

  function reviewsSkeletonMarkup() {
    return `<div class="page page--narrow">
      <div class="crumbs crumbs--skeleton"><span class="boot-pulse boot-pulse--crumb"></span></div>
      <div class="boot-shell" role="status" aria-live="polite" aria-label="Loading reviews">
        <div class="boot-pulse boot-pulse--summary"></div>
        <div class="boot-pulse boot-pulse--controls"></div>
        <div class="boot-pulse boot-pulse--review"></div>
        <div class="boot-pulse boot-pulse--review"></div>
        <div class="boot-pulse boot-pulse--review"></div>
      </div>
    </div>`;
  }

  function summaryCardMarkup(restaurant, summary) {
    const count = summary.reviewCount;
    const hasReviews = count > 0;
    const bars = [5, 4, 3, 2, 1].map((star) => {
      const bucket = summary.ratingBuckets[star - 1] || 0;
      const percent = hasReviews ? Math.round((bucket / count) * 100) : 0;
      return `<div class="bar-row" aria-label="${star} star${star === 1 ? '' : 's'}: ${bucket} review${bucket === 1 ? '' : 's'}, ${percent} percent">
        <span class="bar-star">${star} ${ICON.star}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${percent}%"></span></span>
        <span class="bar-count">${bucket}</span>
      </div>`;
    }).join('');

    return `<section class="summary-card${hasReviews ? '' : ' summary-card--empty'}" aria-label="Rating summary">
      <div class="summary-score">
        ${hasReviews
          ? `<div class="summary-score__row"><span class="summary-score__value">${Number(summary.avgRating).toFixed(1)}</span><span class="summary-score__star">${ICON.star}</span></div>
             ${starMeter(summary.avgRating, 'star-meter--lg')}
             <p class="summary-score__caption">Based on ${count} review${count === 1 ? '' : 's'}</p>`
          : `<div class="summary-score__row"><span class="summary-score__new">New</span></div>
             <p class="summary-score__caption">No ratings yet</p>`}
      </div>
      <div class="summary-bars">
        ${hasReviews
          ? `<div class="bars-head"><span>Rating breakdown</span><span>Reviews</span></div>${bars}`
          : `<div class="summary-bars__empty"><span class="summary-bars__art">${ICON.star}</span><p>Ratings and a star breakdown will appear here as soon as diners start sharing.</p></div>`}
      </div>
    </section>`;
  }

  function filterChipsMarkup(listing) {
    return FILTERS.map((filter) => {
      const active = listing.filter === filter;
      const count = listing.filterCounts ? listing.filterCounts[filter] : '';
      return `<button type="button" class="filter-chip${active ? ' is-active' : ''}" data-action="set-filter" data-filter="${filter}" aria-pressed="${active}">
        ${FILTER_NAMES[filter]}<span class="filter-chip__count">${count}</span>
      </button>`;
    }).join('');
  }

  function feedMetaText(listing) {
    if (!listing.total) return `${FILTER_NAMES[listing.filter]} · 0 reviews`;
    const suffix = listing.filter === 'all' ? '' : ` · ${FILTER_NAMES[listing.filter]} filter`;
    return `Showing ${listing.reviews.length} of ${listing.total} review${listing.total === 1 ? '' : 's'}${suffix}`;
  }

  function reviewCardMarkup(review, isNew = false) {
    const comment = review.comment || '';
    const isLong = comment.length > 160;
    const shortComment = isLong ? `${comment.slice(0, 160).trimEnd()}…` : comment;
    const tags = Array.isArray(review.tags) ? review.tags.slice(0, 3) : [];
    const avatar = avatarIndex(review.authorName);

    return `<article class="review-card${isNew ? ' is-new' : ''}" id="review-${esc(review.id)}" data-review-id="${esc(review.id)}">
      ${isNew ? `<div class="review-card__new"><span class="review-card__new-dot"></span>Just added · Your review</div>` : ''}
      <header class="review-card__head">
        <span class="avatar avatar--${avatar}" aria-hidden="true">${esc(initialOf(review.authorName))}</span>
        <div class="reviewer">
          <div class="reviewer__top">
            <h3>${esc(review.authorName)}</h3>
            ${review.isVerifiedOrder ? `<span class="verified-badge" title="This diner's order is linked to their review">${ICON.verified} Verified Diner</span>` : ''}
          </div>
          <div class="reviewer__meta">
            <time datetime="${esc(review.createdAt)}" title="${esc(exactDate(review.createdAt))}">${esc(timeAgo(review.createdAt))}</time>
          </div>
        </div>
        <span class="rating-chip${Number(review.rating) <= 2 ? ' rating-chip--low' : Number(review.rating) === 3 ? ' rating-chip--mid' : ''}" role="img" aria-label="Rated ${Number(review.rating)} out of 5"><strong>${Number(review.rating)}</strong>${ICON.star}</span>
      </header>
      ${tags.length ? `<ul class="tag-list" aria-label="What stood out">${tags.map((tag) => `<li class="tag-chip">${esc(tag)}</li>`).join('')}</ul>` : ''}
      ${comment ? `<div class="review-text-wrap">
        <p class="review-text" data-expanded="false"><span class="review-text__short">${esc(shortComment)}</span>${isLong ? `<span class="review-text__full" hidden>${esc(comment)}</span>` : ''}</p>
        ${isLong ? `<button type="button" class="read-more" data-action="toggle-text" aria-expanded="false">Read more</button>` : ''}
      </div>` : ''}
      ${review.helpfulCount > 0 ? `<footer class="review-card__foot"><span class="helpful-note">${review.helpfulCount} diner${review.helpfulCount === 1 ? '' : 's'} found this helpful</span></footer>` : ''}
    </article>`;
  }

  function reviewCardsMarkup(reviews, listing) {
    return reviews.map((review) => reviewCardMarkup(review, Boolean(listing.newId && review.id === listing.newId))).join('');
  }

  function feedSkeletonMarkup(count = 3) {
    return Array.from({ length: count }, () => `<div class="review-skeleton" aria-hidden="true">
      <div class="review-skeleton__top"><span class="boot-pulse boot-pulse--avatar"></span><div><span class="boot-pulse boot-pulse--line"></span><span class="boot-pulse boot-pulse--line-short"></span></div></div>
      <span class="boot-pulse boot-pulse--line"></span><span class="boot-pulse boot-pulse--line"></span><span class="boot-pulse boot-pulse--line-mid"></span>
    </div>`).join('');
  }

  function emptyFilterMarkup(listing) {
    const copy = {
      recent: 'Nothing new in the last 30 days. Switch to all reviews to see older ones.',
      positive: 'No 4–5★ reviews yet. Try all reviews to see what diners are saying.',
      critical: "No critical reviews yet — that's a good sign.",
      all: 'No reviews to show right now.',
    };
    return `<div class="empty-filter">
      <div class="empty-filter__art" aria-hidden="true">${listing.filter === 'critical' ? '🌤️' : '🍽️'}</div>
      <h3>${listing.filter === 'critical' ? "No critical reviews yet — that's a good sign." : `No ${FILTER_NAMES[listing.filter].toLowerCase()} reviews yet`}</h3>
      <p>${copy[listing.filter] || copy.all}</p>
      ${listing.filter !== 'all' ? `<button type="button" class="btn btn-ghost btn-sm" data-action="set-filter" data-filter="all">Show all reviews</button>` : ''}
    </div>`;
  }

  function loadMoreMarkup(listing) {
    if (listing.loadError) {
      return `<div class="load-more-error" role="alert"><p>${esc(listing.loadError)}</p><button type="button" class="btn btn-ghost btn-sm" data-action="load-more">${ICON.refresh} Try again</button></div>`;
    }
    if (!listing.nextCursor) {
      if (!listing.reviews.length) return '';
      return `<p class="caught-up">You're all caught up — that's all ${listing.total} review${listing.total === 1 ? '' : 's'}.</p>`;
    }
    const remaining = Math.max(0, listing.total - listing.reviews.length);
    const nextCount = Math.min(PAGE_SIZE, remaining || PAGE_SIZE);
    return `<button type="button" class="btn btn-load-more${listing.loadingMore ? ' is-loading' : ''}" data-action="load-more" ${listing.loadingMore ? 'disabled' : ''}>
        ${listing.loadingMore ? '<span class="spinner spinner--dark"></span> Loading reviews…' : `Load ${nextCount} more ${ICON.arrowRight}`}
      </button>
      <p class="load-more-note">Showing ${listing.reviews.length} of ${listing.total} · Data-light pagination, no endless scroll.</p>`;
  }

  function updateFeedMeta() {
    const listing = state.listing;
    const meta = $('#feed-meta');
    if (meta && listing) meta.textContent = feedMetaText(listing);
  }

  function updateLoadMoreUi() {
    const listing = state.listing;
    const wrap = $('#load-more-wrap');
    if (wrap && listing) wrap.innerHTML = loadMoreMarkup(listing);
  }

  function reviewsPageMarkup() {
    const listing = state.listing;
    const { restaurant, summary, flash } = listing;
    const hasReviews = summary.reviewCount > 0;
    const pending = flash && flash.type === 'pending';

    let feedInner;
    let loadMoreInner = '';
    if (listing.loading) {
      feedInner = feedSkeletonMarkup(3);
    } else if (listing.error) {
      feedInner = `<div class="feed-error" role="alert"><div class="state-tile state-tile--warn state-tile--sm">${ICON.alert}</div><h3>We couldn't load those reviews</h3><p>${esc(listing.error)}</p><button type="button" class="btn btn-primary btn-sm" data-action="retry-filter">${ICON.refresh} Try again</button></div>`;
    } else if (listing.reviews.length === 0) {
      feedInner = emptyFilterMarkup(listing);
    } else {
      feedInner = reviewCardsMarkup(listing.reviews, listing);
      loadMoreInner = loadMoreMarkup(listing);
    }

    return `<div class="page page--narrow reviews-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/restaurant/${restaurant.id}">${ICON.arrowLeft} ${esc(restaurant.name)}</a>
        <span>/</span><span>Reviews</span>
      </nav>

      ${pending ? `<div class="notice notice--info" role="status"><span class="notice__icon">${ICON.shield}</span><div><strong>Your review is in the queue.</strong><p>${esc(flash.message)}</p></div></div>` : ''}

      <div class="review-context">
        <span class="mini-art accent-${esc(restaurant.accent || 'coral')}" aria-hidden="true">${esc(restaurant.emoji || '🍽️')}</span>
        <div class="review-context__copy">
          <strong>${esc(restaurant.name)}</strong>
          <span>${esc(restaurant.area)} · ${esc(restaurant.cuisine)}</span>
        </div>
        <a class="text-link" href="/restaurant/${restaurant.id}">View menu ${ICON.arrowRight}</a>
      </div>

      ${summaryCardMarkup(restaurant, summary)}

      ${hasReviews ? `
        <p class="trust-line">${ICON.shield}<span>Real diners, honest takes. Every review is screened for spam before it appears.</span></p>

        <section class="review-controls" id="review-controls" aria-label="Filter and sort reviews">
          <div class="filter-chips" role="group" aria-label="Filter reviews">${filterChipsMarkup(listing)}</div>
          <label class="sort-select" for="sort-select">
            <span>Sort</span>
            <select id="sort-select" aria-label="Sort reviews">
              <option value="recent"${listing.sort === 'recent' ? ' selected' : ''}>Recent</option>
              <option value="helpful"${listing.sort === 'helpful' ? ' selected' : ''}>Helpful</option>
            </select>
          </label>
        </section>

        <div class="feed-meta" id="feed-meta" aria-live="polite">${esc(listing.loading || listing.error ? (listing.loading ? 'Loading reviews…' : '') : feedMetaText(listing))}</div>
        <div class="review-feed" id="review-feed" aria-busy="${listing.loading ? 'true' : 'false'}">${feedInner}</div>
        <div class="load-more-wrap" id="load-more-wrap">${loadMoreInner}</div>
      ` : `
        <section class="empty-card empty-card--first">
          <div class="empty-card__art accent-${esc(restaurant.accent || 'coral')}" aria-hidden="true">${esc(restaurant.emoji || '🍽️')}</div>
          <span class="eyebrow">No reviews yet</span>
          <h2>No reviews yet — be the first to review ${esc(restaurant.name)}!</h2>
          <p>Tried something here? A star rating and a couple of taps are enough to help the next diner order with confidence.</p>
          <a class="btn btn-primary btn-lg" href="/restaurant/${restaurant.id}/reviews/new" data-source="review_listing">${ICON.pencil} Write a review</a>
        </section>
      `}

      <div class="sticky-cta">
        <div class="sticky-cta__inner">
          <div class="sticky-cta__copy">
            <strong>${hasReviews ? 'Been here?' : 'Tried this place?'}</strong>
            <span>${hasReviews ? 'Help the next diner decide in 10 seconds.' : 'Be the first to share how it went.'}</span>
          </div>
          <a class="btn btn-primary" href="/restaurant/${restaurant.id}/reviews/new" data-source="review_listing">${ICON.pencil} Write a review</a>
        </div>
      </div>
    </div>`;
  }

  function renderReviewsView() {
    if (!state.listing || !state.listing.restaurant) return;
    $('#main').innerHTML = reviewsPageMarkup();
  }

  function syncListingUrl() {
    const listing = state.listing;
    if (!listing) return;
    const params = new URLSearchParams();
    if (listing.filter !== 'all') params.set('filter', listing.filter);
    if (listing.sort !== 'recent') params.set('sort', listing.sort);
    const query = params.toString();
    const next = `/restaurant/${listing.id}/reviews${query ? `?${query}` : ''}`;
    history.replaceState({}, '', next);
  }

  async function renderReviews(token, route) {
    const id = route.id;
    const params = parseReviewParams(route.search);
    const flash = takeFlash();
    const startedAt = performance.now();

    state.listing = {
      id,
      restaurant: null,
      summary: null,
      reviews: [],
      total: 0,
      nextCursor: null,
      filterCounts: null,
      filter: params.filter,
      sort: params.sort,
      newId: params.newId,
      loadedPages: 0,
      loading: true,
      loadingMore: false,
      error: null,
      loadError: null,
      flash,
      sourcePage: storeGet(sessionStorage, 'zl_reviews_source', 'direct') || 'direct',
    };

    setMeta('Reviews · Zomato Lite', 'Read honest diner reviews on Zomato Lite.');
    $('#main').innerHTML = reviewsSkeletonMarkup();

    try {
      const query = new URLSearchParams({ filter: params.filter, sort: params.sort, limit: String(PAGE_SIZE) });
      const data = await api(`/api/v1/restaurants/${id}/reviews?${query.toString()}`);
      if (token !== state.renderToken) return;
      const listing = state.listing;
      if (!listing) return;

      Object.assign(listing, {
        restaurant: data.restaurant,
        summary: data.summary,
        reviews: data.reviews,
        total: data.total,
        nextCursor: data.nextCursor,
        filterCounts: data.filterCounts,
        loadedPages: 1,
        loading: false,
        error: null,
      });

      storeSet(sessionStorage, 'zl_viewed_reviews_for', String(id));
      document.title = `Reviews · ${data.restaurant.name} · Zomato Lite`;
      renderReviewsView();

      track('review_list_viewed', {
        restaurant_id: Number(id),
        source_page: listing.sourcePage,
        review_count: data.summary.reviewCount,
        load_time_ms: Math.max(0, Math.round(performance.now() - startedAt)),
      });

      if (flash && flash.type === 'success') {
        showToast(flash.message || 'Review posted! Thanks for helping diners decide.', 'success');
      }
    } catch (error) {
      if (token !== state.renderToken) return;
      if (error.status === 404) {
        renderNotFound('restaurant');
        return;
      }
      $('#main').innerHTML = errorMarkup('We could not load reviews', error.message);
    }
  }

  async function applyReviewQuery(nextFilter, nextSort, userInitiated = true, force = false) {
    const listing = state.listing;
    if (!listing || !listing.restaurant || listing.loading) return;
    const filter = nextFilter || listing.filter;
    const sort = nextSort || listing.sort;
    if (!force && filter === listing.filter && sort === listing.sort) return;

    listing.filter = filter;
    listing.sort = sort;
    listing.newId = null;
    listing.loading = true;
    listing.error = null;
    listing.loadError = null;
    syncListingUrl();
    renderReviewsView();

    const token = state.renderToken;
    const id = listing.id;
    try {
      const query = new URLSearchParams({ filter, sort, limit: String(PAGE_SIZE) });
      const data = await api(`/api/v1/restaurants/${id}/reviews?${query.toString()}`);
      if (token !== state.renderToken || state.listing !== listing) return;

      Object.assign(listing, {
        restaurant: data.restaurant,
        summary: data.summary,
        reviews: data.reviews,
        total: data.total,
        nextCursor: data.nextCursor,
        filterCounts: data.filterCounts,
        loadedPages: 1,
        loading: false,
        error: null,
      });
      renderReviewsView();

      if (userInitiated) {
        track('review_filter_applied', {
          restaurant_id: Number(id),
          filter_type: filter,
          sort_type: sort,
          result_count: data.total,
        });
        const target = $('#review-controls') || $('#review-feed');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (error) {
      if (token !== state.renderToken || state.listing !== listing) return;
      listing.loading = false;
      listing.error = error.message;
      renderReviewsView();
    }
  }

  async function loadMoreReviews() {
    const listing = state.listing;
    if (!listing || !listing.restaurant || listing.loading || listing.loadingMore || !listing.nextCursor) return;

    listing.loadingMore = true;
    listing.loadError = null;
    updateLoadMoreUi();
    const pageNumber = listing.loadedPages + 1;
    track('review_load_more_clicked', { restaurant_id: Number(listing.id), page_number: pageNumber });

    const token = state.renderToken;
    try {
      const query = new URLSearchParams({
        filter: listing.filter,
        sort: listing.sort,
        limit: String(PAGE_SIZE),
        cursor: listing.nextCursor,
      });
      const data = await api(`/api/v1/restaurants/${listing.id}/reviews?${query.toString()}`);
      if (token !== state.renderToken || state.listing !== listing) return;

      const seen = new Set(listing.reviews.map((review) => review.id));
      const fresh = data.reviews.filter((review) => !seen.has(review.id));
      listing.reviews = listing.reviews.concat(fresh);
      listing.nextCursor = data.nextCursor;
      if (typeof data.total === 'number') listing.total = data.total;
      if (data.filterCounts) listing.filterCounts = data.filterCounts;
      listing.loadedPages += 1;
      listing.loadingMore = false;
      listing.loadError = null;

      const feed = $('#review-feed');
      if (feed) feed.insertAdjacentHTML('beforeend', reviewCardsMarkup(fresh, listing));
      updateFeedMeta();
      updateLoadMoreUi();
    } catch (error) {
      if (token !== state.renderToken || state.listing !== listing) return;
      listing.loadingMore = false;
      listing.loadError = error.message || 'Could not load more reviews. Please try again.';
      updateLoadMoreUi();
    }
  }

  function toggleReadMore(button) {
    const wrap = button.closest('.review-text-wrap');
    if (!wrap) return;
    const text = $('.review-text', wrap);
    const shortEl = $('.review-text__short', wrap);
    const fullEl = $('.review-text__full', wrap);
    if (!text || !shortEl || !fullEl) return;
    const expanded = button.getAttribute('aria-expanded') === 'true';
    shortEl.hidden = !expanded;
    fullEl.hidden = expanded;
    text.dataset.expanded = String(!expanded);
    button.setAttribute('aria-expanded', String(!expanded));
    button.textContent = expanded ? 'Read more' : 'Show less';
  }

  function renderNotFound(kind = 'page') {
    setMeta('Page not found · Zomato Lite', 'The page you were looking for could not be found.');
    const title = kind === 'restaurant' ? "We couldn't find that restaurant" : 'This page went missing';
    const message = kind === 'restaurant'
      ? 'It may have moved, or the link might be mistyped. Browse the outlets we have in Ludhiana.'
      : 'The link may be broken, or the page may have been moved. Let’s get you back to something tasty.';
    $('#main').innerHTML = `<div class="page page--narrow">
      <section class="state-card state-card--center">
        <div class="state-tile state-tile--emoji accent-coral" aria-hidden="true">🍽️</div>
        <span class="eyebrow">404</span>
        <h1>${esc(title)}</h1>
        <p>${esc(message)}</p>
        <a class="btn btn-primary" href="/">Browse outlets ${ICON.arrowRight}</a>
      </section>
    </div>`;
  }

  // ---------------------------------------------------------------------------
  // Page 2 — Add & submit review
  // ---------------------------------------------------------------------------

  function composeSkeletonMarkup() {
    return `<div class="page page--narrow">
      <div class="crumbs crumbs--skeleton"><span class="boot-pulse boot-pulse--crumb"></span></div>
      <div class="boot-shell" role="status" aria-live="polite" aria-label="Loading review form">
        <div class="boot-pulse boot-pulse--title"></div>
        <div class="boot-pulse boot-pulse--form"></div>
        <div class="boot-pulse boot-pulse--form"></div>
      </div>
    </div>`;
  }

  function tagsFor(rating) {
    return rating >= 4 ? POSITIVE_TAGS : NEGATIVE_TAGS;
  }

  function guestAlias() {
    const saved = storeGet(localStorage, 'zl_display_name', '');
    if (saved && saved.trim()) return saved.trim().slice(0, AUTHOR_MAX);
    let alias = storeGet(localStorage, 'zl_guest_alias', '');
    if (!alias) {
      alias = `Guest ${100 + Math.floor(Math.random() * 900)}`;
      storeSet(localStorage, 'zl_guest_alias', alias);
    }
    return alias;
  }

  function draftKey(id) {
    return `${DRAFT_PREFIX}${id}`;
  }

  function createDraft(id) {
    return {
      restaurantId: String(id),
      rating: 0,
      tags: [],
      comment: '',
      authorName: guestAlias(),
      idempotencyKey: null,
      startedAt: Date.now(),
      attempted: false,
      failures: 0,
    };
  }

  function loadDraft(id) {
    const raw = jsonGet(sessionStorage, draftKey(id), null);
    if (!raw || typeof raw !== 'object' || String(raw.restaurantId) !== String(id)) return null;

    const rating = Number.isInteger(raw.rating) && raw.rating >= 1 && raw.rating <= 5 ? raw.rating : 0;
    const allowed = rating ? tagsFor(rating) : [];
    const tags = Array.isArray(raw.tags)
      ? raw.tags.filter((tag, index) => allowed.includes(tag) && raw.tags.indexOf(tag) === index).slice(0, MAX_TAGS)
      : [];
    const draft = {
      restaurantId: String(id),
      rating,
      tags,
      comment: typeof raw.comment === 'string' ? raw.comment.slice(0, COMMENT_MAX) : '',
      authorName: typeof raw.authorName === 'string' ? raw.authorName.slice(0, AUTHOR_MAX) : guestAlias(),
      idempotencyKey: typeof raw.idempotencyKey === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(raw.idempotencyKey) ? raw.idempotencyKey : null,
      startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : Date.now(),
      attempted: Boolean(raw.attempted),
      failures: Number.isInteger(raw.failures) && raw.failures >= 0 ? raw.failures : 0,
    };
    return draft;
  }

  function saveDraft() {
    const compose = state.compose;
    if (!compose) return;
    jsonSet(sessionStorage, draftKey(compose.restaurant.id), compose.draft);
  }

  function validateCommentClient(raw) {
    const clean = String(raw || '').replace(/\r\n?/g, '\n').trim();
    if (!clean) return '';
    if (clean.length < COMMENT_MIN) return 'Add at least 10 characters, or leave the text blank.';
    if (clean.length > COMMENT_MAX) return `Keep your review to ${COMMENT_MAX} characters or fewer.`;
    return '';
  }

  function formAlertMarkup(banner) {
    if (!banner) return '';
    const retry = banner.type === 'retry';
    return `<div class="form-alert__inner">
      <span class="form-alert__icon">${retry ? ICON.alert : ICON.clock}</span>
      <div class="form-alert__copy"><strong>${esc(banner.title || '')}</strong><p>${esc(banner.message || '')}</p></div>
      ${retry ? `<button type="button" class="btn btn-dark btn-sm" data-action="retry-submit">${ICON.refresh} Retry</button>` : ''}
    </div>`;
  }

  function composeTopBannerMarkup(compose) {
    const eligibility = compose.eligibility;
    if (!eligibility || eligibility.canReview) return '';
    const pending = eligibility.existingReview && eligibility.existingReview.status === 'PENDING_MODERATION';
    const when = eligibility.nextAllowedAt ? dateTimeLong(eligibility.nextAllowedAt) : 'a little later';
    return `<div class="notice notice--warn" role="status">
      <span class="notice__icon">${ICON.clock}</span>
      <div>
        <strong>${pending ? 'Your review is still being checked.' : `You've already shared your take on ${esc(compose.restaurant.name)}.`}</strong>
        <p>${pending ? 'Once it clears moderation, it will appear on the reviews page. ' : ''}One review per diner every 24 hours keeps things honest. You can share another after <strong>${esc(when)}</strong>.</p>
        <a class="btn btn-dark btn-sm" href="/restaurant/${compose.restaurant.id}/reviews">Back to reviews</a>
      </div>
    </div>`;
  }

  function tagPickerInner(compose) {
    const rating = compose.draft.rating;
    if (!rating) {
      return `<div class="tag-picker__empty"><span class="tag-picker__hint-icon">${ICON.plus}</span><span>Pick a star rating first and we'll show the quick tags that fit.</span></div>`;
    }
    return tagsFor(rating).map((tag) => {
      const selected = compose.draft.tags.includes(tag);
      const locked = !selected && compose.draft.tags.length >= MAX_TAGS;
      return `<button type="button" class="tag-toggle${selected ? ' is-selected' : ''}" data-action="toggle-tag" data-tag="${esc(tag)}" aria-pressed="${selected}" ${locked ? 'disabled' : ''}>
        <span class="tag-toggle__icon tag-toggle__icon--plus">${ICON.plus}</span>
        <span class="tag-toggle__icon tag-toggle__icon--check">${ICON.check}</span>
        <span>${esc(tag)}</span>
      </button>`;
    }).join('');
  }

  function composePageMarkup() {
    const compose = state.compose;
    const { restaurant, draft } = compose;
    const stars = [1, 2, 3, 4, 5].map((value) => `<button type="button" class="star-btn" role="radio" aria-checked="${draft.rating === value}" aria-label="${value} star${value === 1 ? '' : 's'} — ${RATING_LABELS[value]}" data-action="select-rating" data-rating="${value}" tabindex="${(draft.rating ? draft.rating === value : value === 1) ? 0 : -1}">${ICON.star}</button>`).join('');

    return `<div class="page page--narrow compose-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/restaurant/${restaurant.id}/reviews">${ICON.arrowLeft} Back to reviews</a>
      </nav>

      <header class="compose-head">
        <div class="review-context review-context--compose">
          <span class="mini-art accent-${esc(restaurant.accent || 'coral')}" aria-hidden="true">${esc(restaurant.emoji || '🍽️')}</span>
          <div class="review-context__copy"><strong>${esc(restaurant.name)}</strong><span>${esc(restaurant.area)} · ${esc(restaurant.cuisine)}</span></div>
          <a class="text-link" href="/restaurant/${restaurant.id}">View menu ${ICON.arrowRight}</a>
        </div>
        <h1>How was your meal?</h1>
        <p>One tap to rate, a few quick tags, and you're done. No account needed — takes about 10 seconds.</p>
      </header>

      <div id="compose-banner">${composeTopBannerMarkup(compose)}</div>

      <form class="compose-form" id="review-form" novalidate autocomplete="off">
        <fieldset class="compose-fields" id="compose-fields">
          <section class="form-card" aria-labelledby="rating-heading">
            <div class="form-card__head">
              <span class="step" aria-hidden="true">1</span>
              <div><h2 id="rating-heading">Your rating <span class="req">Required</span></h2><p>Tap a star to rate.</p></div>
            </div>
            <div class="rating-picker" id="rating-picker" role="radiogroup" aria-label="Star rating" aria-describedby="rating-label rating-error">${stars}</div>
            <p class="rating-label" id="rating-label" aria-live="polite"></p>
            <p class="field-error" id="rating-error" role="alert" hidden></p>
          </section>

          <section class="form-card" aria-labelledby="tags-heading">
            <div class="form-card__head">
              <span class="step" aria-hidden="true">2</span>
              <div><h2 id="tags-heading">What stood out? <span class="opt">Optional</span></h2><p>Tap up to three quick tags that fit your rating.</p></div>
            </div>
            <div class="tag-picker" id="tag-picker" role="group" aria-label="Quick tags">${tagPickerInner(compose)}</div>
            <div class="tag-meta"><span id="tag-helper"></span><span class="tag-meta__count" id="tag-count">0/3</span></div>
            <p class="field-error" id="tags-error" role="alert" hidden></p>
          </section>

          <section class="form-card" aria-labelledby="comment-heading">
            <div class="form-card__head">
              <span class="step" aria-hidden="true">3</span>
              <div><h2 id="comment-heading">Add a line or two <span class="opt">Optional</span></h2><p>A short note helps more than a long essay.</p></div>
            </div>
            <div class="textarea-wrap">
              <textarea id="comment" name="comment" rows="4" maxlength="${COMMENT_MAX}" placeholder="What should other diners know?" aria-describedby="comment-help comment-error">${esc(draft.comment)}</textarea>
              <span class="char-count" id="char-count">0 / ${COMMENT_MAX}</span>
            </div>
            <p class="field-help" id="comment-help">If you write something, use at least ${COMMENT_MIN} characters (${COMMENT_MAX} max).</p>
            <p class="field-error" id="comment-error" role="alert" hidden></p>
          </section>

          <section class="form-card" aria-labelledby="name-heading">
            <div class="form-card__head">
              <span class="step" aria-hidden="true">4</span>
              <div><h2 id="name-heading">Your display name <span class="opt">Optional</span></h2><p>Shown next to your review.</p></div>
            </div>
            <label class="input-wrap" for="author-name">
              <span class="sr-only">Display name</span>
              <input id="author-name" name="authorName" type="text" maxlength="${AUTHOR_MAX}" autocomplete="nickname" placeholder="Guest Diner" value="${esc(draft.authorName)}" aria-describedby="name-help name-error" />
            </label>
            <p class="field-help" id="name-help">We've popped in a guest alias. Change it if you like.</p>
            <p class="field-error" id="name-error" role="alert" hidden></p>
          </section>

          <div id="form-alert" class="form-alert" role="alert" hidden></div>

          <button type="submit" class="btn btn-primary btn-submit" id="submit-review" disabled>
            <span class="spinner" hidden aria-hidden="true"></span><span class="btn-label">Submit review</span>
          </button>
          <p class="submit-note" id="submit-note"></p>
        </fieldset>
      </form>
    </div>`;
  }

  function paintRatingPicker() {
    const compose = state.compose;
    if (!compose) return;
    const picker = $('#rating-picker');
    if (!picker) return;
    const display = compose.hoverRating || compose.draft.rating;
    $$('.star-btn', picker).forEach((button) => {
      const value = Number(button.dataset.rating);
      button.classList.toggle('is-filled', value <= display);
      button.classList.toggle('is-preview', Boolean(compose.hoverRating && value <= compose.hoverRating && value > compose.draft.rating));
      button.setAttribute('aria-checked', String(value === compose.draft.rating));
      button.tabIndex = (compose.draft.rating ? compose.draft.rating === value : value === 1) ? 0 : -1;
    });
    const label = $('#rating-label');
    if (!label) return;
    if (compose.hoverRating) {
      label.textContent = `${RATING_LABELS[compose.hoverRating]} · ${compose.hoverRating}/5`;
      label.dataset.state = 'preview';
    } else if (compose.draft.rating) {
      label.textContent = `${RATING_LABELS[compose.draft.rating]} · ${compose.draft.rating}/5`;
      label.dataset.state = 'selected';
    } else {
      label.textContent = 'Tap a star to rate';
      label.dataset.state = 'idle';
    }
  }

  function updateTagButtons() {
    const compose = state.compose;
    if (!compose) return;
    const selectedCount = compose.draft.tags.length;
    $$('.tag-toggle').forEach((button) => {
      const tag = button.dataset.tag;
      const selected = compose.draft.tags.includes(tag);
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
      button.disabled = !selected && selectedCount >= MAX_TAGS;
    });
  }

  function updateTagHelper() {
    const compose = state.compose;
    if (!compose) return;
    const count = compose.draft.tags.length;
    const helper = $('#tag-helper');
    const counter = $('#tag-count');
    if (counter) counter.textContent = `${count}/3`;
    if (!helper) return;
    if (!compose.draft.rating) helper.textContent = 'Pick a star rating first to see relevant tags.';
    else if (count >= MAX_TAGS) helper.textContent = '3 of 3 picked — tap a selected tag to swap it.';
    else helper.textContent = `${count} of 3 selected · Totally optional`;
  }

  function renderTagPicker() {
    const compose = state.compose;
    const picker = $('#tag-picker');
    if (!compose || !picker) return;
    picker.innerHTML = tagPickerInner(compose);
    picker.classList.toggle('is-locked', !compose.draft.rating);
    updateTagButtons();
    updateTagHelper();
  }

  function setFieldError(field, message) {
    const compose = state.compose;
    if (!compose) return;
    const el = $(`#${field}-error`);
    const input = field === 'rating' ? null : field === 'authorName' ? $('#author-name') : $(`#${field}`);
    const hasError = Boolean(message);
    if (el) {
      el.textContent = message || '';
      el.hidden = !hasError;
    }
    if (input) input.setAttribute('aria-invalid', String(hasError));
  }

  function updateComposeDom() {
    const compose = state.compose;
    if (!compose) return;

    paintRatingPicker();
    updateTagButtons();
    updateTagHelper();

    const commentEl = $('#comment');
    const nameEl = $('#author-name');
    const counter = $('#char-count');
    const len = compose.draft.comment.length;
    if (counter) {
      counter.textContent = `${len} / ${COMMENT_MAX}`;
      counter.classList.toggle('is-near', len >= COMMENT_MAX - 20);
    }
    if (commentEl && commentEl.value !== compose.draft.comment) commentEl.value = compose.draft.comment;
    if (nameEl && nameEl.value !== compose.draft.authorName) nameEl.value = compose.draft.authorName;

    setFieldError('rating', compose.fieldErrors.rating || '');
    setFieldError('tags', compose.fieldErrors.tags || '');
    setFieldError('comment', compose.fieldErrors.comment || '');
    setFieldError('authorName', compose.fieldErrors.authorName || '');

    const alertEl = $('#form-alert');
    if (alertEl) {
      alertEl.innerHTML = formAlertMarkup(compose.banner);
      alertEl.hidden = !compose.banner;
    }
    const topBanner = $('#compose-banner');
    if (topBanner) topBanner.innerHTML = composeTopBannerMarkup(compose);

    const fields = $('#compose-fields');
    const ineligible = !compose.eligibility.canReview;
    if (fields) fields.disabled = compose.submitting || ineligible;

    const submit = $('#submit-review');
    if (submit) {
      submit.disabled = compose.submitting || ineligible || !compose.draft.rating;
      submit.classList.toggle('is-loading', compose.submitting);
      submit.setAttribute('aria-busy', String(compose.submitting));
      const label = $('.btn-label', submit);
      const spinner = $('.spinner', submit);
      if (label) label.textContent = compose.submitting ? 'Posting review…' : 'Submit review';
      if (spinner) spinner.hidden = !compose.submitting;
    }
    const note = $('#submit-note');
    if (note) {
      if (ineligible) note.textContent = 'You can share another review once the 24-hour window has passed.';
      else if (!compose.draft.rating) note.textContent = 'Add a star rating to enable submit.';
      else note.textContent = 'Takes about 10 seconds · One review per restaurant every 24 hours.';
    }
  }

  function renderComposeView() {
    if (!state.compose) return;
    $('#main').innerHTML = composePageMarkup();
    updateComposeDom();
  }

  function markDraftEdited() {
    const compose = state.compose;
    if (!compose) return;
    if (compose.draft.attempted) {
      compose.draft.attempted = false;
      compose.draft.idempotencyKey = null;
    }
    if (compose.banner && compose.banner.type === 'retry') compose.banner = null;
    saveDraft();
  }

  function selectRating(value) {
    const compose = state.compose;
    if (!compose || compose.submitting || !compose.eligibility.canReview) return;
    if (!Number.isInteger(value) || value < 1 || value > 5) return;
    const previous = compose.draft.rating;
    const sentimentChanged = previous > 0 && tagsFor(previous) !== tagsFor(value);
    if (sentimentChanged) compose.draft.tags = [];
    compose.draft.rating = value;
    compose.hoverRating = 0;
    delete compose.fieldErrors.rating;
    markDraftEdited();
    saveDraft();
    if (sentimentChanged || previous === 0) renderTagPicker();
    updateComposeDom();
    track('review_rating_selected', { restaurant_id: Number(compose.restaurant.id), rating_value: value });
  }

  function toggleTag(tag) {
    const compose = state.compose;
    if (!compose || compose.submitting || !compose.eligibility.canReview) return;
    if (!tagsFor(compose.draft.rating).includes(tag)) return;
    const selected = compose.draft.tags.includes(tag);
    if (selected) {
      compose.draft.tags = compose.draft.tags.filter((entry) => entry !== tag);
    } else if (compose.draft.tags.length < MAX_TAGS) {
      compose.draft.tags = compose.draft.tags.concat(tag);
    } else {
      return;
    }
    delete compose.fieldErrors.tags;
    markDraftEdited();
    saveDraft();
    updateTagButtons();
    updateTagHelper();
    setFieldError('tags', '');
    updateComposeDom();
    track('review_tag_toggled', {
      restaurant_id: Number(compose.restaurant.id),
      tag_name: tag,
      action: selected ? 'deselected' : 'selected',
    });
  }

  function handleCommentInput(value) {
    const compose = state.compose;
    if (!compose || compose.submitting || !compose.eligibility.canReview) return;
    compose.draft.comment = String(value).slice(0, COMMENT_MAX);
    markDraftEdited();
    const counter = $('#char-count');
    if (counter) {
      counter.textContent = `${compose.draft.comment.length} / ${COMMENT_MAX}`;
      counter.classList.toggle('is-near', compose.draft.comment.length >= COMMENT_MAX - 20);
    }
    if (compose.fieldErrors.comment) {
      const error = validateCommentClient(compose.draft.comment);
      if (error) {
        compose.fieldErrors.comment = error;
        setFieldError('comment', error);
      } else {
        delete compose.fieldErrors.comment;
        setFieldError('comment', '');
      }
    }
    setFieldError('comment', compose.fieldErrors.comment || '');
    updateComposeDom();
  }

  function handleNameInput(value) {
    const compose = state.compose;
    if (!compose || compose.submitting || !compose.eligibility.canReview) return;
    compose.draft.authorName = String(value).slice(0, AUTHOR_MAX);
    markDraftEdited();
    if (compose.fieldErrors.authorName) {
      delete compose.fieldErrors.authorName;
      setFieldError('authorName', '');
    }
    storeSet(localStorage, 'zl_display_name', compose.draft.authorName.trim());
    updateComposeDom();
  }

  function focusField(field) {
    const map = { rating: '#rating-picker .star-btn', tags: '#tag-picker .tag-toggle', comment: '#comment', authorName: '#author-name' };
    const selector = map[field];
    if (!selector) return;
    const target = $(selector);
    if (target) {
      target.focus({ preventScroll: true });
      const card = target.closest('.form-card') || target;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function applyServerFieldErrors(error) {
    const compose = state.compose;
    if (!compose) return;
    const errors = {};
    if (error.fields && typeof error.fields === 'object') {
      for (const [key, message] of Object.entries(error.fields)) {
        if (typeof message === 'string') errors[key] = message;
      }
    }
    if (error.code === 'PROFANITY_DETECTED' || error.field === 'comment') {
      errors.comment = error.message;
    } else if (error.code === 'PROFANITY_NAME' || error.field === 'authorName') {
      errors.authorName = error.message;
    } else if (error.code === 'VALIDATION_ERROR' && error.field && !errors[error.field]) {
      errors[error.field] = error.message;
    }
    compose.fieldErrors = errors;
    if (Object.keys(errors).length === 0 && error.message) {
      compose.banner = { type: 'info', title: 'We could not submit that just yet.', message: error.message };
    }
    updateComposeDom();
    const first = ['rating', 'tags', 'comment', 'authorName'].find((field) => errors[field]);
    if (first) focusField(first);
  }

  async function submitReview() {
    const compose = state.compose;
    if (!compose || compose.submitting || !compose.eligibility.canReview) return;

    const draft = compose.draft;
    const errors = {};
    if (!draft.rating) errors.rating = 'Choose a star rating first.';
    const commentError = validateCommentClient(draft.comment);
    if (commentError) errors.comment = commentError;
    if (draft.tags.length > MAX_TAGS) errors.tags = 'Pick up to 3 quick tags.';
    if (draft.authorName.length > AUTHOR_MAX) errors.authorName = `Keep your display name to ${AUTHOR_MAX} characters or fewer.`;
    if (Object.keys(errors).length > 0) {
      compose.fieldErrors = errors;
      updateComposeDom();
      const first = ['rating', 'tags', 'comment', 'authorName'].find((field) => errors[field]);
      if (first) focusField(first);
      return;
    }

    if (!draft.idempotencyKey) draft.idempotencyKey = createKey();
    draft.attempted = true;
    saveDraft();

    compose.submitting = true;
    compose.banner = null;
    compose.fieldErrors = {};
    compose.hoverRating = 0;
    updateComposeDom();
    const alertEl = $('#form-alert');
    if (alertEl) alertEl.hidden = true;

    const token = state.renderToken;
    const id = compose.restaurant.id;
    const ratingValue = draft.rating;
    const tagCount = draft.tags.length;
    const hasComment = Boolean(draft.comment.trim());

    try {
      const data = await api(`/api/v1/restaurants/${id}/reviews`, {
        method: 'POST',
        headers: { 'Idempotency-Key': draft.idempotencyKey },
        body: JSON.stringify({
          rating: draft.rating,
          tags: draft.tags,
          comment: draft.comment.trim() ? draft.comment : null,
          authorName: draft.authorName.trim() || 'Guest Diner',
          idempotencyKey: draft.idempotencyKey,
        }),
        timeout: 15000,
      });

      const active = token === state.renderToken && state.compose === compose;
      storeRemove(sessionStorage, draftKey(id));

      if (data && data.pending) {
        setFlash('pending', (data && data.message) || 'Thanks! Your review is queued for a quick check and will appear once approved.');
        if (active) navigate(`/restaurant/${id}/reviews`, { replace: true });
        return;
      }

      setFlash('success', 'Review posted! Thanks for helping diners decide.');
      track('review_submitted_success', {
        restaurant_id: Number(id),
        rating_value: ratingValue,
        tag_count: tagCount,
        has_comment: hasComment,
        time_to_submit_ms: Math.max(0, Date.now() - draft.startedAt),
      });
      flushAnalytics();
      if (active) navigate(`/restaurant/${id}/reviews?new=${encodeURIComponent(data.review.id)}`, { replace: true });
    } catch (error) {
      if (token !== state.renderToken || state.compose !== compose) return;
      compose.submitting = false;

      if (error.status === 422) {
        track('review_submitted_failed', {
          restaurant_id: Number(id),
          error_code: error.code || 'VALIDATION_ERROR',
          retry_attempt: draft.failures,
        });
        applyServerFieldErrors(error);
        return;
      }

      if (error.status === 429 && error.code === 'RATE_LIMITED') {
        track('review_submitted_failed', { restaurant_id: Number(id), error_code: error.code, retry_attempt: draft.failures });
        flushAnalytics();
        const details = error.details || {};
        compose.eligibility = {
          canReview: false,
          nextAllowedAt: details.nextAllowedAt || null,
          existingReview: details.existingReview || null,
        };
        compose.banner = null;
        updateComposeDom();
        const top = $('#compose-banner');
        if (top && top.firstElementChild) top.firstElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const attempt = draft.failures;
      draft.failures += 1;
      saveDraft();
      track('review_submitted_failed', {
        restaurant_id: Number(id),
        error_code: error.code || 'UNKNOWN_ERROR',
        retry_attempt: attempt,
      });
      flushAnalytics();

      if (error.status === 0) {
        compose.banner = { type: 'retry', title: 'Connection lost.', message: 'Your review is saved — tap Retry.' };
      } else if (error.status >= 500) {
        compose.banner = { type: 'retry', title: 'Something went wrong on our side.', message: 'Your review is saved — tap Retry.' };
      } else {
        compose.banner = { type: 'info', title: 'We could not submit that just yet.', message: error.message || 'Your review is saved. Please try again.' };
      }
      updateComposeDom();
      const retryButton = $('#form-alert [data-action="retry-submit"]');
      const banner = $('#form-alert');
      if (banner) banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (retryButton) retryButton.focus({ preventScroll: true });
    }
  }

  function setFlash(type, message) {
    jsonSet(sessionStorage, 'zl_flash', { type, message });
  }

  async function renderCompose(token, route) {
    const id = route.id;
    setMeta('Write a review · Zomato Lite', 'Share a quick restaurant review in under 15 seconds.');
    $('#main').innerHTML = composeSkeletonMarkup();

    let restaurant;
    let eligibility = { canReview: true, nextAllowedAt: null, existingReview: null };
    try {
      const results = await Promise.allSettled([
        api(`/api/v1/restaurants/${id}`),
        api(`/api/v1/restaurants/${id}/reviews/eligibility`),
      ]);
      if (token !== state.renderToken) return;

      if (results[0].status === 'rejected') {
        const error = results[0].reason;
        if (error.status === 404) {
          renderNotFound('restaurant');
          return;
        }
        $('#main').innerHTML = errorMarkup('We could not open the review form', error.message);
        return;
      }
      restaurant = results[0].value.restaurant;
      if (results[1].status === 'fulfilled' && results[1].value && typeof results[1].value.canReview === 'boolean') {
        eligibility = results[1].value;
      }
    } catch (error) {
      if (token !== state.renderToken) return;
      $('#main').innerHTML = errorMarkup('We could not open the review form', error.message);
      return;
    }

    const draft = loadDraft(id) || createDraft(id);
    state.compose = {
      restaurant,
      draft,
      eligibility,
      submitting: false,
      banner: null,
      hoverRating: 0,
      fieldErrors: {},
    };
    // Persist the fresh draft (including its startedAt) so a refresh keeps timing.
    jsonSet(sessionStorage, draftKey(id), draft);

    document.title = `Write a review · ${restaurant.name} · Zomato Lite`;
    renderComposeView();
    track('review_compose_started', {
      restaurant_id: Number(id),
      source_page: storeGet(sessionStorage, 'zl_compose_source', 'direct') || 'direct',
    });
  }

  // ---------------------------------------------------------------------------
  // Global event wiring
  // ---------------------------------------------------------------------------

  // Internal links → SPA navigation, capturing attribution for analytics.
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest ? event.target.closest('a[href]') : null;
    if (!anchor) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;

    const rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

    let url;
    try {
      url = new URL(anchor.href, location.href);
    } catch {
      return;
    }
    if (url.origin !== location.origin) return;
    if (url.pathname.startsWith('/api/') || /\.(svg|png|jpg|jpeg|webp|ico|js|css|json|pdf)$/i.test(url.pathname)) return;

    event.preventDefault();
    const source = anchor.dataset.source;
    if (source) {
      if (/\/reviews\/new\/?$/.test(url.pathname)) storeSet(sessionStorage, 'zl_compose_source', source);
      else if (/\/reviews\/?$/.test(url.pathname)) storeSet(sessionStorage, 'zl_reviews_source', source);
    }
    navigate(url.pathname + url.search + url.hash);
  });

  document.addEventListener('click', (event) => {
    const target = event.target.closest ? event.target.closest('[data-action]') : null;
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'set-filter') {
      applyReviewQuery(target.dataset.filter, state.listing ? state.listing.sort : 'recent', true);
    } else if (action === 'toggle-text') {
      toggleReadMore(target);
    } else if (action === 'load-more') {
      loadMoreReviews();
    } else if (action === 'retry-filter') {
      if (state.listing) applyReviewQuery(state.listing.filter, state.listing.sort, true, true);
    } else if (action === 'retry-route') {
      handleRoute();
    } else if (action === 'cart-add' || action === 'cart-inc') {
      event.preventDefault();
      updateCart(target.dataset.itemId, 1);
    } else if (action === 'cart-dec') {
      event.preventDefault();
      updateCart(target.dataset.itemId, -1);
    } else if (action === 'open-cart') {
      openSheet();
    } else if (action === 'close-cart') {
      closeSheet();
    } else if (action === 'clear-cart') {
      state.cart = {};
      saveCart();
      if (state.restaurant) {
        menuItems(state.restaurant).forEach((item) => updateDishControls(item.id));
      }
      renderCartDock();
      closeSheet();
    } else if (action === 'select-rating') {
      selectRating(Number(target.dataset.rating));
    } else if (action === 'toggle-tag') {
      toggleTag(target.dataset.tag);
    } else if (action === 'retry-submit') {
      submitReview();
    }
  });

  document.addEventListener('change', (event) => {
    const target = event.target;
    if (target && target.id === 'sort-select' && state.listing) {
      applyReviewQuery(state.listing.filter, target.value, true);
    }
  });

  document.addEventListener('submit', (event) => {
    if (event.target && event.target.id === 'review-form') {
      event.preventDefault();
      submitReview();
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (!target || !state.compose) return;
    if (target.id === 'comment') handleCommentInput(target.value);
    else if (target.id === 'author-name') handleNameInput(target.value);
  });

  document.addEventListener('focusout', (event) => {
    const target = event.target;
    const compose = state.compose;
    if (!compose || !target || target.id !== 'comment') return;
    if (compose.fieldErrors.comment) return;
    const error = validateCommentClient(target.value);
    if (error) {
      compose.fieldErrors.comment = error;
      setFieldError('comment', error);
    }
  });

  // Hover preview for the star picker (pointer devices only).
  document.addEventListener('mouseover', (event) => {
    if (!state.route || state.route.name !== 'compose' || !state.compose) return;
    const compose = state.compose;
    if (compose.submitting || !compose.eligibility.canReview) return;
    const button = event.target.closest ? event.target.closest('#rating-picker .star-btn') : null;
    if (!button) return;
    const value = Number(button.dataset.rating);
    if (compose.hoverRating !== value) {
      compose.hoverRating = value;
      paintRatingPicker();
    }
  });

  document.addEventListener('mouseout', (event) => {
    if (!state.route || state.route.name !== 'compose' || !state.compose) return;
    const compose = state.compose;
    if (!compose.hoverRating) return;
    const from = event.target.closest ? event.target.closest('#rating-picker .star-btn') : null;
    if (!from) return;
    const to = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest('#rating-picker') : null;
    if (!to) {
      compose.hoverRating = 0;
      paintRatingPicker();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.sheetOpen) {
      closeSheet();
      return;
    }
    if (!state.route || state.route.name !== 'compose' || !state.compose) return;
    if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) return;
    const button = event.target.closest ? event.target.closest('#rating-picker .star-btn') : null;
    if (!button) return;
    if (state.compose.submitting || !state.compose.eligibility.canReview) return;
    event.preventDefault();
    const current = Number(button.dataset.rating);
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1;
    const next = Math.min(5, Math.max(1, current + delta));
    selectRating(next);
    const nextButton = $(`#rating-picker .star-btn[data-rating="${next}"]`);
    if (nextButton) nextButton.focus();
  });

  window.addEventListener('popstate', () => handleRoute());

  // Go!
  handleRoute();
})();
