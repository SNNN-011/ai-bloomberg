/**
 * Rate limiter — Token bucket algorithm per domain.
 *
 * Prevents exceeding per-domain API rate limits by queuing excess requests.
 * Applied to: CoinGecko, GitHub, Piped/Invidious, HuggingFace, DefiLlama, etc.
 *
 * Usage:
 *   import { rateLimitedFetch } from './rateLimit';
 *   const data = await rateLimitedFetch('https://api.coingecko.com/...', { signal });
 */

import { safeFetch } from './safeFetch';

// ── Per-domain rate config ──────────────────────────────────────────────
// maxTokens = max burst, refillRate = tokens per second
const DOMAIN_LIMITS = {
  'api.coingecko.com':              { maxTokens: 10, refillRate: 10 / 60 },   // ~10 req/min
  'api.coincap.io':                 { maxTokens: 10, refillRate: 10 / 60 },   // ~10 req/min (CoinGecko fallback)
  'api.github.com':                 { maxTokens: 10, refillRate: 10 / 60 },   // ~10 req/min
  'api.llama.fi':                   { maxTokens: 10, refillRate: 10 / 60 },   // ~10 req/min (DefiLlama)
  'gasstation.polygon.technology':  { maxTokens: 5,  refillRate: 5 / 60 },   // ~5 req/min
  'datasets-server.huggingface.co': { maxTokens: 10, refillRate: 10 / 60 },   // ~10 req/min
  'hn.algolia.com':                 { maxTokens: 20, refillRate: 20 / 60 },   // ~20 req/min (generous)
  'export.arxiv.org':               { maxTokens: 5,  refillRate: 3 / 60 },   // ~3 req/min (strict)
};

// Default for unlisted domains
const DEFAULT_LIMIT = { maxTokens: 15, refillRate: 15 / 60 };

// ── Token bucket state per domain ───────────────────────────────────────
const buckets = new Map();

function getBucket(hostname) {
  if (!buckets.has(hostname)) {
    const config = DOMAIN_LIMITS[hostname] || DEFAULT_LIMIT;
    buckets.set(hostname, {
      tokens: config.maxTokens,
      maxTokens: config.maxTokens,
      refillRate: config.refillRate,
      lastRefill: Date.now(),
      queue: [],
    });
  }
  return buckets;
}

/**
 * Try to consume a token from the domain bucket.
 * Returns true if token available, false if request should be queued.
 */
function tryConsume(hostname) {
  const bucket = getBucket(hostname);
  const b = bucket.get(hostname);

  // Refill tokens based on elapsed time
  const now = Date.now();
  const elapsed = (now - b.lastRefill) / 1000;
  b.tokens = Math.min(b.maxTokens, b.tokens + elapsed * b.refillRate);
  b.lastRefill = now;

  if (b.tokens >= 1) {
    b.tokens -= 1;
    return true;
  }
  return false;
}

/**
 * Process queued requests for a domain when tokens become available.
 */
function processQueue(hostname) {
  const bucket = getBucket(hostname);
  const b = bucket.get(hostname);

  while (b.queue.length > 0 && b.tokens >= 1) {
    b.tokens -= 1;
    const { resolve, reject, fn } = b.queue.shift();
    fn().then(resolve, reject);
  }

  // If queue still has items, schedule next refill check
  if (b.queue.length > 0) {
    const msUntilToken = ((1 - b.tokens) / b.refillRate) * 1000;
    setTimeout(() => processQueue(hostname), Math.max(msUntilToken, 100));
  }
}

/**
 * Fetch with per-domain rate limiting. Wraps safeFetch.
 * Excess requests are queued (not dropped) and processed as tokens refill.
 *
 * @param {string} url - URL to fetch (must pass safeFetch validation)
 * @param {RequestInit} [opts] - Fetch options
 * @returns {Promise<Response>}
 */
export function rateLimitedFetch(url, opts = {}) {
  const parsed = new URL(url);
  const hostname = parsed.hostname;

  // If no rate limit configured for this domain, just safeFetch directly
  if (!(hostname in DOMAIN_LIMITS)) {
    return safeFetch(url, opts);
  }

  return new Promise((resolve, reject) => {
    const fn = () => safeFetch(url, opts);

    if (tryConsume(hostname)) {
      fn().then(resolve, reject);
    } else {
      // Queue the request
      const bucket = getBucket(hostname);
      const b = bucket.get(hostname);
      b.queue.push({ resolve, reject, fn });

      // Schedule queue processing
      const msUntilToken = ((1 - b.tokens) / b.refillRate) * 1000;
      setTimeout(() => processQueue(hostname), Math.max(msUntilToken, 100));
    }
  });
}

/**
 * Get current rate limiter stats (for debugging).
 * @returns {Object} Per-domain stats
 */
export function getRateLimitStats() {
  const stats = {};
  for (const [hostname, bucket] of buckets) {
    const b = bucket.get(hostname);
    stats[hostname] = {
      tokens: Math.round(b.tokens * 100) / 100,
      maxTokens: b.maxTokens,
      queued: b.queue.length,
      refillPerSec: Math.round(b.refillRate * 1000) / 1000,
    };
  }
  return stats;
}
