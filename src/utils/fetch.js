/**
 * Shared fetch helpers: retry with exponential backoff, timeout, 429 handling,
 * CORS proxy fallback chain, and readable-proxy (r.jina.ai) fallback.
 * Includes in-flight request deduplication to prevent duplicate network calls.
 */

import { CORS_PROXIES } from '../lib/constants';
import { sanitizeJinaText } from './sanitize';
import { rateLimitedFetch } from './rateLimit';

const DEFAULT_TIMEOUT = 15000; // 15s
const DEFAULT_RETRIES = 2;

// ── In-flight request deduplication ─────────────────────────────────────
// Tracks pending promises by URL. If a request is already in-flight for a
// given URL, callers get the same promise instead of a new network call.
// This prevents duplicate requests from React strict mode, fast refresh,
// or multiple components mounting simultaneously.

const inflightRequests = new Map();

/**
 * Wrap a fetch-like async function with URL-based deduplication.
 * If the same URL is already being fetched, returns the existing promise.
 * Cleans up automatically after settlement (resolve or reject).
 *
 * @param {string} url - Request URL (dedup key)
 * @param {() => Promise<T>} fetchFn - The actual fetch function to call
 * @returns {Promise<T>}
 */
export function dedupedFetch(url, fetchFn) {
  if (inflightRequests.has(url)) {
    return inflightRequests.get(url);
  }

  const promise = fetchFn().finally(() => {
    inflightRequests.delete(url);
  });

  inflightRequests.set(url, promise);
  return promise;
}

/**
 * Fetch with exponential backoff retry.
 * - Retries on network errors and 429 (rate limit) responses
 * - Respects AbortSignal.timeout for each attempt
 * - Returns parsed JSON
 *
 * @param {string} url - URL to fetch
 * @param {RequestInit} opts - fetch options (headers, method, etc.)
 * @param {number} maxRetries - Max retry attempts (default 2)
 * @returns {Promise<any>} Parsed JSON response
 */
export async function fetchWithRetry(url, opts = {}, maxRetries = DEFAULT_RETRIES) {
  return dedupedFetch(url, async () => {
    const { timeout: customTimeout, signal: customSignal, ...fetchOpts } = opts;
    const timeout = customTimeout || DEFAULT_TIMEOUT;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await rateLimitedFetch(url, {
          ...fetchOpts,
          signal: customSignal || AbortSignal.timeout(timeout),
        });

        if (res.status === 429) {
          const wait = Math.min(1000 * Math.pow(2, attempt), 5000);
          if (attempt < maxRetries) {
            await new Promise((r) => setTimeout(r, wait));
            continue;
          }
          throw new Error(`Rate limited (429) after ${maxRetries + 1} attempts`);
        }

        if (!res.ok) {
          // 4xx client errors (except 429) are permanent — don't retry
          if (res.status >= 400 && res.status < 500 && res.status !== 429) {
            throw Object.assign(new Error(`HTTP ${res.status}`), { noRetry: true });
          }
          throw new Error(`HTTP ${res.status}`);
        }
        return await res.json();
      } catch (e) {
        if (attempt === maxRetries || e.noRetry) throw e;
        const wait = Math.min(1000 * Math.pow(2, attempt), 5000);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  });
}

/**
 * Fetch with timeout, returns Response object (for non-JSON responses like XML/text).
 * No retry — use fetchWithRetry for JSON APIs that benefit from retry.
 *
 * @param {string} url
 * @param {RequestInit} opts - fetch options
 * @param {number} timeout - Timeout in ms (default 15000)
 * @returns {Promise<Response>}
 */
export async function fetchWithTimeout(url, opts = {}, timeout = DEFAULT_TIMEOUT) {
  return dedupedFetch(url, async () => {
    const res = await rateLimitedFetch(url, {
      ...opts,
      signal: opts.signal || AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  });
}

// ── CORS Proxy Fallback Chain ───────────────────────────────────────────

/**
 * Fetch a URL through the CORS proxy fallback chain.
 * Tries each proxy in CORS_PROXIES (from constants.js) until one succeeds.
 * Use for cross-origin RSS/API endpoints that lack CORS headers.
 *
 * @param {string} url - Target URL to fetch
 * @param {RequestInit} opts - Fetch options (headers, etc.)
 * @param {number} timeout - Timeout per attempt in ms (default 15000)
 * @returns {Promise<Response>}
 */
export async function fetchWithCorsFallback(url, opts = {}, timeout = DEFAULT_TIMEOUT) {
  let lastErr;
  for (const makeProxyUrl of CORS_PROXIES) {
    try {
      const proxyUrl = makeProxyUrl(url);
      const res = await fetchWithTimeout(proxyUrl, opts, timeout);
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('All CORS proxies failed');
}

// ── Readable Proxy (r.jina.ai) with CORS Fallback ──────────────────────

/**
 * Fetch text content via r.jina.ai (returns cleaned text/markdown).
 * Falls back to CORS proxy chain if r.jina.ai fails.
 *
 * Primary: r.jina.ai/{url} — server-side text extraction, returns clean text
 * Fallback: CORS_PROXIES on raw URL — returns raw content (may include HTML)
 *
 * @param {string} url - Target URL
 * @param {number} timeout - Timeout in ms (default 20000)
 * @returns {Promise<string>} Text content
 */
export async function fetchViaReadableProxy(url, timeout = 20000) {
  // Primary: r.jina.ai (returns clean text/markdown)
  try {
    const jinaUrl = `https://r.jina.ai/${url}`;
    const res = await rateLimitedFetch(jinaUrl, {
      signal: AbortSignal.timeout(timeout),
      headers: { 'Accept': 'text/plain' },
    });
    if (res.ok) {
      const raw = await res.text();
      // Sanitize: strip embedded HTML/scripts from Jina responses
      return sanitizeJinaText(raw) || raw;
    }
  } catch {
    // r.jina.ai failed, fall through to CORS proxy fallback
  }

  // Fallback: fetch raw content via CORS proxies
  const res = await fetchWithCorsFallback(url, {}, timeout);
  return await res.text();
}
