 items from the regular news grid.

## Files Reviewed
- `src/components/HeroSection.jsx` (284 lines, new file)
- `src/App.jsx` (338 lines, modified — added import, heroIds memo, conditional rendering)

## Findings
- **Syntax**: Valid JSX/JS, no errors
- **Imports**: All verified — `useMemo` from react, `BookmarkButton` exists (14 lines), `CATEGORY_COLORS` exported from MainNews.jsx
- **Logic**: Correct relevance sorting (points + comments×2), proper memo deps, heroIds Set-based dedup
- **Edge Cases**: All guarded — `!news || length===0` → null, `SentimentDot` null check, `estimateReadTime` null check, `SOURCE_FAVICON` miss → no img, `onError` hides broken favicon
- **Style**: Consistent with project — dark mode, Tailwind, rounded-xl cards, cyan-500 accents, glass effects
- **Performance**: useMemo on heroItems and heroIds, no unnecessary re-renders
- **Mobile**: Dedicated `HeroCardMobile` component, `md:hidden`/`hidden md:grid` responsive split
- **Breaking**: None — pure addition, MainNews rendering guarded by `!showHero`
- **Duplicate sort logic**: Same relevance sort appears 3× (HeroSection:69, App.jsx:136, App.jsx:116). Not a bug but could be extracted to shared util. Minor.
- **CATEGORY_COLORS**: Missing Web3/AI Agents entries — handled gracefully by `|| CATEGORY_COLORS.General` fallback

## Build Verification
- Build: PASS (293.64kB, +10kB from hero section)
- Lint: PASS (12 warnings, 0 errors — all pre-existing)

## Notes
- Good UX decision: hero only shows when `displayedNews.length >= 4`, ensuring grid isn't empty
- Read time estimate is based on summary word count (RSS summaries), not full article — acceptable for this context
- Source favicon error handling is solid (inline onError hides broken images)
- Progress: 27/29 tasks done (93%)
