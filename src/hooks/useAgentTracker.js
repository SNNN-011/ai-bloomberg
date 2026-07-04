import { useEffect, useRef, useState, useCallback } from 'react';
import { fetchWithTimeout } from '../utils/fetch';

const STORAGE_KEY = 'ai-bloomberg-agent-tracker';
const POLL_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

// Top AI agent frameworks to track
const AGENT_REPOS = [
  { id: 'langchain', owner: 'langchain-ai', name: 'langchain', label: 'LangChain', color: 'from-green-500 to-emerald-600' },
  { id: 'crewai', owner: 'crewAIInc', name: 'crewAI', label: 'CrewAI', color: 'from-orange-500 to-red-600' },
  { id: 'autogen', owner: 'microsoft', name: 'autogen', label: 'AutoGen', color: 'from-blue-500 to-indigo-600' },
  { id: 'dify', owner: 'langgenius', name: 'dify', label: 'Dify', color: 'from-violet-500 to-purple-600' },
  { id: 'composio', owner: 'ComposioHQ', name: 'composio', label: 'Composio', color: 'from-cyan-500 to-blue-600' },
  { id: 'mem0', owner: 'mem0ai', name: 'mem0', label: 'Mem0', color: 'from-pink-500 to-rose-600' },
  { id: 'letta', owner: 'letta-ai', name: 'letta', label: 'Letta', color: 'from-amber-500 to-orange-600' },
  { id: 'browser-use', owner: 'browser-use', name: 'browser-use', label: 'Browser Use', color: 'from-teal-500 to-cyan-600' },
  { id: 'phidata', owner: 'agno-agi', name: 'agno', label: 'Agno', color: 'from-indigo-500 to-blue-600' },
  { id: 'autogpt', owner: 'Significant-Gravitas', name: 'AutoGPT', label: 'AutoGPT', color: 'from-sky-500 to-blue-600' },
  { id: 'openai-agents', owner: 'openai', name: 'openai-agents-python', label: 'OpenAI Agents', color: 'from-emerald-500 to-green-600' },
  { id: 'mastra', owner: 'mastra-ai', name: 'mastra', label: 'Mastra', color: 'from-fuchsia-500 to-pink-600' },
];

function loadCache() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    // Validate expected shape: { agents: [], lastFetch: number }
    return {
      agents: Array.isArray(parsed.agents) ? parsed.agents : [],
      lastFetch: typeof parsed.lastFetch === 'number' ? parsed.lastFetch : null,
    };
  } catch {
    return null;
  }
}

function saveCache(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

// Fetch single repo info from GitHub API
async function fetchRepo(owner, name) {
  const url = `https://api.github.com/repos/${owner}/${name}`;
  const res = await fetchWithTimeout(url, {
    headers: { Accept: 'application/vnd.github+json' },
  }, 10000);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

// Fetch latest release from GitHub API
async function fetchLatestRelease(owner, name) {
  const url = `https://api.github.com/repos/${owner}/${name}/releases/latest`;
  try {
    const res = await fetchWithTimeout(url, {
      headers: { Accept: 'application/vnd.github+json' },
    }, 10000);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null; // releases are optional
  }
}

// Fetch all agent repos + releases in parallel
async function fetchAllAgents() {
  const results = await Promise.allSettled(
    AGENT_REPOS.map(async (agent) => {
      const [repo, release] = await Promise.allSettled([
        fetchRepo(agent.owner, agent.name),
        fetchLatestRelease(agent.owner, agent.name),
      ]);

      const repoData = repo.status === 'fulfilled' ? repo.value : null;
      const releaseData = release.status === 'fulfilled' ? release.value : null;

      if (!repoData) return null;

      return {
        id: agent.id,
        label: agent.label,
        color: agent.color,
        fullName: repoData.full_name,
        description: repoData.description || '',
        url: repoData.html_url,
        stars: repoData.stargazers_count || 0,
        forks: repoData.forks_count || 0,
        openIssues: repoData.open_issues_count || 0,
        language: repoData.language || '',
        topics: repoData.topics || [],
        pushedAt: repoData.pushed_at,
        createdAt: repoData.created_at,
        license: repoData.license?.spdx_id || '',
        latestRelease: releaseData ? {
          tag: releaseData.tag_name,
          name: releaseData.name,
          url: releaseData.html_url,
          publishedAt: releaseData.published_at,
          body: (releaseData.body || '').slice(0, 300),
        } : null,
      };
    }),
  );

  return results
    .filter((r) => r.status === 'fulfilled' && r.value !== null)
    .map((r) => r.value)
    .sort((a, b) => b.stars - a.stars);
}

export function useAgentTracker() {
  const [agents, setAgents] = useState(() => loadCache()?.agents ?? []);
  const [status, setStatus] = useState(() => loadCache()?.agents?.length > 0 ? 'live' : 'idle');
  const [lastFetch, setLastFetch] = useState(() => loadCache()?.lastFetch ?? null);

  const agentsRef = useRef(agents);
  const mountedRef = useRef(true);
  useEffect(() => { agentsRef.current = agents; }, [agents]);
  useEffect(() => () => { mountedRef.current = false; }, []);

  const poll = useCallback(async () => {
    if (!mountedRef.current) return;
    setStatus('loading');
    try {
      const data = await fetchAllAgents();
      if (!mountedRef.current) return;
      if (data.length === 0) throw new Error('No repos fetched');
      setAgents(data);
      setLastFetch(Date.now());
      setStatus('live');
      saveCache({ agents: data, lastFetch: Date.now() });
    } catch (e) {
      console.warn('[agent-tracker] poll failed:', e.message);
      if (mountedRef.current) setStatus(agentsRef.current.length > 0 ? 'stale' : 'idle');
    }
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]);

  return { agents, status, lastFetch, refresh: poll };
}
