# AI Bloomberg — Comprehensive Improvement Plan

> Autonomous improvement cycle. Managed by Hermes Agent cron system.
> State file: `.hermes/PROGRESS.json`
> Last change: `.hermes/LAST_CHANGE.md`
> Last review: `.hermes/LAST_REVIEW.md`

## Vision

Build the **best AI news dashboard on the internet** — Bloomberg Terminal quality for AI/ML news. Real-time data from trusted sources, beautiful dark UI, fast performance, works on mobile.

---

## Phase 1: Fix Data Sources (Critical)

Data is the core product. Every source must work reliably.

| # | Task | Why |
|---|------|-----|
| 1.1 | Replace Nitter (dead) with tech blog RSS: MIT Tech Review, TechCrunch AI, The Verge AI, Ars Technica, VentureBeat AI, Wired AI | Nitter.net is offline since 2024. These sources are active and trusted. |
| 1.2 | ArXiv direct API — bypass rss2json proxy | ArXiv has its own Atom API. Proxy adds latency + rate limits. |
| 1.3 | Reddit JSON API — replace rss2json | Reddit has `/r/{sub}/hot.json` endpoint. More reliable than RSS proxy. |
| 1.4 | Arena.ai — replace allorigins.win with r.jina.ai | r.jina.ai is more reliable (already used for GitHub trending). |
| 1.5 | BenchmarkTracker — live data from HuggingFace/PapersWithCode | Currently hardcoded. Users expect real-time benchmarks. |
| 1.6 | CoinGecko — retry + fallback to CoinCap | Rate limits hit often. Need graceful degradation. |
| 1.7 | Google News — add newsdata.io as primary, rss2json as fallback | rss2json has 10k req/day limit. newsdata.io free tier has200/day but is more reliable. |

### Source Trust Tiers

```
Tier 1 🟢 Direct API:    Hacker News, ArXiv, GitHub, HuggingFace, CoinGecko
Tier 2 🔵 Verified RSS:  MIT Tech Review, TechCrunch, The Verge, Ars Technica
Tier 3 🟡 Third-party:   Google News (via proxy), Reddit (via proxy)
Tier 4 🔴 Dead/Removed:  Nitter (removed), rss2json (fallback only)
```

---

## Phase 2: Architecture Cleanup

Code quality enables speed. Fix the foundation.

| # | Task | Why |
|---|------|-----|
| 2.1 | Extract 8 inline components from App.jsx → separate files | App.jsx is 555 lines. Unmaintainable. |
| 2.2 | Extract duplicated utils → shared `src/lib/` modules | formatPrice, formatChange, stripHtml, hashId, timeSince copied 2-3x. |
| 2.3 | Add ErrorBoundary per major section | One crash = entire app blank. Bad UX. |
| 2.4 | React.lazy for heavy tab components | ModelComparison, BenchmarkTracker, HFTrendingModels load even when not visible. |

---

## Phase 3: Performance

Speed is a feature.

| # | Task | Why |
|---|------|-----|
| 3.1 | Debounce search input (300ms) + auto-search | Currently requires Enter/click. Frustrating. |
| 3.2 | Consolidate 5 setInterval → 1 master timer | Battery drain on mobile. Unnecessary complexity. |
| 3.3 | Infinite scroll with IntersectionObserver | 50+ news cards all rendered at once = slow. |

---

## Phase 4: UI/UX Polish

Make it feel premium.

| # | Task | Why |
|---|------|-----|
| 4.1 | Skeleton/shimmer loading placeholders | Spinners feel cheap. Skeletons feel fast. |
| 4.2 | Mobile bottom navigation + drawer | Sidebars hidden on mobile with NO alternative. Broken mobile UX. |
| 4.3 | Staggered card entrance animations | Cards appear all at once. Stagger feels dynamic. |
| 4.4 | Source credibility badges | Users should know how trustworthy each article is. |

---

## Phase 5: New Features

Differentiate from competitors.

| # | Task | Why |
|---|------|-----|
| 5.1 | Browser notifications for breaking news | High-sentiment news from Tier 1 sources → notify user. |
| 5.2 | Enhanced reader mode | Read articles in-app with clean typography. |
| 5.3 | Analytics dashboard with SVG charts | Sentiment trends, company mentions, source distribution. |
| 5.4 | PWA support | Installable, offline-capable. |

---

## Metrics

Track in PROGRESS.json:
- Tasks completed / total
- Tasks failed (need retry)
- Review pass rate
- Estimated completion time

## Rules

1. **One task per cron run** — focused, fits in 3 minutes
2. **Don't break existing functionality** — verify build after each change
3. **Be creative** — this is our project, make it excellent
4. **Review everything** — no unchecked code ships
5. **Update state file** — PROGRESS.json is the source of truth
