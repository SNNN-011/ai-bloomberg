import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'ai-bloomberg-bookmarks';

function readBookmarks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBookmarks(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState(() => readBookmarks());

  useEffect(() => {
    writeBookmarks(bookmarks);
  }, [bookmarks]);

  const isBookmarked = useCallback(
    (id) => bookmarks.some((b) => b.id === id),
    [bookmarks]
  );

  const toggleBookmark = useCallback((news) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === news.id);
      if (exists) return prev.filter((b) => b.id !== news.id);
      return [{ ...news, bookmarkedAt: new Date().toISOString() }, ...prev];
    });
  }, []);

  return { bookmarks, toggleBookmark, isBookmarked };
}
