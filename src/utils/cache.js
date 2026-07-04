/**
 * Shared localStorage cache with TTL.
 * Replaces the 4+ inline readCache/writeCache implementations.
 *
 * Usage:
 *   import { readCache, writeCache, clearCache } from './cache';
 *   const data = readCache('ai-bloomberg-market', 10 * 60 * 1000);
 *   writeCache('ai-bloomberg-market', myData);
 */

import { validateCacheShape } from './sanitize';

const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Read cached data from localStorage. Returns null if missing, expired, or malformed.
 * @param {string} key - localStorage key
 * @param {number} ttl - Time-to-live in ms (default 5min)
 * @returns {*} Parsed data or null
 */
export function readCache(key, ttl = DEFAULT_TTL) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const validated = validateCacheShape(parsed);
    if (!validated) return null;
    if (Date.now() - validated.ts > ttl) return null;
    return validated.data;
  } catch {
    return null;
  }
}

/**
 * Write data to localStorage cache with current timestamp.
 * @param {string} key - localStorage key
 * @param {*} data - Data to cache (must be JSON-serializable)
 */
export function writeCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Storage full or disabled — silently ignore
  }
}

/**
 * Remove a specific cache key.
 * @param {string} key
 */
export function clearCache(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/**
 * Remove all localStorage entries matching a prefix.
 * Useful for clearing stale cache entries on mount.
 * @param {string} prefix - Key prefix to match (e.g. 'ai-bloomberg-news-cache')
 */
export function clearCachePrefix(prefix) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore
  }
}
