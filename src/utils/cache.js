/**
 * Shared localStorage cache with TTL, versioning, and quota management.
 * Replaces the 4+ inline readCache/writeCache implementations.
 *
 * Usage:
 *   import { readCache, writeCache, clearCache } from './cache';
 *   const data = readCache('ai-bloomberg-market', 10 * 60 * 1000);
 *   writeCache('ai-bloomberg-market', myData);
 */

import { validateCacheShape } from './sanitize';

const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

// --- S4-3: Cache versioning ---
// Bump this on each deploy that changes cache shape/content.
const APP_VERSION = '1.0.0';
const VERSION_PREFIX = `abv${APP_VERSION}:`;

/**
 * Check all localStorage keys for old version prefixes and remove them.
 * Called once on module load to prevent stale data from prior app versions.
 */
function migrateOldVersions() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      // Remove keys with old version prefix (abv...) that don't match current version
      if (key && /^abv/.test(key) && !key.startsWith(VERSION_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore
  }
}
migrateOldVersions();

// --- S4-1: Storage quota management ---
const QUOTA_SOFT_LIMIT = 4.5 * 1024 * 1024; // 4.5MB — warn + evict
const QUOTA_HARD_LIMIT = 5 * 1024 * 1024;    // 5MB — browser limit

/**
 * Calculate total bytes used by all localStorage keys.
 * @returns {{ totalBytes: number, count: number }}
 */
export function getStorageUsage() {
  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) ?? '';
      // 2 bytes per char (UTF-16) for both key and value
      totalBytes += (key.length + val.length) * 2;
    }
  } catch {
    // ignore
  }
  return { totalBytes, count: localStorage.length };
}

/**
 * Evict oldest versioned cache entries to free space.
 * Sorts by the `ts` field inside each value; removes entries until under QUOTA_SOFT_LIMIT.
 */
function evictOldestEntries() {
  const entries = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(VERSION_PREFIX)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(key) ?? '{}');
        entries.push({ key, ts: typeof parsed.ts === 'number' ? parsed.ts : Infinity });
      } catch {
        entries.push({ key, ts: Infinity });
      }
    }
  } catch {
    return;
  }

  // Oldest first
  entries.sort((a, b) => a.ts - b.ts);

  let usage = getStorageUsage().totalBytes;
  for (const entry of entries) {
    if (usage <= QUOTA_SOFT_LIMIT) break;
    try {
      const val = localStorage.getItem(entry.key) ?? '';
      localStorage.removeItem(entry.key);
      usage -= (entry.key.length + val.length) * 2;
    } catch {
      break;
    }
  }
}

/**
 * Check storage usage and evict if necessary. Logs warnings at 80%.
 */
function checkAndEvict() {
  const { totalBytes } = getStorageUsage();
  const ratio = totalBytes / QUOTA_HARD_LIMIT;
  if (ratio >= 0.8) {
    console.warn(
      `[cache] Storage usage at ${(ratio * 100).toFixed(1)}% (${(totalBytes / 1024 / 1024).toFixed(2)}MB of 5MB). Evicting oldest entries.`
    );
    evictOldestEntries();
  }
}

// --- Public API ---

/**
 * Read cached data from localStorage. Returns null if missing, expired, or malformed.
 * @param {string} key - localStorage key
 * @param {number} ttl - Time-to-live in ms (default 5min)
 * @returns {*} Parsed data or null
 */
export function readCache(key, ttl = DEFAULT_TTL) {
  try {
    const versionedKey = VERSION_PREFIX + key;
    const raw = localStorage.getItem(versionedKey);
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
    checkAndEvict();
    const versionedKey = VERSION_PREFIX + key;
    localStorage.setItem(versionedKey, JSON.stringify({ ts: Date.now(), data }));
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
    localStorage.removeItem(VERSION_PREFIX + key);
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
    const versionedPrefix = VERSION_PREFIX + prefix;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(versionedPrefix)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ignore
  }
}
