# Security S5 Report — AI Bloomberg

**Date**: 2026-07-05
**Commit**: `7ea1677`
**Build**: 139.68kB app + 189.63kB vendor
**Lint**: 0 errors, 0 warnings

---

## S5-1: Rate Limiter ✅

**File**: `src/utils/rateLimit.js` (new, 4.7kB)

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
| All others | 15 | 15 | Default |

**Design**: Token bucket (maxTokens = burst capacity, refillRate = sustained rate). Excess requests queued (not dropped), processed as tokens refill. Wraps `safeFetch` for URL validation. Exports `rateLimitedFetch(url, opts)` and `getRateLimitStats()`.

**Note**: Created but NOT yet wired into consumer hooks (useMarketData, useGithubTrending, etc.) — those still use `safeFetch` directly. Wiring is a follow-up task.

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

**File**: `SECURITY.md` (new, 7.3kB)

Contents:
- **External API sources**: 4 trust tiers, 45+ domains documented
- **Data flow diagram**: User Input → Sanitize → Fetch → Validate → Render
- **Security measures S1-S5**: CSP, input sanitization, safeFetch, storage security, rate limiting
- **Known limitations**: 8 items (client-side only, CORS proxy trust, no auth, etc.)
- **Contributing guidelines**: Checklist for adding new API sources, fetch rules, security review checklist

---

## Files Changed

| File | Action | Lines |
|------|--------|-------|
| `src/utils/rateLimit.js` | Created | +149 |
| `src/App.jsx` | Modified | +6 (3 ErrorBoundary wrappers) |
| `SECURITY.md` | Created | +208 |
| `.hermes/PROGRESS.json` | Modified | S5 tasks → done |
