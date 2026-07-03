import { useState, useEffect, useCallback, useMemo } from 'react';
import { searchAINews } from './utils/search';
import { useBookmarks } from './hooks/useBookmarks';
import { useTheme } from './hooks/useTheme';
import { useAlerts } from './hooks/useAlerts';
import { computeStats, overallSentiment } from './utils/extractData';
import { NewsDetailModal } from './components/NewsDetailModal';
import { TrendingTerminal } from './components/TrendingTerminal';
import { ModelComparison } from './components/ModelComparison';
import { FreeAPIKey } from './components/FreeAPIKey';
import { HFTrendingModels } from './components/HFTrendingModels';
import { BenchmarkTracker } from './components/BenchmarkTracker';
import { SentimentBar } from './components/SentimentBar';
import { LeftSidebar } from './components/LeftSidebar';

const CATEGORIES = ['All', 'Models', 'Companies', 'Research', 'Tools', 'Policy', 'Bookmarks', 'Compare', 'Benchmarks', 'Free API Key', 'HF Models'];

const CATEGORY_COLORS = {
  Models: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  Companies: 'bg-purple-500/20 text-purple-700 border-purple-500/30 dark:text-purple-400',
  Research: 'bg-emerald-500/20 text-emerald-700 border-emerald-500/30 dark:text-emerald-400',
  Tools: 'bg-amber-500/20 text-amber-700 border-amber-500/30 dark:text-amber-400',
  Policy: 'bg-red-500/20 text-red-700 border-red-500/30 dark:text-red-400',
  General: 'bg-slate-500/20 text-slate-600 border-slate-500/30 dark:text-slate-400',
  All: 'bg-slate-500/20 text-slate-600 border-slate-500/30 dark:text-slate-400',
  Bookmarks: 'bg-cyan-500/20 text-cyan-700 border-cyan-500/30 dark:text-cyan-400',
  'Free API Key': 'bg-emerald-500/20 text-emerald-700 border-emerald-500/30 dark:text-emerald-400',
  'HF Models': 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30 dark:text-yellow-400',
};

// ── Header ────────────────────────────────────────────────────────────────────
function Header({ theme, toggleTheme }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateString = time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <header className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="border-b border-slate-200/70 dark:border-slate-800/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 sm:gap-4 text-slate-500 dark:text-slate-400">
            <span className="hidden sm:inline">{dateString}</span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">|</span>
            <span>{timeString} EST</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={toggleTheme}
              className="text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors hidden sm:inline">Subscribe</a>
            <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors hidden sm:inline">Sign In</a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm sm:text-lg">AI</span>
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">AI BLOOMBERG</h1>
              <p className="text-[9px] sm:text-[10px] text-slate-500 tracking-widest uppercase">Artificial Intelligence Intelligence</p>
            </div>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-xs text-slate-500">Powered by Real-time Web Search</p>
          </div>
        </div>
      </div>
    </header>
  );
}

// ── Dynamic Ticker ────────────────────────────────────────────────────────────
function Ticker({ items }) {
  if (!items || items.length === 0) return null;
  const doubled = [...items, ...items, ...items];
  return (
    <div className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 overflow-hidden whitespace-nowrap">
      <div className="inline-flex animate-ticker">
        {doubled.map((item, i) => (
          <div
            key={i}
            className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 border-r border-slate-200 dark:border-slate-800"
          >
            <span className="text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300">{item.symbol}</span>
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">{item.name}</span>
            <span className={`text-[11px] sm:text-xs font-medium ${item.positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {item.change}
            </span>
            <span className="text-slate-300 dark:text-slate-700 mx-2">•</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Search Bar ────────────────────────────────────────────────────────────────
function SearchBar({ searchQuery, setSearchQuery, onSearch, loading }) {
  return (
    <div className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex-1 relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSearch()}
              placeholder="Search AI news, models, companies..."
              className="w-full bg-white dark:bg-slate-800/50 border border-slate-300 dark:border-slate-700 rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 pl-9 sm:pl-10 text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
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
      </div>
    </div>
  );
}

// ── Category Tabs ─────────────────────────────────────────────────────────────
function CategoryTabs({ activeCategory, setActiveCategory, bookmarkCount }) {
  return (
    <div className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-3 sm:px-4">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-medium rounded-md whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
              {cat === 'Bookmarks' && bookmarkCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-cyan-500/30 rounded text-[10px]">{bookmarkCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Stats Row ─────────────────────────────────────────────────────────────────
function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function Stats({ newsCount, lastUpdated, refreshCountdown, onRefresh, loading }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5 mb-3">
      {[
        { label: 'Articles', value: newsCount, color: 'text-cyan-600 dark:text-cyan-400' },
        { label: 'Sources', value: 'Live', color: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Updated', value: lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), color: 'text-amber-600 dark:text-amber-400' },
        { label: 'Next Refresh', value: formatCountdown(refreshCountdown), color: 'text-purple-600 dark:text-purple-400' },
      ].map((stat, i) => (
        <div key={i} className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-2">
          <p className="text-[8px] text-slate-500 uppercase tracking-wider">{stat.label}</p>
          <p className={`text-sm font-semibold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
      <button
        onClick={onRefresh}
        disabled={loading}
        className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-2 flex flex-col items-center justify-center hover:border-cyan-500/40 transition-colors disabled:opacity-50"
      >
        <svg className={`w-4 h-4 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span className="text-[8px] text-slate-500 mt-0.5">{loading ? 'Loading...' : 'Refresh'}</span>
      </button>
    </div>
  );
}

// ── Bookmark Button ───────────────────────────────────────────────────────────
function BookmarkButton({ isBookmarked, onToggle, size = 'sm' }) {
  const sizeClass = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className={`text-slate-400 hover:text-cyan-500 transition-colors ${isBookmarked ? 'text-cyan-500' : ''}`}
      aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
    >
      <svg className={sizeClass} fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
}

// ── News Cards ────────────────────────────────────────────────────────────────
function MainNews({ news, onOpen, isBookmarked, toggleBookmark, flash }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  return (
    <article
      onClick={() => onOpen(news)}
      className={`bg-white dark:bg-slate-900/50 border rounded-lg p-3 sm:p-4 mb-3 hover:border-cyan-500/40 transition-all cursor-pointer group ${
        flash ? 'border-cyan-400 dark:border-cyan-400 animate-flash-news' : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${colorClass}`}>
            {(news.category || 'General').toUpperCase()}
          </span>
          <span className="text-[10px] text-slate-500">{news.time}</span>
        </div>
        <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} size="lg" />
      </div>
      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors mb-1.5 leading-tight">
        {news.title}
      </h2>
      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed mb-2 line-clamp-2">
        {news.summary}
      </p>
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-slate-500">via {news.source}</span>
        <span className="text-cyan-600 dark:text-cyan-400 font-medium">Read more →</span>
      </div>
    </article>
  );
}

function NewsCard({ news, onOpen, isBookmarked, toggleBookmark, flash }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  return (
    <article
      onClick={() => onOpen(news)}
      className={`bg-white dark:bg-slate-900/50 border rounded-lg p-2.5 hover:border-cyan-500/40 transition-all cursor-pointer group ${
        flash ? 'border-cyan-400 dark:border-cyan-400 animate-flash-news' : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 mb-1">
        <span className={`text-[8px] font-semibold px-1.5 py-0.5 rounded border ${colorClass}`}>
          {(news.category || 'General').toUpperCase()}
        </span>
        <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} />
      </div>
      <h3 className="text-[12px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors mb-1 leading-snug line-clamp-2">
        {news.title}
      </h3>
      <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed mb-1.5 line-clamp-2">
        {news.summary}
      </p>
      <div className="flex items-center justify-between text-[9px] pt-1 border-t border-slate-200 dark:border-slate-800">
        <span className="text-slate-500 truncate">{news.source}</span>
        <span className="text-slate-500 shrink-0">{news.time}</span>
      </div>
    </article>
  );
}


// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState({ message, onRetry }) {
  return (
    <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-6 text-center">
      <svg className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium rounded-lg transition-colors">
          Retry
        </button>
      )}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
function App() {
  const { theme, toggleTheme } = useTheme();
  const { bookmarks, toggleBookmark, isBookmarked } = useBookmarks();
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [selectedNews, setSelectedNews] = useState(null);
  const [newsFlash, setNewsFlash] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(600);

  const NEWS_REFRESH_INTERVAL = 3 * 60 * 1000; // 3 min (was 10)
  const alerts = useAlerts(news);

  // MarketSidebar handles its own data internally

  // Compute dynamic stats from news
  const stats = useMemo(() => {
    if (!news.length) return null;
    return computeStats(news);
  }, [news]);

  const sentiment = useMemo(() => {
    if (!news.length) return null;
    return overallSentiment(news);
  }, [news]);

  // Dynamic ticker from news
  const tickerItems = useMemo(() => {
    if (!stats) return [];
    return stats.ticker;
  }, [stats]);

  const fetchNews = useCallback(async (query = '', isAutoRefresh = false) => {
    if (!isAutoRefresh) setLoading(true);
    setError(null);
    try {
      const results = await searchAINews(query || '');
      if (!results || results.length === 0) {
        setError('No articles found. Try a different search.');
        if (!isAutoRefresh) setNews([]);
      } else {
        setNews(results);
        if (isAutoRefresh) {
          setNewsFlash(true);
          setTimeout(() => setNewsFlash(false), 1500);
        }
      }
      setLastUpdated(new Date());
      setRefreshCountdown(180);
    } catch (err) {
      console.error('Search failed:', err);
      setError(err.message || 'Failed to fetch news. Check your connection and try again.');
      if (!isAutoRefresh) setNews([]);
    }
    if (!isAutoRefresh) setLoading(false);
  }, []);

  // Clear stale cache on mount + initial fetch
  useEffect(() => {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key?.startsWith('ai-bloomberg-news-cache')) localStorage.removeItem(key);
      }
    } catch {}
    fetchNews();
  }, [fetchNews]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (activeCategory === 'All' || activeCategory === 'Compare' || activeCategory === 'Benchmarks' || activeCategory === 'Free API Key') {
        fetchNews(searchQuery, true);
      }
    }, NEWS_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchNews, searchQuery, activeCategory]);

  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSearch = () => fetchNews(searchQuery);

  let displayedNews;
  if (activeCategory === 'Bookmarks') {
    displayedNews = bookmarks;
  } else if (activeCategory === 'All' || activeCategory === 'Compare' || activeCategory === 'Benchmarks') {
    displayedNews = news;
  } else {
    displayedNews = news.filter((n) => n.category === activeCategory);
  }

  const mainNews = displayedNews[0];
  const restNews = displayedNews.slice(1);

  const isSpecialView = activeCategory === 'Compare' || activeCategory === 'Benchmarks' || activeCategory === 'Free API Key' || activeCategory === 'HF Models';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors lg:pl-[260px] xl:pr-[336px]">
      <Header theme={theme} toggleTheme={toggleTheme} />
      <Ticker items={tickerItems} />
      <SearchBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} onSearch={handleSearch} loading={loading} />
      <CategoryTabs activeCategory={activeCategory} setActiveCategory={setActiveCategory} bookmarkCount={bookmarks.length} />

      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3">
        <div className="grid grid-cols-1 gap-3">
          <div>
            <Stats
              newsCount={displayedNews.length}
              lastUpdated={lastUpdated}
              refreshCountdown={refreshCountdown}
              onRefresh={() => fetchNews(searchQuery)}
              loading={loading}
            />

            {/* Sentiment Bar — only in All view */}
            {activeCategory === 'All' && sentiment && (
              <div className="mb-3">
                <SentimentBar sentiment={sentiment} />
              </div>
            )}

            {/* Loading */}
            {loading && displayedNews.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 sm:py-16 gap-3">
                <svg className="w-8 sm:w-10 h-8 sm:h-10 animate-spin text-cyan-500 dark:text-cyan-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="text-sm text-slate-500">Fetching live AI news...</p>
              </div>
            )}

            {/* Error */}
            {!loading && error && displayedNews.length === 0 && (
              <EmptyState message={error} onRetry={() => fetchNews(searchQuery)} />
            )}

            {/* Empty bookmarks */}
            {!loading && !error && displayedNews.length === 0 && activeCategory === 'Bookmarks' && (
              <EmptyState message="No bookmarks yet. Save articles by clicking the bookmark icon." />
            )}

            {/* Empty category */}
            {!loading && !error && displayedNews.length === 0 && !isSpecialView && activeCategory !== 'Bookmarks' && (
              <EmptyState message={`No articles in ${activeCategory}.`} onRetry={() => fetchNews(searchQuery)} />
            )}

            {/* Model Comparison view */}
            {activeCategory === 'Compare' && (
              <ModelComparison sentiment={sentiment} />
            )}

            {/* Benchmark Tracker view */}
            {activeCategory === 'Benchmarks' && (
              <BenchmarkTracker />
            )}

            {/* Free API Key view */}
            {activeCategory === 'Free API Key' && (
              <FreeAPIKey />
            )}

            {/* HF Models view */}
            {activeCategory === 'HF Models' && (
              <HFTrendingModels />
            )}

            {/* News cards */}
            {!isSpecialView && mainNews && (
              <MainNews
                news={mainNews}
                onOpen={setSelectedNews}
                isBookmarked={isBookmarked(mainNews.id)}
                toggleBookmark={toggleBookmark}
                flash={newsFlash}
              />
            )}

            {!isSpecialView && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                {restNews.map((item) => (
                  <NewsCard
                    key={item.id}
                    news={item}
                    onOpen={setSelectedNews}
                    isBookmarked={isBookmarked(item.id)}
                    toggleBookmark={toggleBookmark}
                    flash={newsFlash}
                  />
                ))}
              </div>
            )}

            {loading && displayedNews.length > 0 && (
              <div className="flex items-center justify-center py-6 sm:py-8">
                <svg className="w-6 sm:w-8 h-6 sm:h-8 animate-spin text-cyan-500 dark:text-cyan-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            )}
          </div>
        </div>

        <footer className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-200 dark:border-slate-800 text-center">
          <p className="text-[10px] sm:text-xs text-slate-500">
            Last updated: {lastUpdated.toLocaleTimeString()} EST • Live from Google News, Hacker News, Reddit, X.com, ArXiv
          </p>
        </footer>
      </main>

      <NewsDetailModal
        news={selectedNews}
        onClose={() => setSelectedNews(null)}
        isBookmarked={selectedNews ? isBookmarked(selectedNews.id) : false}
        toggleBookmark={toggleBookmark}
      />

      <LeftSidebar newsItems={news} alerts={alerts} />
      <TrendingTerminal onPoll={() => fetchNews(searchQuery, true)} />
    </div>
  );
}

export default App;
