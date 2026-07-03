# Archived Reviews

## p4-typography-hierarchy — Minor Issues (archived 2026-07-04)
1. **MainNews category badge not updated**: NewsCard uses `typo-label` on category badge, but MainNews still uses `font-semibold`. Same semantic element, inconsistent styling.
2. **SentimentBar label mismatch**: Top-right sentiment label uses `typo-data-sm` (JetBrains Mono), but legend labels use `typo-caption` (Inter).
3. **`typo-data-sm` missing line-height**: `typo-data` has `line-height: 1`, `typo-data-sm` omits it.
4. **Redundant `leading-tight` on MainNews h2**: `typo-headline` already sets `line-height: 1.2`. The `leading-tight` class is overridden but adds confusion.

All 4 are cosmetic inconsistencies, not bugs. Typography hierarchy itself is solid — follows Bloomberg-grade data density with modern polish.
