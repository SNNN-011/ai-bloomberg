/**
 * Shared fetch helpers: retry with exponential backoff, timeout, 429 handling.
 * Replaces the inline fetchWithRetry in useMarketData.
 */

const DEFAULT_TIMEOUT = 15000; // 15s
const DEFAULT_RETRIES = 2;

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
  const timeout = opts.timeout || DEFAULT_TIMEOUT;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        ...opts,
        signal: opts.signal || AbortSignal.timeout(timeout),
      });

      if (res.status === 429) {
        const wait = Math.min(1000 * Math.pow(2, attempt), 5000);
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, wait));
          continue;
        }
        throw new Error(`Rate limited (429) after ${maxRetries + 1} attempts`);
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (attempt === maxRetries) throw e;
      const wait = Math.min(1000 * Math.pow(2, attempt), 5000);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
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
  const res = await fetch(url, {
    ...opts,
    signal: opts.signal || AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}
