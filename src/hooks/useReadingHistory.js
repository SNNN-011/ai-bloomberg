import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'ai-bloomberg-reading-history';
const MAX_ENTRIES = 500;

/**
 * Track which articles the user has opened.
 * Persists to localStorage. Returns set of read IDs + markRead function.
 */
export function useReadingHistory() {
  const [readIds, setReadIds] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return new Set();
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  });

  // Persist on change
  useEffect(() => {
    try {
      const arr = [...readIds];
      // Trim oldest if over limit
      if (arr.length > MAX_ENTRIES) {
        arr.splice(0, arr.length - MAX_ENTRIES);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    } catch {}
  }, [readIds]);

  const markRead = useCallback((id) => {
    if (!id) return;
    setReadIds(prev => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const isRead = useCallback((id) => readIds.has(id), [readIds]);

  const clearHistory = useCallback(() => {
    setReadIds(new Set());
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }, []);

  return { readIds, markRead, isRead, clearHistory };
}
