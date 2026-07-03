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
import { Header } from './components/Header';
import { Ticker } from './components/Ticker';
import { SearchBar } from './components/SearchBar';
import { CategoryTabs } from './components/CategoryTabs';
import { Stats } from './components/Stats';
import { MainNews } from './components/MainNews';
import { NewsCard } from './components/NewsCard';
import { EmptyState } from './components/EmptyState';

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
