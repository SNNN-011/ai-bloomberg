# Security Phase S3 Report — External Resource Controls

**Date:** 2026-07-04  
**Commit:** 92a9c91  
**Status:** All 3 tasks complete. Lint: 0 errors. Build: pass (138.03 kB main + 189.63 kB vendor).

## S3-1: SRI for YouTube IFrame API ✅

**File:** `src/hooks/useYouTubePlayer.js`

- Added `crossorigin="anonymous"` + `integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC"` to YouTube script injection
- **Fallback mechanism:** If SRI verification fails (YouTube rotated script), `onerror` handler retries without integrity check and logs a console warning
- Promise rejects only if both SRI and non-SRI attempts fail

## S3-2: safeFetch() Utility ✅

**New file:** `src/utils/safeFetch.js`

**Security rules:**
1. URL must be HTTPS (localhost HTTP allowed for dev)
2. Hostname must be in `ALLOWED_HOSTS` set
3. `credentials: 'omit'` — never send cookies/auth to external APIs
4. `redirect: 'error'` — blocks redirects to unexpected domains

**Allowlist domains (30+):**

| Category | Domains |
|----------|---------|
| News/RSS | hn.algolia.com, news.google.com, www.reddit.com, www.technologyreview.com, techcrunch.com, www.theverge.com, feeds.arstechnica.com, www.coindesk.com, www.theblock.co, decrypt.co, blockworks.co |
| ArXiv | export.arxiv.org, arxiv.org |
| Crypto | api.coingecko.com, api.coincap.io, api.llama.fi, gasstation.polygon.technology |
| GitHub | api.github.com |
| HuggingFace | datasets-server.huggingface.co |
| AI Arena | arena.ai |
| CORS Proxies | api.allorigins.win, corsproxy.io |
| Readable Proxy | r.jina.ai |
| YouTube Proxies | api.piped.private.coffee, pipedapi.kavin.rocks, pipedapi.adminforge.de |
| Invidious | inv.zoomerville.com, invidious.materialio.us, vid.puffyan.us, invidious.fdn.fr |
| YouTube | www.youtube.com, i.ytimg.com |
| Ethereum RPC | ethereum-rpc.publicnode.com |

**Exports:** `safeFetch(url, opts)`, `validateUrl(url)`, `ALLOWED_HOSTS` (Set)

## S3-3: CSP for External Resources ✅

**File:** `index.html`

**Updated CSP directives:**

| Directive | Value |
|-----------|-------|
| `default-src` | 'self' |
| `script-src` | 'self' 'unsafe-inline' youtube.com s.ytimg.com |
| `style-src` | 'self' 'unsafe-inline' fonts.googleapis.com |
| `font-src` | 'self' fonts.gstatic.com |
| `img-src` | 'self' https: data: (broad — many favicon/thumbnail domains) |
| `connect-src` | 'self' + 25 specific API domains (was: https: wildcard) |
| `frame-src` | youtube.com youtube-nocookie.com (was: not specified) |
| `frame-ancestors` | 'none' |

**Key change:** `connect-src` narrowed from `https:` wildcard to explicit domain list. This prevents the app from fetching from arbitrary domains even if JavaScript is compromised.

## Files Changed

| File | Changes |
|------|---------|
| `src/hooks/useYouTubePlayer.js` | SRI hash + crossorigin + fallback on error |
| `src/utils/safeFetch.js` | **NEW** — safeFetch, validateUrl, ALLOWED_HOSTS |
| `index.html` | CSP: specific connect-src domains, frame-src, script-src youtube |
