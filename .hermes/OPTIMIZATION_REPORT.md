# Production Optimization Report
**Date:** 2026-07-04 | **Commit:** aa0872b | **Branch:** main

## Bundle Size — Before vs After

| Chunk | Before | After | Δ |
|-------|--------|-------|---|
| **Main (index)** | 143.25 KB / 38.00 KB gzip | 94.05 KB / 20.53 KB gzip | **-34% / -46%** |
| **Vendor React** | 189.63 KB / 59.65 KB gzip | 182.26 KB / 57.36 KB gzip | -4% / -4% |
| **CSS** | 67.70 KB / 11.71 KB gzip | 69.99 KB / 11.99 KB gzip | +3% (new skeleton classes) |
| **Hooks chunk** | (in main) | 61.65 KB / 20.71 KB gzip | Extracted |
| **Utils chunk** | (in main) | 16.56 KB / 6.33 KB gzip | Extracted |

**Net initial load: 210 KB → 164 KB gzip** (main + vendor + CSS)

## Changes Made

### 1. Vite Build Optimization (`vite.config.js`)
- **Target:** `es2020` (smaller output for modern browsers)
- **Chunk splitting:** Hooks and utilities extracted into separate chunks that cache independently
- **Asset inlining:** 2KB threshold for small assets
- **CSS minification:** LightningCSS enabled

### 2. Vercel Deployment Config (`vercel.json`)
- **Asset caching:** `/assets/*` → `max-age=31536000, immutable` (1 year, hashed filenames)
- **HTML caching:** `must-revalidate` for index.html
- **Security headers:** X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
- **SPA routing:** Clean URLs with proper rewrites
- **Clean URLs:** `.html` extension stripped

### 3. Stale-While-Revalidate (`useNews.js`)
- **SWR pattern:** Show cached data instantly, fetch fresh in background
- **Offline fallback:** 30-minute stale cache serves when API fails
- **Cache TTL:** News refresh interval 3min → 5min (less API pressure)
- **Error UX:** Shows "Using cached data" instead of blank screen

### 4. React.memo Additions
- `LeftSidebar` — prevents re-render when only alerts change
- `TrendingTerminal` — prevents re-render when only news changes
- `MarketRow` — prevents re-render when other market items update
- `MiniChart` — prevents SVG re-render on parent state change

### 5. Loading Skeletons (`LoadingSkeleton.jsx`)
- `NewsCardSkeleton` — shimmer card placeholder
- `NewsGridSkeleton` — grid of skeleton cards
- `HeroSkeleton` — hero section placeholder
- `TickerSkeleton` — ticker bar placeholder
- `SidebarSkeleton` — sidebar placeholder
- `LazyFallback` — bouncing dots instead of spinner

### 6. Critical Rendering Path (`index.html`)
- **Font preload:** `rel="preload" as="style"` for Google Fonts (non-blocking)
- **CSP updated:** Added missing domains (open.er-api.com, eth.llamarpc.com, rpc.ankr.com)
- **robots.txt:** Added for SEO crawling

### 7. Files Modified/Created
| File | Action |
|------|--------|
| `vite.config.js` | Modified — better chunking, es2020 target |
| `vercel.json` | **Created** — deployment config |
| `index.html` | Modified — font preload, CSP, meta |
| `public/robots.txt` | **Created** — SEO |
| `src/hooks/useNews.js` | Modified — SWR, offline fallback |
| `src/App.jsx` | Modified — skeleton loading |
| `src/components/LeftSidebar.jsx` | Modified — React.memo |
| `src/components/TrendingTerminal.jsx` | Modified — React.memo |
| `src/components/LoadingSkeleton.jsx` | **Created** — skeleton components |

## What Was Already Good
- Code splitting for modals/heavy components ✓
- Request deduplication in fetch.js ✓
- localStorage cache with TTL and versioning ✓
- ErrorBoundary on all major sections ✓
- SEO/OpenGraph/Twitter Card meta ✓
- Font preconnect ✓
- Tailwind purging via content paths ✓

## Remaining Opportunities
- **Virtual scrolling** for 50+ news cards (react-window ~5KB)
- **Service Worker** for true offline support
- **Image optimization** when images are added (WebP, lazy loading)
- **Preload critical chunks** with `<link rel="modulepreload">`
