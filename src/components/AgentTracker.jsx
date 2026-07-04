import { memo, useState } from 'react';
import { formatStars } from '../utils/formatters';
import { useAgentTracker } from '../hooks/useAgentTracker';



function formatNumber(n) {
  if (!n) return '0';
  return n.toLocaleString('en-US');
}

function timeAgo(ts) {
  if (!ts) return '';
  const secs = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (secs < 0) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

function formatDate(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const STATUS_STYLES = {
  live: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'Live' },
  loading: { dot: 'bg-cyan-400 animate-pulse', text: 'text-cyan-400', label: 'Loading' },
  stale: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'Stale' },
  idle: { dot: 'bg-slate-500', text: 'text-slate-500', label: 'Idle' },
};

// Generate initial-letter avatar with gradient
function AgentAvatar({ label, color }) {
  const initial = label.charAt(0).toUpperCase();
  return (
    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-lg`}>
      {initial}
    </div>
  );
}

// Agent card component
function AgentCard({ agent, expanded, onToggle }) {
  const hasRelease = agent.latestRelease;
  const isActive = agent.pushedAt && (Date.now() - new Date(agent.pushedAt).getTime()) < 7 * 86400000;

  return (
    <div className="group px-4 py-3 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.02] hover:bg-slate-100/50 dark:hover:bg-white/[0.04] hover:border-slate-300 dark:hover:border-white/[0.1] transition-all duration-200">
      <div className="flex items-start gap-3">
        <AgentAvatar label={agent.label} color={agent.color} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <a
              href={agent.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
            >
              {agent.label}
            </a>
            {isActive && (
              <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-emerald-400 bg-emerald-500/15 rounded">
                ACTIVE
              </span>
            )}
            {hasRelease && (
              <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-medium text-violet-400 bg-violet-500/15 rounded">
                {agent.latestRelease.tag}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 line-clamp-2 mb-2 group-hover:text-slate-400">
            {agent.description}
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[10px] text-amber-400/80">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              {formatStars(agent.stars)}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              {formatNumber(agent.forks)} forks
            </span>
            {agent.language && (
              <span className="text-[10px] text-slate-500">{agent.language}</span>
            )}
            {agent.pushedAt && (
              <span className="text-[10px] text-slate-600">Updated {timeAgo(agent.pushedAt)}</span>
            )}
          </div>

          {/* Expandable: latest release details */}
          {hasRelease && (
            <button
              onClick={onToggle}
              className="mt-2 flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
            >
              <svg className={`w-3 h-3 transition-transform ${expanded ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              Latest release: {agent.latestRelease.name || agent.latestRelease.tag}
              <span className="text-slate-600 ml-1">{formatDate(agent.latestRelease.publishedAt)}</span>
            </button>
          )}

          {expanded && hasRelease && (
            <div className="mt-2 p-2.5 rounded-lg bg-slate-100/50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] text-[11px] text-slate-500 dark:text-slate-400">
              {agent.latestRelease.body ? (
                <p className="whitespace-pre-wrap line-clamp-6">{agent.latestRelease.body}</p>
              ) : (
                <p className="text-slate-500 italic">No release notes available</p>
              )}
              <a
                href={agent.latestRelease.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-2 text-cyan-400 hover:text-cyan-300 text-[10px]"
              >
                View on GitHub
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Summary stat card
function StatCard({ label, value, icon }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-100/50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06]">
      <span className="text-slate-500">{icon}</span>
      <div>
        <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{value}</div>
        <div className="text-[9px] text-slate-500">{label}</div>
      </div>
    </div>
  );
}

export const AgentTracker = memo(function AgentTracker() {
  const { agents, status, lastFetch, refresh } = useAgentTracker();
  const [expandedId, setExpandedId] = useState(null);
  const [filter, setFilter] = useState('all'); // all | python | typescript
  const s = STATUS_STYLES[status] || STATUS_STYLES.idle;

  const totalStars = agents.reduce((sum, a) => sum + a.stars, 0);
  const activeCount = agents.filter(
    (a) => a.pushedAt && (Date.now() - new Date(a.pushedAt).getTime()) < 7 * 86400000,
  ).length;

  const filtered = filter === 'all'
    ? agents
    : agents.filter((a) => a.language?.toLowerCase() === filter);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.02] backdrop-blur-sm overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200/60 dark:border-white/[0.06]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="typo-subhead text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="3" y="5" width="10" height="8" rx="2" strokeWidth={1.5} />
              <circle cx="6" cy="9" r="1" fill="currentColor" />
              <circle cx="10" cy="9" r="1" fill="currentColor" />
              <path d="M5 3V1M11 3V1" strokeWidth={1.5} strokeLinecap="round" />
              <line x1="1" y1="5" x2="3" y2="5" strokeWidth={1.5} />
              <line x1="13" y1="5" x2="15" y2="5" strokeWidth={1.5} />
            </svg>
            AI Agent Ecosystem
          </h2>
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-white/[0.05] ${s.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
              {s.label}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          {lastFetch && <span>Updated <span className="text-slate-300">{timeAgo(lastFetch)}</span></span>}
          {lastFetch && <span className="text-slate-700">·</span>}
          <span><span className="text-slate-300">{agents.length}</span> frameworks tracked</span>
        </div>
      </div>

      {/* Stats row */}
      {agents.length > 0 && (
        <div className="px-4 py-3 grid grid-cols-3 gap-2 border-b border-slate-200/60 dark:border-white/[0.06]">
          <StatCard
            label="Total Stars"
            value={formatStars(totalStars)}
            icon={<svg className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>}
          />
          <StatCard
            label="Active (7d)"
            value={`${activeCount}/${agents.length}`}
            icon={<svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
          />
          <StatCard
            label="With Releases"
            value={agents.filter((a) => a.latestRelease).length}
            icon={<svg className="w-3.5 h-3.5 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>}
          />
        </div>
      )}

      {/* Filter tabs */}
      {agents.length > 0 && (
        <div className="px-4 py-2 flex items-center gap-2 border-b border-slate-200/60 dark:border-white/[0.06]">
          {['all', 'python', 'typescript'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2.5 py-1 text-[10px] font-medium rounded-md transition-colors cursor-pointer ${
                filter === f
                  ? 'bg-cyan-500/15 text-cyan-400'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
              }`}
            >
              {f === 'all' ? 'All' : f === 'python' ? 'Python' : 'TypeScript'}
            </button>
          ))}
          <span className="ml-auto text-[10px] text-slate-600">{filtered.length} shown</span>
        </div>
      )}

      {/* Agent list */}
      <div className="p-4 space-y-2 max-h-[600px] overflow-y-auto modern-scroll">
        {status === 'loading' && agents.length === 0 ? (
          <div className="flex items-center justify-center py-8 gap-2 text-slate-500 text-xs">
            <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Fetching agent frameworks from GitHub...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            {agents.length > 0 ? 'No frameworks match this filter' : 'No data available'}
          </div>
        ) : (
          filtered.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              expanded={expandedId === agent.id}
              onToggle={() => setExpandedId(expandedId === agent.id ? null : agent.id)}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between">
        <span className="text-[10px] text-slate-600">
          {agents.length} frameworks · GitHub API
        </span>
        <button
          onClick={refresh}
          disabled={status === 'loading'}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-medium transition-all cursor-pointer ${
            status === 'loading'
              ? 'text-cyan-400 animate-pulse cursor-wait'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
          }`}
        >
          <svg className={`w-3 h-3 ${status === 'loading' ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {status === 'loading' ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>
    </div>
  );
});
