import { useEffect, useRef, useState, useCallback } from 'react';
import { fetchTrending } from '../utils/github';

const STORAGE_KEY = 'ai-bloomberg-trending';
const POLL_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const TICK_MS = 1000;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 2000; // 2 seconds base for exponential backoff

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function persist(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        repos: state.repos,
        lastPoll: state.lastPoll,
        history: state.history,
      }),
    );
  } catch {
    // ignore
  }
}

// Calculate delay until next 10-minute wall-clock sync (:00, :10, :20, :30, :40, :50)
function getDelayToNextSync() {
  const now = new Date();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const ms = now.getMilliseconds();
  
  // Find next 10-minute mark
  const nextTenMinute = Math.ceil(minutes / 10) * 10;
  let nextPoll;
  
  if (nextTenMinute >= 60) {
    // Roll over to next hour
    nextPoll = new Date(now);
    nextPoll.setHours(nextPoll.getHours() + 1);
    nextPoll.setMinutes(0);
    nextPoll.setSeconds(0);
    nextPoll.setMilliseconds(0);
  } else {
    nextPoll = new Date(now);
    nextPoll.setMinutes(nextTenMinute);
    nextPoll.setSeconds(0);
    nextPoll.setMilliseconds(0);
  }
  
  return Math.max(0, nextPoll.getTime() - now.getTime());
}

// Compare prev list vs new list, return new state with NEW flags and a log entry
// merged into history. Each entry in `history` is what gets rendered in the terminal.
function reconcile(prevRepos, prevHistory, incoming) {
  const prevIds = new Set(prevRepos.map((r) => r.id));
  const now = Date.now();

  const merged = incoming.map((r) => {
    const wasPresent = prevIds.has(r.id);
    return {
      ...r,
      isNew: !wasPresent,
      detectedAt: wasPresent
        ? (prevRepos.find((p) => p.id === r.id)?.detectedAt ?? now)
        : now,
    };
  });

  // History: append new repos to the top with a fresh log timestamp.
  const newEntries = merged
    .filter((r) => r.isNew)
    .map((r) => ({
      kind: 'new',
      ts: now,
      repo: r,
    }));

  // First poll ever: log everything as "seen" (no NEW flash) but keep history short.
  const firstPoll = prevRepos.length === 0 && prevHistory.length === 0;
  const initEntries = firstPoll
    ? merged.slice(0, 25).map((r) => ({ kind: 'seen', ts: now, repo: r }))
    : [];

  const history = [
    ...newEntries,
    ...initEntries,
    ...prevHistory,
  ].slice(0, 80);

  return { repos: merged, history, lastPoll: now };
}

export function useGithubTrending() {
  const persisted = loadPersisted();

  const [repos, setRepos] = useState(persisted?.repos ?? []);
  const [history, setHistory] = useState(persisted?.history ?? []);
  const [lastPoll, setLastPoll] = useState(persisted?.lastPoll ?? null);
  const [status, setStatus] = useState('idle'); // idle | loading | live | stale
  const [now, setNow] = useState(Date.now());

  const reposRef = useRef(repos);
  const historyRef = useRef(history);

  useEffect(() => {
    reposRef.current = repos;
  }, [repos]);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  const poll = useCallback(async () => {
    setStatus('loading');
    try {
      const incoming = await fetchTrending();
      if (!incoming || incoming.length === 0) throw new Error('empty result');

      const next = reconcile(reposRef.current, historyRef.current, incoming);
      setRepos(next.repos);
      setHistory(next.history);
      setLastPoll(next.lastPoll);
      setStatus('live');
      persist(next);
    } catch (e) {
      console.warn('[trending] poll failed:', e.message);
      setStatus(reposRef.current.length > 0 ? 'stale' : 'idle');
    }
  }, []);

  // Initial fetch + interval
  useEffect(() => {
    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]);

  // Countdown tick for "next poll in X" display
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, []);

  const nextPollAt = lastPoll ? lastPoll + POLL_INTERVAL_MS : null;
  const secondsToNext = nextPollAt ? Math.max(0, Math.floor((nextPollAt - now) / 1000)) : null;

  return {
    repos,
    history,
    status,
    lastPoll,
    secondsToNext,
    refresh: poll,
  };
}
