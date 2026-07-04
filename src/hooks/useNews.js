import { useState, useEffect, useCallback, useRef } from 'react';
import { searchAINews } from '../utils/search';
import { clearCachePrefix } from '../utils/cache';
import { ensureArray } from '../utils/sanitize';

const NEWS_REFRESH_INTERVAL = 3 * 60 * 1000; // 3 min

export function useNews() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [newsFlash, setNewsFlash] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(600);
  const flashTimerRef = useRef(null);

  const fetchNews = useCallback(async (query = '', isAutoRefresh = false) => {
    if (!isAutoRefresh) setLoading(true);
    setError(null);
    try {
      const results = await searchAINews(query || '');
      const validated = ensureArray(results, 'news');
      if (!validated || validated.length === 0) {
        setError('No articles found. Try a different search.');
        if (!isAutoRefresh) setNews([]);
      } else {
        // Validate each item has required fields
        const safe = validated.filter(item =>
          item && typeof item === 'object' && item.title && item.url
        );
        setNews(safe);
        if (isAutoRefresh) {
          // Clear any pending flash timer before setting a new one
          if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
          setNewsFlash(true);
          flashTimerRef.current = setTimeout(() => {
            setNewsFlash(false);
            flashTimerRef.current = null;
          }, 1500);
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

  // Cleanup flash timer on unmount
  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Clear stale cache on mount + initial fetch
  useEffect(() => {
    clearCachePrefix('ai-bloomberg-news-cache');
    fetchNews();
  }, [fetchNews]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-refresh when countdown hits 0
  useEffect(() => {
    if (refreshCountdown === 0) {
      fetchNews('', true);
    }
  }, [refreshCountdown, fetchNews]);

  return {
    news,
    loading,
    error,
    lastUpdated,
    newsFlash,
    refreshCountdown,
    fetchNews,
    NEWS_REFRESH_INTERVAL,
  };
}
