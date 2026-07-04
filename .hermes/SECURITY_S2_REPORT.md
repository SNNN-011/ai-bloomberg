# Security Phase S2 Report — Input Validation & Sanitization

**Date:** 2026-07-04  
**Commit:** 7988e73  
**Status:** All 4 tasks complete. Lint: 0 errors/warnings. Build: pass (137.73 kB main).

## S2-1: sanitizeQuery() Utility ✅

**New file:** `src/utils/sanitize.js` — central sanitization module

**sanitizeQuery(query):**
- Trims whitespace
- Limits to 200 chars max
- Strips control characters (0x00-0x1F) except newline (\n) and tab (\t)
- Returns clean string (callers use `encodeURIComponent()` for URLs)

**Applied to:**
- `src/utils/search.js` — `searchAINews()`, `fetchGoogleNews()`, `fetchHackerNews()`
- `src/utils/youtube.js` — `searchYouTube()` (all 3 API tiers: Piped, Invidious, Jina)
- `src/hooks/useSearch.js` — `handleSearch()` before passing to fetchNews

## S2-2: API Response Validation ✅

**ensureArray(value, source)** — validates arrays, returns `[]` on non-array with console warning

**Applied to hooks:**
- `useNews.js` — validates `searchAINews` result is array, filters items to require `title` + `url`
- `useMarketData.js` — validates CoinGecko response object, CoinCap `data` array, crypto result array
- `useGithubTrending.js` — validates `fetchTrending()` result via `ensureArray()`
- `useWeb3Trending.js` — validates CoinGecko trending `coins` array, token/protocol result arrays

**Pattern:** All hooks use `ensureArray()` before setting state. No crashes on malformed API responses.

## S2-3: localStorage Validation ✅

**validateCacheShape(parsed)** — validates `{ts: number, data: *}` shape for cache entries

**cache.js readCache():** Now uses `validateCacheShape()` — rejects malformed JSON, missing `ts` field, non-numeric timestamps

**Direct localStorage reads hardened:**
- `useGithubTrending.js` `loadPersisted()` — validates `repos` is array, `history` is array, `lastPoll` is number
- `useAlerts.js` `readAlerts()` — validates parsed result is array
- `useBookmarks.js` `readBookmarks()` — validates parsed result is array
- `useReadingHistory.js` — validates parsed result is array before creating Set
- `useAgentTracker.js` `loadCache()` — validates `agents` is array, `lastFetch` is number

**Result:** All localStorage reads return safe defaults (empty array/null) on malformed data. No crashes possible.

## S2-4: Jina Response Sanitization ✅

**sanitizeJinaText(text)** — regex-based tag stripping (preserves markdown formatting):
- Removes `<script>`, `<iframe>`, `<object>`, `<embed>`, `<applet>`, `<form>` tags + content
- Strips `on*` event handler attributes (onclick, onerror, etc.)
- Strips `javascript:` protocol strings

**sanitizeJinaHtml(html)** — DOMParser-based for full HTML (used where HTML is expected):
- Removes dangerous elements via `querySelectorAll`
- Strips event handlers from all elements
- Blocks `javascript:`, `data:`, `vbscript:` URLs in href/src/action
- Blocks `style` attributes with `url(javascript:...)`

**Applied to:**
- `src/utils/fetch.js` `fetchViaReadableProxy()` — sanitizes Jina primary response
- `src/utils/github.js` `fetchViaJina()` — sanitizes trending page markdown
- `src/utils/youtube.js` `searchYouTubeViaJina()` — sanitizes YouTube search scrape
- `src/components/RepoSummaryModal.jsx` `parseInline()` — `isSafeUrl()` blocks javascript:/data:/vbscript: URLs in markdown links and images

## Files Changed (16 total)

| File | Changes |
|------|---------|
| `src/utils/sanitize.js` | **NEW** — sanitizeQuery, sanitizeJinaHtml, sanitizeJinaText, validateApiResponse, ensureArray, validateCacheShape |
| `src/utils/search.js` | Import + apply sanitizeQuery to searchAINews, fetchGoogleNews, fetchHackerNews |
| `src/utils/youtube.js` | Import + apply sanitizeQuery to searchYouTube, sanitizeJinaText to Jina fallback |
| `src/utils/fetch.js` | Import + sanitize Jina text in fetchViaReadableProxy |
| `src/utils/github.js` | Import + sanitize Jina markdown in fetchViaJina |
| `src/utils/cache.js` | Import + use validateCacheShape in readCache |
| `src/hooks/useSearch.js` | Import + sanitizeQuery on handleSearch |
| `src/hooks/useNews.js` | Import ensureArray + validate results + filter items |
| `src/hooks/useMarketData.js` | Import ensureArray + validate CoinGecko/CoinCap/crypto results |
| `src/hooks/useGithubTrending.js` | Import ensureArray + validate incoming + hardened loadPersisted |
| `src/hooks/useWeb3Trending.js` | Import ensureArray + validate tokens/protocols |
| `src/hooks/useAlerts.js` | Array validation in readAlerts |
| `src/hooks/useBookmarks.js` | Array validation in readBookmarks |
| `src/hooks/useReadingHistory.js` | Array validation in readIds initializer |
| `src/hooks/useAgentTracker.js` | Shape validation in loadCache |
| `src/components/RepoSummaryModal.jsx` | isSafeUrl() blocks dangerous URLs in markdown links |
