# Security S5 Report — AI Bloomberg

**Date**: 2026-07-05 (updated 2026-07-04)
**Commits**: `7ea1677` (initial), `fe95d70` (wiring + bugfix)
**Build**: 142.07kB app + 189.63kB vendor
**Lint**: 0 errors, 0 warnings

---

## S5-1: Rate Limiter ✅

**File**: `src/utils/rateLimit.js` (new, 4.6kB)

Token bucket algorithm with per-domain configuration:

| Domain | Max Tokens | Rate (req/min) | Notes |
|--------|-----------|----------------|-------|
| `api.coingecko.com` | 10 | 10 | Market data |
| `api.coincap.io` | 10 | 10 | CoinGecko fallback |
| `api.github.com` | 10 | 10 | Trending repos |
| `api.llama.fi` | 10 | 10 | DeFi TVL |
| `gasstation.polygon.technology` | 5 | 5 | Gas fees |
| `datasets-server.huggingface.co` | 10 | 10 | HF leaderboards |
| `hn.algolia.com` | 20 | 20 | HN search (generous) |
| `export.arxiv.org` | 5 | 3 | ArXiv (strict) |
| All others | 15 | 15 | Default (passthrough for unlisted) |

**Design**: Token bucket (maxTokens = burst capacity, refillRate = sustained rate). Excess requests queued (not dropped), processed as tokens refill. Wraps `safeFetch` for URL validation. Exports `rateLimitedFetch(url, opts)` and `getRateLimitStats()`.

### Bug fix (fe95d70)
`getBucket()` returned the Map itself instead of the bucket entry — caused `bucket.get(hostname)` pattern to work by accident but was semantically wrong and would crash `getRateLimitStats()`. Fixed: returns `buckets.get(hostname)` directly. All 5 call sites updated.

### Wiring (fe95d70)
Rate limiter now ACTIVE across the entire fetch layer:
- **`fetchWithRetry()`** → uses `rateLimitedFetch()` instead of raw `fetch()` — all JSON API calls rate-limited
- **`fetchWithTimeout()`** → uses `rateLimitedFetch()` — all response-object fetches rate-limited
- **`fetchViaReadableProxy()`** → uses `rateLimitedFetch()` for r.jina.ai
- **`useMarketData.js`** → gas RPC + Polygon gas station use `safeFetch()` (validate URL)
- **`youtube.js`** → Piped/Invidious/Jina all use `safeFetch()` (validate URL)

**Zero raw `fetch()` calls remain** outside `safeFetch.js` leaf — full S3 + S5 coverage.

---

## S5-2: Error Boundaries ✅

**Existing**: `src/components/ErrorBoundary.jsx` (from Phase 2)
**Updated**: `src/App.jsx`

Added 3 new ErrorBoundary wrappers:
- `<ErrorBoundary name="News Detail">` — wraps NewsDetailModal
- `<ErrorBoundary name="Repo Summary">` — wraps RepoSummaryModal
- `<ErrorBoundary name="YouTube Player">` — wraps YouTubePlayer

**Total protected widgets** (12):
1. Ticker
2. Sentiment
3. Model Comparison
4. Benchmarks
5. Free API Key
6. HF Models
7. Agent Tracker
8. Sidebar
9. Trending
10. News Detail ← NEW
11. Repo Summary ← NEW
12. YouTube Player ← NEW

Each shows friendly fallback UI (red-tinted card with error message + retry button). Errors logged to console for debugging.

---

## S5-3: SECURITY.md ✅

**File**: `SECURITY.md` (7.3kB)

Contents:
- **External API sources**: 4 trust tiers, 45+ domains documented
- **Data flow diagram**: User Input → Sanitize → Fetch → Validate → Render
- **Security measures S1-S5**: CSP, input sanitization, safeFetch, storage security, rate limiting
- **Known limitations**: 8 items (client-side only, CORS proxy trust, no auth, etc.)
- **Contributing guidelines**: Checklist for adding new API sources, fetch rules, security review checklist

---

## Files Changed

| File | Action | Commit |
|------|--------|--------|
| `src/utils/rateLimit.js` | Created + bugfix | 7ea1677, fe95d70 |
| `src/utils/fetch.js` | Modified (rateLimitedFetch wired) | fe95d70 |
| `src/hooks/useMarketData.js` | Modified (safeFetch wired) | fe95d70 |
| `src/utils/youtube.js` | Modified (safeFetch wired) | fe95d70 |
| `src/App.jsx` | Modified (3 ErrorBoundary wrappers) | 7ea1677 |
| `src/components/ErrorBoundary.jsx` | Existing | 7ea1677 |
| `SECURITY.md` | Created | 7ea1677 |
