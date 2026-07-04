# SECURITY.md — AI Bloomberg

## Overview

AI Bloomberg is a client-side React dashboard that aggregates news and data from external APIs. This document describes the security model, trust boundaries, data flow, and measures implemented.

---

## External API Sources & Trust Tiers

### Tier 1 🟢 Direct API (Highest Trust)
| Source | Domain | Data Type |
|--------|--------|-----------|
| Hacker News | `hn.algolia.com` | News search |
| ArXiv | `export.arxiv.org` | Research papers |
| GitHub | `api.github.com` | Trending repos |
| HuggingFace | `datasets-server.huggingface.co` | Model leaderboards |
| CoinGecko | `api.coingecko.com` | Market data, trending tokens |
| CoinCap | `api.coincap.io` | Market data fallback |
| DefiLlama | `api.llama.fi` | DeFi TVL, protocols |
| Polygon Gas | `gasstation.polygon.technology` | Gas fee estimates |

### Tier 2 🔵 Verified RSS (Medium Trust)
| Source | Domain | Access Method |
|--------|--------|---------------|
| MIT Tech Review | `www.technologyreview.com` | RSS via CORS proxy |
| TechCrunch | `techcrunch.com` | RSS via CORS proxy |
| The Verge | `www.theverge.com` | RSS via CORS proxy |
| Ars Technica | `feeds.arstechnica.com` | RSS via CORS proxy |
| CoinDesk | `www.coindesk.com` | RSS via CORS proxy |
| The Block | `www.theblock.co` | RSS via CORS proxy |
| Decrypt | `decrypt.co` | RSS via CORS proxy |
| Blockworks | `blockworks.co` | RSS via CORS proxy |

### Tier 3 🟡 Third-Party Proxy (Lower Trust)
| Source | Domain | Notes |
|--------|--------|-------|
| Google News | `news.google.com` | RSS via CORS proxy |
| Reddit | `www.reddit.com` | JSON API |
| allorigins.win | `api.allorigins.win` | CORS proxy |
| corsproxy.io | `corsproxy.io` | CORS proxy |
| r.jina.ai | `r.jina.ai` | Text extraction proxy |

### Tier 4 🟡 YouTube Proxies
| Source | Domains | Notes |
|--------|---------|-------|
| Piped API | `pipedapi.kavin.rocks`, `pipedapi.adminforge.de`, `api.piped.private.coffee` | YouTube metadata |
| Invidious | `inv.zoomerville.com`, `invidious.materialio.us`, `vid.puffyan.us`, `invidious.fdn.fr` | YouTube metadata fallback |
| YouTube | `www.youtube.com`, `i.ytimg.com` | iframe embed + thumbnails |

---

## Data Flow

```
User Input (search, bookmarks, preferences)
    │
    ▼
[Sanitize] — Input validation, XSS prevention
    │         • HTML entities escaped in search queries
    │         • localStorage data base64-encoded + versioned
    │
    ▼
[Fetch] — Network layer (safeFetch → rateLimitedFetch)
    │       • HTTPS-only enforcement
    │       • Hostname allowlist (ALLOWED_HOSTS)
    │       • No credentials sent to external APIs
    │       • Redirects blocked (redirect: 'error')
    │       • AbortSignal timeout (15s default)
    │       • Exponential backoff retry (2 retries)
    │       • CORS proxy fallback chain (2 proxies)
    │       • In-flight request deduplication
    │       • Per-domain token bucket rate limiting
    │
    ▼
[Validate] — Response validation
    │          • HTTP status checks (4xx = no retry, 429 = backoff)
    │          • JSON parse validation
    │          • RSS XML parsing with DOMParser
    │          • Text sanitization for Jina proxy responses
    │
    ▼
[Render] — React rendering with safety measures
           • Error boundaries on all external-content widgets
           • Content Security Policy (CSP) headers
           • Subresource Integrity (SRI) for CDN scripts
           • Sandboxed YouTube iframes (allow-scripts, allow-same-origin)
           • React JSX auto-escapes output (XSS prevention)
           • No dangerouslySetInnerHTML in production
```

---

## Security Measures Implemented

### S1 — Content Security Policy (CSP)
- Strict CSP headers in `index.html`
- `script-src` restricted to self + known CDN origins
- `connect-src` limited to approved API domains
- `frame-src` limited to YouTube embeds
- `style-src 'unsafe-inline'` only (required for Tailwind)

### S2 — Input Sanitization
- Search queries sanitized before API calls
- RSS/HTML content parsed via DOMParser (not innerHTML)
- Jina proxy responses sanitized (strip embedded scripts)
- localStorage data encoded to prevent injection

### S3 — Safe Fetch Layer (`safeFetch.js`)
- URL validation: HTTPS-only, hostname allowlist
- `credentials: 'omit'` — never send cookies/auth to external APIs
- `redirect: 'error'` — blocks SSRF via redirect chains
- 45+ domains explicitly allowlisted

### S4 — Storage Security
- Bookmarks and reading history base64-encoded in localStorage
- Version-prefixed storage keys with migration support
- Cache entries include app version for invalidation

### S5 — Advanced Protections
- **Rate limiting**: Token bucket algorithm per domain (CoinGecko: 10/min, GitHub: 10/min, ArXiv: 3/min)
- **Error boundaries**: All external-content widgets wrapped (Ticker, Sentiment, ModelComparison, Benchmarks, FreeAPIKey, HFModels, AgentTracker, Sidebar, Trending, NewsDetailModal, RepoSummaryModal, YouTubePlayer)
- **Request deduplication**: Prevents duplicate network calls from React strict mode
- **Timeout enforcement**: 15s default, 20s for text extraction
- **429 handling**: Exponential backoff with jitter

---

## Known Limitations

1. **Client-side only**: No server-side validation. All security runs in the browser.
2. **CORS proxies**: Third-party proxies (allorigins, corsproxy) can see RSS traffic content.
3. **No authentication**: Public dashboard, no user accounts. Bookmarks are local-only.
4. **Rate limits are client-side**: Can be bypassed by modifying the JS bundle.
5. **YouTube iframes**: Sandboxed but still load third-party code. Could be used for tracking.
6. **Base64 encoding ≠ encryption**: localStorage data is obfuscated, not encrypted.
7. **RSS content trust**: Tier 2-3 sources are parsed as text; malicious RSS feeds could contain misleading content.
8. **No Subresource Integrity on dynamically loaded scripts**: All scripts are bundled, so SRI is not applicable.

---

## Contributing — Security Guidelines

### Adding a New API Source

1. Add hostname to `ALLOWED_HOSTS` in `src/utils/safeFetch.js`
2. Add rate limit config to `DOMAIN_LIMITS` in `src/utils/rateLimit.js`
3. Use `rateLimitedFetch()` or `safeFetch()` — never raw `fetch()` for external APIs
4. Wrap the consuming component in `<ErrorBoundary name="...">`
5. Validate response data before rendering
6. Document the source in this file under the appropriate trust tier

### Fetch Rules

- **NEVER** use raw `fetch()` for external APIs — use `safeFetch()` or `rateLimitedFetch()`
- **NEVER** use `credentials: 'include'` or `credentials: 'same-origin'` for external requests
- **NEVER** use `dangerouslySetInnerHTML` with unsanitized external content
- **ALWAYS** wrap external-content components in `<ErrorBoundary>`
- **ALWAYS** set `AbortSignal.timeout()` on fetch calls
- **ALWAYS** handle HTTP errors (especially 429 rate limits)

### Security Review Checklist

- [ ] New domain added to ALLOWED_HOSTS?
- [ ] Rate limit configured?
- [ ] Error boundary wrapping the component?
- [ ] Response data validated before rendering?
- [ ] No credentials leaked to external API?
- [ ] No innerHTML with unsanitized content?
- [ ] SECURITY.md updated?
