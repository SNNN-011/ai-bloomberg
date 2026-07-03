# Last Change — 2026-07-03T18:05:00Z

## Task: p1-fix-nitter
## What Changed
Replaced dead Nitter.net X/Twitter source (Source 4 in search.js) with Tier 2 tech RSS feeds: MIT Tech Review, TechCrunch, The Verge, Ars Technica. Added AI-relevance keyword filtering to only surface AI/ML articles from general tech feeds. Updated FreeAPIKey.jsx to fetch from Hacker News Algolia + tech RSS feeds instead of Nitter.

## Files Modified
- src/utils/search.js: Replaced `fetchXPosts()` (Nitter-based) with `fetchTechRSS()` (4 Tier 2 RSS feeds, AI-relevance filter, 2 random feeds per refresh)
- src/components/FreeAPIKey.jsx: Replaced Nitter account scanning with HN Algolia search + RSS feed filtering for API key content. Updated UI text references from "X.com" to "HN + RSS"

## Status: coded (awaiting review)
