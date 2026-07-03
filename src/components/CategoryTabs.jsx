const CATEGORIES = ['All', 'Models', 'Companies', 'Research', 'Tools', 'Policy', 'Bookmarks', 'Compare', 'Benchmarks', 'Free API Key', 'HF Models'];

export function CategoryTabs({ activeCategory, setActiveCategory, bookmarkCount }) {
  return (
    <div className="glass glass-highlight bg-white/70 dark:bg-slate-950/60 border-b border-slate-200/40 dark:border-slate-800/30 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-4">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 sm:px-4 py-2 sm:py-1.5 text-xs sm:text-[11px] font-medium rounded-md whitespace-nowrap transition-colors min-h-[36px] sm:min-h-0 ${
                activeCategory === cat
                  ? 'tab-active-gradient text-white shadow-sm shadow-cyan-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
              {cat === 'Bookmarks' && bookmarkCount > 0 && (
                <span className="typo-data ml-1.5 px-1.5 py-0.5 bg-cyan-500/30 rounded text-[10px]">{bookmarkCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
