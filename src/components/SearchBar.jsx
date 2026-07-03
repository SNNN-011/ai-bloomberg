import { memo, useState } from 'react';

const SOURCES = [
  'Google News', 'Hacker News', 'Reddit', 'arXiv',
  'TechCrunch', 'MIT Tech Review', 'The Verge', 'Ars Technica',
  'CoinDesk', 'The Block', 'Decrypt', 'Blockworks',
];
const TIME_RANGES = [
  { label: 'All', value: 'all' },
  { label: '24h', value: '24h' },
  { label: '7d', value: '7d' },
  { label: '30d', value: '30d' },
];
const SORT_OPTIONS = [
  { label: 'Newest', value: 'newest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Relevance', value: 'relevance' },
];
const FILTER_CATEGORIES = ['Models', 'Companies', 'Research', 'Tools', 'Policy', 'Web3', 'AI Agents', 'General'];

export const SearchBar = memo(function SearchBar({ searchQuery, setSearchQuery, onSearch, loading, filters, onFiltersChange }) {
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount = [
    filters?.sources?.length > 0 && filters.sources.length < SOURCES.length,
    filters?.timeRange !== 'all',
    filters?.sort !== 'newest',
    filters?.categoryFilter && filters.categoryFilter !== 'all',
  ].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0;

  const toggleSource = (src) => {
    const current = filters?.sources && filters.sources.length > 0 ? filters.sources : [];
    const next = current.includes(src) ? current.filter(s => s !== src) : [...current, src];
    onFiltersChange({ ...filters, sources: next.length === 0 ? null : next });
  };

  const clearFilters = () => {
    onFiltersChange({ sources: null, timeRange: 'all', sort: 'newest', categoryFilter: 'all' });
  };

  const allSourcesSelected = !filters?.sources || filters.sources.length === 0 || filters.sources.length === SOURCES.length;

  return (
    <div className="glass glass-highlight bg-white/60 dark:bg-slate-900/40 border-b border-slate-200/40 dark:border-slate-800/30">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex-1 relative gradient-focus rounded-lg">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
              placeholder="Search AI news, models, companies..."
              className="w-full bg-white dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 pl-9 sm:pl-10 text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`relative p-2 rounded-lg border transition-colors ${
              showFilters || hasActiveFilters
                ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-600 dark:text-cyan-400'
                : 'bg-white dark:bg-slate-800/50 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400'
            }`}
            aria-label="Toggle filters"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-cyan-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
          <button
            onClick={onSearch}
            disabled={loading}
            className="px-4 sm:px-5 py-2 sm:py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                <span className="hidden sm:inline">Searching</span>
              </>
            ) : 'Search'}
          </button>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="mt-3 pt-3 border-t border-slate-200/40 dark:border-slate-700/30 space-y-2.5 animate-fadeIn">
            {/* Category filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="typo-label text-[10px] text-slate-500 dark:text-slate-400 w-14 shrink-0">Category</span>
              <button
                onClick={() => onFiltersChange({ ...filters, categoryFilter: 'all' })}
                className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                  (!filters?.categoryFilter || filters.categoryFilter === 'all')
                    ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                }`}
              >
                All
              </button>
              {FILTER_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => onFiltersChange({ ...filters, categoryFilter: cat })}
                  className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                    filters?.categoryFilter === cat
                      ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Sources */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="typo-label text-[10px] text-slate-500 dark:text-slate-400 w-14 shrink-0">Source</span>
              <button
                onClick={() => onFiltersChange({ ...filters, sources: null })}
                className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                  allSourcesSelected
                    ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                }`}
              >
                All
              </button>
              {SOURCES.map(src => {
                const active = filters?.sources && filters.sources.includes(src);
                return (
                  <button
                    key={src}
                    onClick={() => toggleSource(src)}
                    className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                      active
                        ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>

            {/* Time range */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="typo-label text-[10px] text-slate-500 dark:text-slate-400 w-14 shrink-0">Time</span>
              {TIME_RANGES.map(tr => (
                <button
                  key={tr.value}
                  onClick={() => onFiltersChange({ ...filters, timeRange: tr.value })}
                  className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                    (filters?.timeRange || 'all') === tr.value
                      ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {tr.label}
                </button>
              ))}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="typo-label text-[10px] text-slate-500 dark:text-slate-400 w-14 shrink-0">Sort</span>
              {SORT_OPTIONS.map(so => (
                <button
                  key={so.value}
                  onClick={() => onFiltersChange({ ...filters, sort: so.value })}
                  className={`px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                    (filters?.sort || 'newest') === so.value
                      ? 'bg-cyan-50 dark:bg-cyan-900/20 border-cyan-300 dark:border-cyan-700 text-cyan-700 dark:text-cyan-300'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {so.label}
                </button>
              ))}
            </div>

            {/* Clear all */}
            {hasActiveFilters && (
              <div className="pt-1">
                <button
                  onClick={clearFilters}
                  className="text-[11px] text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 transition-colors"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
