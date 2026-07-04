# Auditor Run #1 — Data Integrity (2026-07-04)

## Bugs Fixed
1. **Web3 RSS Atom parsing broken** — `parseWeb3Rss` only parsed RSS `<item>` tags, missing Atom `<entry>` format. Feeds like Blockworks or Decrypt using Atom returned zero results. Fixed to handle both formats + Atom link/description/date fields.

2. **CORS proxy SPOF** — All 4 RSS sources (Google News, Tech RSS, Web3 RSS) depended solely on `api.allorigins.win`. If that service goes down, 4/6 news sources fail silently. Added `fetchViaCorsProxy` with fallback chain: allorigins → corsproxy.io.

3. **Redundant text in isAIRelevant** — `fetchTechRSS` passed `${title} ${summary}` as the summary param, making title appear twice in regex check. Fixed to pass title and summary separately.

## Commit
`e1d68d4` — fix: data-integrity — Web3 RSS Atom parsing + CORS proxy fallback chain

## Next Area
Area 2: Component Quality
