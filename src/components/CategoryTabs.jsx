import { memo } from 'react';
import { ALL_CATEGORIES } from '../lib/constants';

// Inline SVG icons for categories (16x16, currentColor)
const CATEGORY_ICONS = {
  All: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="6" height="6" rx="1" />
      <rect x="9" y="1" width="6" height="6" rx="1" />
      <rect x="1" y="9" width="6" height="6" rx="1" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
    </svg>
  ),
  Models: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="5" r="3" />
      <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
    </svg>
  ),
  Companies: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="12" height="10" rx="1" />
      <path d="M5 4V2h6v2" />
      <line x1="5" y1="8" x2="7" y2="8" />
      <line x1="9" y1="8" x2="11" y2="8" />
      <line x1="5" y1="11" x2="7" y2="11" />
      <line x1="9" y1="11" x2="11" y2="11" />
    </svg>
  ),
  Research: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="7" cy="7" r="4" />
      <line x1="10" y1="10" x2="14" y2="14" />
    </svg>
  ),
  Tools: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10.5 1.5l4 4-8 8-4-4z" />
      <path d="M8.5 3.5l4 4" />
    </svg>
  ),
  Policy: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 1L2 4v4c0 4 2.5 6.5 6 8 3.5-1.5 6-4 6-8V4L8 1z" />
    </svg>
  ),
  Web3: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 1L3 4v4c0 3.5 2 5.5 5 7 3-1.5 5-3.5 5-7V4L8 1z" />
      <path d="M5.5 7L8 9l2.5-2" />
      <line x1="8" y1="5" x2="8" y2="9" />
    </svg>
  ),
  'AI Agents': (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="5" width="10" height="8" rx="2" />
      <circle cx="6" cy="9" r="1" fill="currentColor" />
      <circle cx="10" cy="9" r="1" fill="currentColor" />
      <path d="M5 3V1M11 3V1" />
      <line x1="1" y1="5" x2="3" y2="5" />
      <line x1="13" y1="5" x2="15" y2="5" />
    </svg>
  ),
  DeFi: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="6" />
      <path d="M6.5 5.5C6.5 4.7 7.2 4 8 4s1.5.7 1.5 1.5c0 1.5-3 .5-3 2.5s1.5 2 3 2 1.5-.7 1.5-1.5" />
      <line x1="8" y1="3" x2="8" y2="4.5" />
      <line x1="8" y1="11.5" x2="8" y2="13" />
    </svg>
  ),
  'Agent Tracker': (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="5" width="10" height="8" rx="2" />
      <circle cx="6" cy="9" r="1" fill="currentColor" />
      <circle cx="10" cy="9" r="1" fill="currentColor" />
      <path d="M5 3V1M11 3V1" />
      <line x1="1" y1="5" x2="3" y2="5" />
      <line x1="13" y1="5" x2="15" y2="5" />
    </svg>
  ),
};

export const CategoryTabs = memo(function CategoryTabs({ activeCategory, setActiveCategory, bookmarkCount, unreadByCategory }) {
  return (
    <div className="glass glass-highlight bg-white/70 dark:bg-slate-950/60 border-b border-slate-200/40 dark:border-slate-800/30 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-4">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-2">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-1.5 text-xs sm:text-[11px] font-medium rounded-md whitespace-nowrap transition-colors min-h-[36px] sm:min-h-0 ${
                activeCategory === cat
                  ? 'tab-active-gradient text-white shadow-sm shadow-cyan-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {CATEGORY_ICONS[cat] || null}
              {cat}
              {cat === 'Bookmarks' && bookmarkCount > 0 && (
                <span className="typo-data ml-1.5 px-1.5 py-0.5 bg-cyan-500/30 rounded text-[10px]">{bookmarkCount}</span>
              )}
              {cat !== 'Bookmarks' && cat !== 'Compare' && cat !== 'Benchmarks' && cat !== 'Free API Key' && cat !== 'Agent Tracker' && unreadByCategory[cat] > 0 && (
                <span className="typo-data ml-1.5 px-1.5 py-0.5 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded text-[10px]">{unreadByCategory[cat]}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
});
