import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'ai-bloomberg-bookmarks-v1';

// S4-2: Base64 encode/decode for casual obfuscation
function encodeData(data) {
  try {
    return 'v1:' + btoa(JSON.stringify(data));
  } catch {
    return JSON.stringify(data); // fallback to plain
  }
}

function decodeData(raw) {
  if (!raw) return null;
  // v1 prefix = base64 encoded
  if (raw.startsWith('v1:')) {
    try {
      return JSON.parse(atob(raw.slice(3)));
    } catch {
      return null;
    }
  }
  // Legacy plain JSON (migration support)
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function readBookmarks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const decoded = decodeData(raw);
    return Array.isArray(decoded) ? decoded : [];
  } catch {
    return [];
  }
}

function writeBookmarks(items) {
  try {
    localStorage.setItem(STORAGE_KEY, encodeData(items));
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
