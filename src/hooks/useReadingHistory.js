import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'ai-bloomberg-reading-history-v1';
const MAX_ENTRIES = 500;

// S4-2: Base64 encode/decode for casual obfuscation
function encodeData(data) {
  try {
    return 'v1:' + btoa(JSON.stringify(data));
  } catch {
    return JSON.stringify(data);
  }
}

function decodeData(raw) {
  if (!raw) return null;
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

/**
 * Track which articles the user has opened.
 * Persists to localStorage. Returns set of read IDs + markRead function.
 */
export function useReadingHistory() {
  const [readIds, setReadIds] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const decoded = decodeData(raw);
      return Array.isArray(decoded) ? new Set(decoded) : new Set();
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
      localStorage.setItem(STORAGE_KEY, encodeData(arr));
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
