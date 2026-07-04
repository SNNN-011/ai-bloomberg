import { useState, useEffect, useCallback, useRef } from 'react';
import { searchAINews } from '../utils/search';
import { readCache, writeCache } from '../utils/cache';
import { ensureArray } from '../utils/sanitize';

const NEWS_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 min (was 3)
const STALE_CACHE_KEY = 'ai-bloomberg-news-stale';
const STALE_CACHE_TTL = 30 * 60 * 1000; // 30 min stale fallback

export function useNews() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [newsFlash, setNewsFlash] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(300);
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
        // Cache as stale fallback for offline/error recovery
        writeCache(STALE_CACHE_KEY, safe);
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
      setRefreshCountdown(300);
    } catch (err) {
      console.error('Search failed:', err);
      // Offline fallback: show stale cached data if available
      const staleData = readCache(STALE_CACHE_KEY, STALE_CACHE_TTL);
      if (staleData && staleData.length > 0) {
        setNews(staleData);
        setError('Using cached data — connection issue detected.');
        setLastUpdated(new Date());
      } else {
        setError(err.message || 'Failed to fetch news. Check your connection and try again.');
        if (!isAutoRefresh) setNews([]);
      }
    }
    if (!isAutoRefresh) setLoading(false);
  }, []);

  // Cleanup flash timer on unmount
  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Load stale cache immediately for instant display, then fetch fresh
  useEffect(() => {
    const staleData = readCache(STALE_CACHE_KEY, STALE_CACHE_TTL);
    if (staleData && staleData.length > 0) {
      setNews(staleData);
      setLastUpdated(new Date());
    }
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
