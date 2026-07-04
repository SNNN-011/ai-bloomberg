# Security Phase S2 — Input Validation & Sanitization Report

**Status:** ✅ All 4 tasks complete  
**Commit:** 7988e73  
**Date:** 2026-07-05  
**Build:** 139.68kB (0 errors, 0 warnings)

---

## S2-1: sanitizeQuery() Utility

**File:** `src/utils/sanitize.js`

Created `sanitizeQuery(query)`:
- Trims whitespace
- Limits input to 200 chars (`.slice(0, 200)`)
- Strips control characters (0x00-0x08, 0x0B, 0x0C, 0x0E-0x1F) — preserves newline/tab
- Returns empty string for non-string input
- Callers use `encodeURIComponent(safeQuery)` for URL encoding

**Applied to all query-bearing fetch calls:**
| File | Function | sanitizeQuery? |
|------|----------|----------------|
| `src/utils/search.js` | fetchGoogleNews | ✅ |
| `src/utils/search.js` | fetchHackerNews | ✅ |
| `src/utils/search.js` | searchAINews (main entry) | ✅ |
| `src/utils/youtube.js` | searchYouTube | ✅ |
| `src/hooks/useSearch.js` | fetchNews | ✅ |

**Not applicable (no user query):** fetchRedditAI (hardcoded subs), fetchTechRSS (hardcoded URLs), fetchArxivAI (hardcoded queries), fetchWeb3RSS (hardcoded URLs).

---

## S2-2: Validate API Responses

**Utility:** `ensureArray(value, source)` in `src/utils/sanitize.js`
- Returns `Array.isArray(value) ? value : []`
- Logs warning when expected array receives non-array
- Null/undefined → safe empty array (no crash)

**Per-hook validation:**

| Hook | Validation |
|------|-----------|
| `useNews.js` | `ensureArray(results, 'news')` + `.filter(item => item.title && item.url)` |
| `useMarketData.js` | `ensureArray(cryptoResult.value, 'market-crypto')` for CoinGecko/CoinCap |
| `useGithubTrending.js` | `ensureArray(incoming, 'github-trending')` — rejects empty |
| `useWeb3Trending.js` | `ensureArray(tokenResult.value, 'web3-tokens')` + `ensureArray(protocolResult.value, 'web3-protocols')` |
| `youtube.js` | `Array.isArray(items)` checks for Piped + Invidious responses |

**Also:** `validateApiResponse(data, source)` in sanitize.js for null/undefined response checks.

---

## S2-3: Validate localStorage Reads

**File:** `src/utils/cache.js` — `readCache()`

Uses `validateCacheShape(parsed)`:
- Verifies parsed value is a non-null object
- Checks `ts` field exists and is a finite number (accepts `ts` or `timestamp`)
- Checks `data` field exists
- Returns `null` (not crash) on malformed data
- All try/catch blocks return `null` on JSON parse errors

**Direct localStorage reads also validated:**

| File | Function | Validation |
|------|----------|-----------|
| `useGithubTrending.js` | `loadPersisted()` | Checks `parsed.repos` is array, `parsed.history` is array, `parsed.lastPoll` is number |
| `useBookmarks.js` | Base64 decode + JSON parse | Try/catch → empty array |
| `useReadingHistory.js` | Base64 decode + JSON parse | Try/catch → empty array |
| `useAlerts.js` | JSON parse | Try/catch → safe defaults |

---

## S2-4: Sanitize Jina Responses

**Files:** `src/utils/sanitize.js` — two complementary functions:

### sanitizeJinaHtml(html) — for HTML responses
- Uses `DOMParser().parseFromString(html, 'text/html')` (safe, no script execution)
- Removes dangerous elements: `<script>`, `<iframe>`, `<object>`, `<embed>`, `<applet>`, `<form>`, `<base>`
- Removes all `on*` event handler attributes (onclick, onerror, onload, etc.)
- Removes `javascript:`, `data:`, `vbscript:` protocol URLs in href/src/action
- Removes `style` attributes containing `url(javascript:...)`

### sanitizeJinaText(text) — for text/markdown responses
- Regex strips `<script>`, `<iframe>`, `<object>`, `<embed>`, `<applet>`, `<form>` tags + content
- Removes `on*=` event handler attributes
- Removes `javascript:` protocol strings

**Applied to all Jina consumers:**

| File | Function | Sanitizer |
|------|----------|-----------|
| `src/utils/fetch.js` | fetchViaReadableProxy | sanitizeJinaText |
| `src/utils/github.js` | fetchViaJina | sanitizeJinaText |
| `src/utils/youtube.js` | searchYouTubeViaJina | sanitizeJinaText |
| `src/components/RepoSummaryModal.jsx` | fetchContent | via fetchViaReadableProxy (which calls sanitizeJinaText) |

**RepoSummaryModal bonus:** Rendered markdown is parsed into React elements via custom `renderMarkdown()` + `parseInline()`. No `dangerouslySetInnerHTML` or `innerHTML` used. Links validated with `isSafeUrl()` that blocks `javascript:` and `data:` protocols.

---

## Verification

- `npm run lint` → 0 warnings, 0 errors (67 files, 91 rules)
- `npm run build` → 139.68kB main bundle, builds in 6.17s
- No dead endpoints or broken imports
