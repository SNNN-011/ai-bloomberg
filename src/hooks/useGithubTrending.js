import { useEffect, useRef, useState, useCallback } from 'react';
import { fetchTrending } from '../utils/github';
import { ensureArray } from '../utils/sanitize';

const STORAGE_KEY = 'ai-bloomberg-trending';
const POLL_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const TICK_MS = 1000;

// --- AI keyword scoring ---
const AI_KEYWORDS_HIGH = new Set([
  'ai-agent', 'llm', 'langchain', 'autogen', 'crewai', 'openai', 'anthropic',
  'gemini', 'claude', 'gpt', 'agent', 'rag', 'vector', 'embedding', 'fine-tune',
  'fine-tuning', 'inference', 'transformer', 'diffusion', 'copilot', 'chatbot',
  'foundation-model', 'multimodal', 'prompt', 'agentic',
]);

const AI_KEYWORDS_MED = new Set([
  'machine-learning', 'deep-learning', 'neural', 'nlp', 'cv', 'robotics', 'mlops',
  'pytorch', 'tensorflow', 'torch', 'model', 'training', 'dataset',
  'huggingface', 'semantic', 'tokenizer', 'reinforcement',
]);

export function scoreRepo(repo) {
  const hay = [
    repo.fullName || '',
    repo.description || '',
    ...(repo.topics || []),
  ].join(' ').toLowerCase();

  let score = 0;
  for (const kw of AI_KEYWORDS_HIGH) {
    if (hay.includes(kw)) score += 2;
  }
  for (const kw of AI_KEYWORDS_MED) {
    if (hay.includes(kw)) score += 1;
  }
  return score;
}

function sortWithAIPriority(repos) {
  return repos
    .map((r) => ({ ...r, aiScore: scoreRepo(r) }))
    .sort((a, b) => {
      // AI repos first (score > 0), then by score desc, then by stars desc
      if ((a.aiScore > 0) !== (b.aiScore > 0)) return a.aiScore > 0 ? -1 : 1;
      if (a.aiScore !== b.aiScore) return b.aiScore - a.aiScore;
      return (b.stars || 0) - (a.stars || 0);
    });
}

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    // Validate expected shape: { repos, history, lastPoll }
    return {
      repos: Array.isArray(parsed.repos) ? parsed.repos : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      lastPoll: typeof parsed.lastPoll === 'number' ? parsed.lastPoll : null,
    };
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

// Compare prev list vs new list, return new state with NEW flags and a log entry
// merged into history. Each entry in `history` is what gets rendered in the terminal.
function reconcile(prevRepos, prevHistory, incoming) {
  const prevIds = new Set(prevRepos.map((r) => r.id));
  const now = Date.now();

  const merged = sortWithAIPriority(incoming).map((r) => {
    const wasPresent = prevIds.has(r.id);
    return {
      ...r,
      isNew: !wasPresent,
      aiScore: r.aiScore ?? 0,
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
  const [repos, setRepos] = useState(() => loadPersisted()?.repos ?? []);
  const [history, setHistory] = useState(() => loadPersisted()?.history ?? []);
  const [lastPoll, setLastPoll] = useState(() => loadPersisted()?.lastPoll ?? null);
  const [status, setStatus] = useState('idle'); // idle | loading | live | stale
  const [now, setNow] = useState(Date.now());

  const reposRef = useRef(repos);
  const historyRef = useRef(history);
  const mountedRef = useRef(true);

  useEffect(() => {
    reposRef.current = repos;
  }, [repos]);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => () => { mountedRef.current = false; }, []);

  const poll = useCallback(async () => {
    if (!mountedRef.current) return;
    setStatus('loading');
    try {
      const incoming = await fetchTrending();
      if (!mountedRef.current) return;
      const safeIncoming = ensureArray(incoming, 'github-trending');
      if (safeIncoming.length === 0) throw new Error('empty result');

      const next = reconcile(reposRef.current, historyRef.current, safeIncoming);
      setRepos(next.repos);
      setHistory(next.history);
      setLastPoll(next.lastPoll);
      setStatus('live');
      persist(next);
    } catch (e) {
      console.warn('[trending] poll failed:', e.message);
      if (mountedRef.current) setStatus(reposRef.current.length > 0 ? 'stale' : 'idle');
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
