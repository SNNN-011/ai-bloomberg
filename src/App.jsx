import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { useBookmarks } from './hooks/useBookmarks';
import { useTheme } from './hooks/useTheme';
import { useNews } from './hooks/useNews';
import { useSearch } from './hooks/useSearch';
import { useAlerts } from './hooks/useAlerts';
import { useTickerData } from './hooks/useTickerData';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import { useReadingHistory } from './hooks/useReadingHistory';
import { overallSentiment } from './utils/extractData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TrendingTerminal, TrendingContent } from './components/TrendingTerminal';
import { SentimentBar } from './components/SentimentBar';
import { LeftSidebar, LeftSidebarContent } from './components/LeftSidebar';
import { Header } from './components/Header';
import { Ticker } from './components/Ticker';
import { SearchBar } from './components/SearchBar';
import { CategoryTabs } from './components/CategoryTabs';
import { Stats } from './components/Stats';
import { MainNews } from './components/MainNews';
import { NewsCard } from './components/NewsCard';
import { EmptyState } from './components/EmptyState';
import { MobileDrawer } from './components/MobileDrawer';
import { HeroSection } from './components/HeroSection';
import { useYouTubePlayer } from './hooks/useYouTubePlayer';

// Lazy-loaded components (not needed for initial render)
const HelpOverlay = lazy(() => import('./components/HelpOverlay').then(m => ({ default: m.HelpOverlay })));
const NewsDetailModal = lazy(() => import('./components/NewsDetailModal').then(m => ({ default: m.NewsDetailModal })));
const ModelComparison = lazy(() => import('./components/ModelComparison').then(m => ({ default: m.ModelComparison })));
const FreeAPIKey = lazy(() => import('./components/FreeAPIKey').then(m => ({ default: m.FreeAPIKey })));
const HFTrendingModels = lazy(() => import('./components/HFTrendingModels').then(m => ({ default: m.HFTrendingModels })));
const BenchmarkTracker = lazy(() => import('./components/BenchmarkTracker').then(m => ({ default: m.BenchmarkTracker })));
const AgentTracker = lazy(() => import('./components/AgentTracker').then(m => ({ default: m.AgentTracker })));
const RepoSummaryModal = lazy(() => import('./components/RepoSummaryModal').then(m => ({ default: m.RepoSummaryModal })));
const YouTubePlayer = lazy(() => import('./components/YouTubePlayer').then(m => ({ default: m.YouTubePlayer })));

function LazyFallback() {
  return (
    <div className="flex items-center justify-center py-12">
      <svg className="w-6 h-6 animate-spin text-cyan-500" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
function App() {
  const { theme, toggleTheme } = useTheme();
  const { bookmarks, toggleBookmark, isBookmarked } = useBookmarks();
  const {
    news, loading, error, lastUpdated, newsFlash,
    refreshCountdown, fetchNews, NEWS_REFRESH_INTERVAL,
  } = useNews();
  const { searchQuery, setSearchQuery, handleSearch } = useSearch(fetchNews);
  const { markRead, isRead } = useReadingHistory();
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedNews, setSelectedNews] = useState(null);
  const [selectedRepo, setSelectedRepo] = useState(null);

  // Auto-refresh toggle (persisted)
  const [autoRefresh, setAutoRefresh] = useState(() => {
    try { return localStorage.getItem('ai-bloomberg-auto-refresh') !== 'false'; } catch { return true; }
  });
  const toggleAutoRefresh = useCallback(() => {
    setAutoRefresh(prev => {
      const next = !prev;
      try { localStorage.setItem('ai-bloomberg-auto-refresh', String(next)); } catch {}
      return next;
    });
  }, []);

  // Reading history — mark article as read when opened
  const handleOpenNews = useCallback((newsItem) => {
    if (newsItem?.id) markRead(newsItem.id);
    setSelectedNews(newsItem);
  }, [markRead]);

  // Unread counts per category (for badge on category tabs)
  const unreadByCategory = useMemo(() => {
    if (!news.length) return {};
    const counts = {};
    for (const item of news) {
      const cat = item.category || 'General';
      if (!isRead(item.id)) {
        counts[cat] = (counts[cat] || 0) + 1;
      }
    }
    // "All" is total unread across all categories
    counts['All'] = Object.values(counts).reduce((a, b) => a + b, 0);
    return counts;
  }, [news, isRead]);

  // Mobile drawer state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [trendingOpen, setTrendingOpen] = useState(false);
  const [filters, setFilters] = useState({ sources: null, timeRange: 'all', sort: 'newest', categoryFilter: 'all' });

  const alerts = useAlerts(news);
  const { items: tickerItems, status: tickerStatus, lastUpdate: tickerLastUpdate } = useTickerData(news);
  const ytPlayer = useYouTubePlayer();

  // MarketSidebar handles its own data internally

  const sentiment = useMemo(() => {
    if (!news.length) return null;
    return overallSentiment(news);
  }, [news]);

  // Auto-refresh — category-aware, gated by autoRefresh toggle
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      if (activeCategory === 'All' || activeCategory === 'Compare' || activeCategory === 'Benchmarks' || activeCategory === 'Free API Key') {
        fetchNews(searchQuery, true);
      }
    }, NEWS_REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchNews, searchQuery, activeCategory, NEWS_REFRESH_INTERVAL, autoRefresh]);

  // Memoize filtered + sorted news (expensive — runs filter×4 + sort)
  const displayedNews = useMemo(() => {
    let result;
    if (activeCategory === 'Bookmarks') {
      result = bookmarks;
    } else if (activeCategory === 'All' || activeCategory === 'Compare' || activeCategory === 'Benchmarks') {
      result = news;
    } else {
      result = news.filter((n) => n.category === activeCategory);
    }

    // Apply search filters (category, source, time range)
    if (filters.categoryFilter && filters.categoryFilter !== 'all' && activeCategory === 'All') {
      result = result.filter(n => n.category === filters.categoryFilter);
    }
    if (filters.sources && filters.sources.length > 0 && activeCategory !== 'Bookmarks') {
      const sourceSet = new Set(filters.sources);
      result = result.filter(n => {
        if (n.source && sourceSet.has(n.source)) return true;
        if (n.feed && sourceSet.has(n.feed)) return true;
        return false;
      });
    }
    if (filters.timeRange && filters.timeRange !== 'all' && activeCategory !== 'Bookmarks') {
      const now = Date.now();
      const ms = filters.timeRange === '24h' ? 86400000 : filters.timeRange === '7d' ? 604800000 : 2592000000;
      result = result.filter(n => {
        const d = new Date(n.publishedAt).getTime();
        return d > 0 && (now - d) < ms;
      });
    }

    // Apply sort
    if (filters.sort === 'oldest') {
      result = [...result].sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt));
    } else if (filters.sort === 'relevance') {
      result = [...result].sort((a, b) => {
        const scoreA = (a.points || 0) + (a.comments || 0) * 2;
        const scoreB = (b.points || 0) + (b.comments || 0) * 2;
        if (scoreA !== scoreB) return scoreB - scoreA;
        return new Date(b.publishedAt) - new Date(a.publishedAt);
      });
    } else {
      result = [...result].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    }
    return result;
  }, [news, bookmarks, activeCategory, filters]);

  const isSpecialView = activeCategory === 'Compare' || activeCategory === 'Benchmarks' || activeCategory === 'Free API Key' || activeCategory === 'HF Models' || activeCategory === 'Agent Tracker';

  // Hero section: top 3 by relevance, excluded from regular grid
  const heroIds = useMemo(() => {
    if (isSpecialView || activeCategory === 'Bookmarks' || displayedNews.length < 4) return new Set();
    const sorted = [...displayedNews].sort((a, b) => {
      const scoreA = (a.points || 0) + (a.comments || 0) * 2;
      const scoreB = (b.points || 0) + (b.comments || 0) * 2;
      if (scoreA !== scoreB) return scoreB - scoreA;
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    });
    return new Set(sorted.slice(0, 3).map(n => n.id));
  }, [displayedNews, isSpecialView, activeCategory]);

  const showHero = heroIds.size > 0;
  const gridNews = useMemo(() => showHero ? displayedNews.filter(n => !heroIds.has(n.id)) : displayedNews, [showHero, displayedNews, heroIds]);

  const mainNews = displayedNews[0];
  const restNews = displayedNews.slice(1);

  // Keyboard navigation (after gridNews/restNews computed)
  const gridArticles = showHero ? gridNews : restNews;
  const keyboardRefresh = useCallback(() => fetchNews(searchQuery), [fetchNews, searchQuery]);
  const { selectedIndex, showHelp, setShowHelp } = useKeyboardNav({
    articles: gridArticles,
    onOpen: handleOpenNews,
    onClose: () => setSelectedNews(null),
    onRefresh: keyboardRefresh,
    isModalOpen: !!selectedNews,
  });

  return (
    <>
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors lg:pl-[280px] xl:pr-[340px]">
      <Header
        theme={theme}
        toggleTheme={toggleTheme}
        onMenuToggle={() => setSidebarOpen(true)}
        onTrendingToggle={() => setTrendingOpen(true)}
        triggeredCount={alerts.triggered.length}
        onAlertToggle={() => setSidebarOpen(true)}
        ytEnabled={ytPlayer.enabled}
        onYtToggle={ytPlayer.toggleEnabled}
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={toggleAutoRefresh}
        refreshCountdown={refreshCountdown}
      />
      <ErrorBoundary name="Ticker">
        <Ticker items={tickerItems} status={tickerStatus} lastUpdate={tickerLastUpdate} />
      </ErrorBoundary>
      <SearchBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} onSearch={handleSearch} loading={loading} filters={filters} onFiltersChange={setFilters} />
      <CategoryTabs activeCategory={activeCategory} setActiveCategory={setActiveCategory} bookmarkCount={bookmarks.length} unreadByCategory={unreadByCategory} />

      <main className="w-full max-w-[1400px] mx-auto px-3 sm:px-4 lg:px-6 py-2 sm:py-3 ambient-glow">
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
                <ErrorBoundary name="Sentiment">
                  <SentimentBar sentiment={sentiment} />
                </ErrorBoundary>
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
              <ErrorBoundary name="Model Comparison">
                <Suspense fallback={<LazyFallback />}>
                  <ModelComparison sentiment={sentiment} />
                </Suspense>
              </ErrorBoundary>
            )}

            {/* Benchmark Tracker view */}
            {activeCategory === 'Benchmarks' && (
              <ErrorBoundary name="Benchmarks">
                <Suspense fallback={<LazyFallback />}>
                  <BenchmarkTracker />
                </Suspense>
              </ErrorBoundary>
            )}

            {/* Free API Key view */}
            {activeCategory === 'Free API Key' && (
              <ErrorBoundary name="Free API Key">
                <Suspense fallback={<LazyFallback />}>
                  <FreeAPIKey />
                </Suspense>
              </ErrorBoundary>
            )}

            {/* HF Models view */}
            {activeCategory === 'HF Models' && (
              <ErrorBoundary name="HF Models">
                <Suspense fallback={<LazyFallback />}>
                  <HFTrendingModels />
                </Suspense>
              </ErrorBoundary>
            )}

            {/* Agent Tracker view */}
            {activeCategory === 'Agent Tracker' && (
              <ErrorBoundary name="Agent Tracker">
                <Suspense fallback={<LazyFallback />}>
                  <AgentTracker />
                </Suspense>
              </ErrorBoundary>
            )}

            {/* Hero section — top 3 breaking news with large gradient cards */}
            {!isSpecialView && showHero && (
              <HeroSection
                news={displayedNews}
                onOpen={handleOpenNews}
                isBookmarked={isBookmarked}
                toggleBookmark={toggleBookmark}
                isRead={isRead}
              />
            )}

            {/* News cards */}
            {!isSpecialView && !showHero && mainNews && (
              <MainNews
                news={mainNews}
                onOpen={handleOpenNews}
                isBookmarked={isBookmarked(mainNews.id)}
                toggleBookmark={toggleBookmark}
                flash={newsFlash}
                isRead={isRead(mainNews.id)}
              />
            )}

            {!isSpecialView && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-2">
                {(showHero ? gridNews : restNews).map((item, idx) => (
                  <div key={item.id} data-nav-index={idx} className={idx === selectedIndex ? 'ring-2 ring-cyan-500/60 rounded-xl' : ''}>
                    <NewsCard
                      news={item}
                      onOpen={handleOpenNews}
                      isBookmarked={isBookmarked(item.id)}
                      toggleBookmark={toggleBookmark}
                      flash={newsFlash}
                      isRead={isRead(item.id)}
                    />
                  </div>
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

        <footer className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-200/60 dark:border-white/[0.06] text-center pb-8">
          <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-600">
            Last updated: {lastUpdated.toLocaleTimeString()} EST • Live from Google News, Hacker News, Reddit, ArXiv, Tech RSS, Web3 RSS
          </p>
          <p className="text-[9px] text-slate-400 dark:text-slate-700 mt-1">
            AI BLOOMBERG — Real-time AI & Web3 Intelligence
          </p>
        </footer>
      </main>

      <Suspense fallback={null}>
        <ErrorBoundary name="News Detail">
        <NewsDetailModal
          news={selectedNews}
          onClose={() => setSelectedNews(null)}
          isBookmarked={selectedNews ? isBookmarked(selectedNews.id) : false}
          toggleBookmark={toggleBookmark}
        />
        </ErrorBoundary>
      </Suspense>
      <Suspense fallback={null}>
        <ErrorBoundary name="Repo Summary">
        <RepoSummaryModal
          repo={selectedRepo}
          onClose={() => setSelectedRepo(null)}
        />
        </ErrorBoundary>
      </Suspense>
      {/* Keyboard shortcuts help overlay */}
      {showHelp && (
        <Suspense fallback={null}>
          <HelpOverlay onClose={() => setShowHelp(false)} />
        </Suspense>
      )}

      {/* Mobile drawers */}
      <MobileDrawer open={sidebarOpen} onClose={() => setSidebarOpen(false)} side="left">
        <div className="flex flex-col h-full glass-panel bg-slate-950/90 dark:bg-slate-950/85 text-[12px] leading-relaxed">
          <LeftSidebarContent newsItems={news} alerts={alerts} />
        </div>
      </MobileDrawer>

      <MobileDrawer open={trendingOpen} onClose={() => setTrendingOpen(false)} side="right">
        <div className="flex flex-col h-full glass-panel bg-slate-950/90 dark:bg-slate-950/85 text-[12px] leading-relaxed">
          <TrendingContent onPoll={() => fetchNews(searchQuery, true)} onRepoClick={setSelectedRepo} />
        </div>
      </MobileDrawer>
    </div>

    {/* Desktop sidebars — OUTSIDE main div to avoid backdrop-filter containing block */}
    <ErrorBoundary name="Sidebar">
      <LeftSidebar newsItems={news} alerts={alerts} />
    </ErrorBoundary>
    <ErrorBoundary name="Trending">
      <TrendingTerminal onPoll={() => fetchNews(searchQuery, true)} onRepoClick={setSelectedRepo} />
    </ErrorBoundary>

    {/* YouTube Player — floating panel */}
    <Suspense fallback={null}>
      <ErrorBoundary name="YouTube Player">
      <YouTubePlayer {...ytPlayer} />
      </ErrorBoundary>
    </Suspense>
    </>
  );
}

export default App;
