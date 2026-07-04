# Security Improvement Plan — AI Bloomberg

## Audit Summary

| Area | Status | Severity |
|------|--------|----------|
| npm dependencies | ✅ 0 vulnerabilities | — |
| innerHTML usage | ⚠️ 1 instance (text.js:15) | Low (safe pattern) |
| target="_blank" no rel | ❌ 11 links in 8 files | Medium |
| localStorage usage | ⚠️ 10+ files, no validation | Medium |
| CSP headers | ❌ None configured | High |
| Input sanitization | ❌ Search queries unescaped | Medium |
| API response validation | ❌ None | Medium |
| Source maps exposed | ⚠️ Default Vite behavior | Low |
| Subresource Integrity | ❌ External scripts no SRI | Medium |
| Rate limiting | ❌ None | Low |

---

## Phase S1 — Quick Wins (Critical fixes, low effort)

### S1-1: Add `rel="noopener noreferrer"` to all `target="_blank"` links
**Files:** AgentTracker, FreeAPIKey, HFTrendingModels, ModelComparison, NewsDetailModal, RepoSummaryModal, TrendingTerminal, Web3Trending
**Why:** Prevents reverse tabnabbing — malicious linked page can't access `window.opener`
**Fix:** Add `rel="noopener noreferrer"` to all 11 affected links

### S1-2: Replace innerHTML with DOMParser in text.js
**File:** src/utils/text.js:14-16
**Why:** Current pattern (create div → innerHTML → textContent) is safe but DOMParser is cleaner and doesn't touch DOM at all
**Fix:**
```js
export function stripHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
```

### S1-3: Add Vite security headers (CSP, X-Frame-Options, etc.)
**File:** vite.config.js
**Why:** Prevents clickjacking, XSS, MIME sniffing
**Fix:** Add `vite-plugin-csp-guard` or manual headers in dev server config
```
Content-Security-Policy: default-src 'self'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self' https:; frame-src https://www.youtube.com;
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

### S1-4: Disable source maps in production build
**File:** vite.config.js
**Why:** Source maps expose full source code in production
**Fix:** `build.sourcemap: false` (or 'hidden' for error reporting only)

---

## Phase S2 — Input Validation & Sanitization

### S2-1: Sanitize search query inputs
**Files:** src/utils/search.js, src/utils/youtube.js, src/hooks/useNews.js
**Why:** User input goes directly into API URLs — potential injection
**Fix:** Create `sanitizeQuery(q)` utility — trim, limit length (200 chars), strip control chars, encode properly

### S2-2: Validate API responses before using
**Files:** src/hooks/useNews.js, src/hooks/useMarketData.js, src/hooks/useGithubTrending.js, src/hooks/useWeb3Trending.js
**Why:** Malformed API response could crash app or inject data
**Fix:** Add response shape validation — check required fields exist, types correct, array lengths reasonable

### S2-3: Validate localStorage reads
**Files:** All 10+ files using localStorage
**Why:** Corrupted localStorage (manual edit, extension, XSS) could crash app on load
**Fix:** Add schema validation to readCache — verify shape matches expected structure before using

### S2-4: Sanitize r.jina.ai response content
**Files:** src/utils/search.js (Jina fallback), src/components/NewsDetailModal.jsx, src/components/RepoSummaryModal.jsx
**Why:** Jina returns scraped HTML/markdown — could contain malicious content
**Fix:** Strip scripts, event handlers, and dangerous URLs from Jina responses before rendering

---

## Phase S3 — External Resource Security

### S3-1: Add integrity checks to external scripts
**File:** src/hooks/useYouTubePlayer.js (YouTube IFrame API)
**Why:** Man-in-the-middle could inject malicious code via compromised CDN
**Fix:** Add SRI hash to YouTube script tag, or use `crossorigin="anonymous"` + `integrity` attribute

### S3-2: Validate external URL patterns before fetch
**Files:** All files making fetch() calls
**Why:** SSRF-like attacks if URLs are constructed from user input
**Fix:** Create `safeFetch(url, options)` — validate URL is HTTPS, hostname is in allowlist, no credentials in URL

### S3-3: Add Content-Security-Policy for external resources
**File:** index.html or vite.config.js
**Why:** Restrict which external domains can load resources
**Fix:** CSP directive listing allowed domains for script, style, img, connect, frame

---

## Phase S4 — Data Protection

### S4-1: Add localStorage quota management
**File:** src/utils/cache.js
**Why:** localStorage is ~5MB — app could fill it with cached news data
**Fix:** Add size tracking, auto-evict oldest entries when approaching quota

### S4-2: Encrypt sensitive localStorage data
**Files:** src/hooks/useBookmarks.js, src/hooks/useReadingHistory.js
**Why:** User reading habits are privacy-sensitive
**Fix:** Optional — use subtle crypto (Web Crypto API) for bookmarks/history, or at minimum obfuscate

### S4-3: Add cache invalidation on app version change
**File:** src/utils/cache.js
**Why:** Stale cache from old version could cause errors
**Fix:** Store app version in cache key, invalidate on version mismatch

---

## Phase S5 — Advanced Security

### S5-1: Implement rate limiting for API calls
**File:** New src/utils/rateLimit.js
**Why:** Prevent accidental DDoS of free APIs (Piped, Invidious, CoinGecko)
**Fix:** Token bucket or sliding window — max N requests per domain per minute

### S5-2: Add error boundary for security-related failures
**File:** src/App.jsx
**Why:** Security failures (CSP violation, fetch blocked) shouldn't crash the app
**Fix:** Wrap external-content components in error boundaries with fallback UI

### S5-3: Audit and document trust boundaries
**File:** New SECURITY.md
**Why:** Document which data sources are trusted vs untrusted, what validation each gets
**Fix:** Create SECURITY.md listing all external APIs, their trust tier, and validation applied

---

## Execution Order

```
S1 (Quick Wins) → S2 (Input Validation) → S3 (External Resources) → S4 (Data Protection) → S5 (Advanced)
```

Each phase = 1 sub-agent run. Must pass lint + build after each phase.

## Estimated Effort
- S1: ~30 min (4 tasks, mostly find-replace)
- S2: ~1 hour (4 tasks, validation logic)
- S3: ~45 min (3 tasks, CSP + SRI)
- S4: ~30 min (3 tasks, cache improvements)
- S5: ~45 min (3 tasks, rate limiting + docs)
- **Total: ~3 hours**
