# Security Phase S4 — Data Protection Report

**Date:** 2026-07-04  
**Commit:** 35f568d  
**Build:** 139.55kB app (lint 0 errors)

## Summary

All 3 S4 tasks completed. localStorage data is now version-aware, quota-managed, and sensitive data is encoded.

## S4-1: localStorage Quota Management

**File:** `src/utils/cache.js`

| Feature | Detail |
|---|---|
| `getStorageUsage()` | Returns `{totalBytes, count}` — sums all localStorage keys (UTF-16, 2 bytes/char) |
| `checkAndEvict()` | Runs before every `writeCache()`. Warns at **80% of 5MB** (~4MB). Evicts oldest versioned entries above **4.5MB soft limit** |
| Eviction strategy | Sorts versioned cache entries by `ts` field, removes oldest first until under 4.5MB |
| Targeted eviction | Only evicts `abv*` prefixed keys (versioned cache), leaves bookmarks/history alone |

**Thresholds:**
- 🟢 Normal: < 4MB (80%)
- 🟡 Warning + evict: ≥ 4MB (80% of 5MB) → logs `[cache] Storage warning`
- 🔴 Hard limit: 5MB browser limit (catch block in writeCache)

## S4-2: Sensitive Data Encoding

**Files:** `useBookmarks.js`, `useReadingHistory.js`

| Feature | Detail |
|---|---|
| Encoding | Base64 via `btoa()`/`atob()` — prevents casual DevTools reading |
| Format | `v1:<base64(JSON)>` — version prefix enables future migration |
| Migration | Transparent: plain JSON (legacy) and `v1:` base64 both decoded on read |
| Storage keys | Changed to `-v1` suffix to force clean slate (old data abandoned gracefully) |
| Reversibility | Fully reversible — `decodeData()` handles both formats |

**Why Base64 not encryption:** No key management needed, no Web Crypto async overhead, sufficient for casual obfuscation. Sensitive data scope is bookmarks + reading history (not PII/secrets).

## S4-3: Cache Versioning

**File:** `src/utils/cache.js`

| Feature | Detail |
|---|---|
| `APP_VERSION` | `'1.0.0'` — bump on deploy that changes cache shape |
| `VERSION_PREFIX` | `'abv1.0.0:'` — all cache keys prefixed |
| `migrateOldVersions()` | Runs once at module load. Scans all `abv*` keys, removes those not matching current version |
| Key format | `abv1.0.0:ai-bloomberg-market` etc. |
| Old keys | Any `abv0.9.0:*` or bare `ai-bloomberg-*` keys left in place (not versioned, won't conflict) |

## Files Changed

| File | Changes |
|---|---|
| `src/utils/cache.js` | +versioning prefix, +quota management, +getStorageUsage(), +migrateOldVersions() |
| `src/hooks/useBookmarks.js` | +base64 encode/decode, storage key → `-v1`, legacy migration |
| `src/hooks/useReadingHistory.js` | +base64 encode/decode, storage key → `-v1`, legacy migration |
