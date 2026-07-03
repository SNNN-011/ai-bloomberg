import { useState } from 'react';
import { useArenaLeaderboard } from '../hooks/useArenaLeaderboard';

const TAB_COLORS = {
  Agent: 'text-purple-500 border-purple-500',
  Text: 'text-cyan-500 border-cyan-500',
  WebDev: 'text-emerald-500 border-emerald-500',
  Vision: 'text-amber-500 border-amber-500',
};

const COMPANY_COLORS = {
  Anthropic: 'text-orange-400',
  OpenAI: 'text-emerald-400',
  Google: 'text-blue-400',
  Meta: 'text-cyan-400',
  Mistral: 'text-yellow-400',
  xAI: 'text-red-400',
  DeepSeek: 'text-violet-400',
  ByteDance: 'text-pink-400',
  GLM: 'text-teal-400',
  Qwen: 'text-indigo-400',
  Cohere: 'text-rose-400',
  Microsoft: 'text-sky-400',
};

function RankBadge({ rank }) {
  const colors = {
    1: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40',
    2: 'bg-slate-400/20 text-slate-300 border-slate-400/40',
    3: 'bg-amber-700/20 text-amber-500 border-amber-700/40',
  };
  return (
    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold border ${colors[rank] || 'bg-slate-700/30 text-slate-500 border-slate-600/30'}`}>
      {rank}
    </span>
  );
}

function ScoreBar({ score, maxScore }) {
  // Extract numeric value from score string
  const num = parseFloat(score);
  const pct = maxScore > 0 ? (num / maxScore) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 w-20 text-right">{score}</span>
      <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden max-w-[80px]">
        <div
          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-[width] duration-500"
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function ModelComparison() {
  const { data, loading, error, lastUpdated, refetch } = useArenaLeaderboard();
  const [activeTab, setActiveTab] = useState('Text');

  const categories = data ? Object.keys(data) : ['Agent', 'Text', 'WebDev', 'Vision'];
  const currentData = data?.[activeTab] || [];

  // Get max score for bar normalization
  const maxScore = currentData.length > 0
    ? Math.max(...currentData.map(e => parseFloat(e.score) || 0))
    : 0;

  return (
    <div className="glass-card bg-white/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/[0.06] rounded-xl overflow-hidden glass-highlight">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h3 className="typo-subhead text-sm text-slate-700 dark:text-slate-300">Arena Leaderboard</h3>
          <span className="text-[10px] text-slate-500">from arena.ai</span>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[10px] text-slate-500">
              {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={refetch}
            disabled={loading}
            className="text-[10px] px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-400 transition-colors disabled:opacity-50"
          >
            {loading ? '...' : '↻'}
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="px-4 pt-2 flex gap-1 border-b border-slate-200/60 dark:border-white/[0.06]">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveTab(cat)}
            className={`px-3 py-1.5 text-[11px] font-medium rounded-t-lg transition-colors border-b-2 ${
              activeTab === cat
                ? `${TAB_COLORS[cat] || 'text-cyan-500 border-cyan-500'} bg-slate-50 dark:bg-slate-800/50`
                : 'text-slate-500 border-transparent hover:text-slate-400 hover:border-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && !data && (
        <div className="flex items-center justify-center py-8">
          <svg className="w-6 h-6 animate-spin text-cyan-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {/* Error */}
      {error && !data && (
        <div className="px-4 py-6 text-center">
          <p className="text-xs text-red-400">{error}</p>
          <button onClick={refetch} className="mt-2 text-xs text-cyan-500 hover:underline">Retry</button>
        </div>
      )}

      {/* Table */}
      {currentData.length > 0 && (
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-slate-200/60 dark:border-white/[0.06]">
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400 w-10">#</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">Company</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">Model</th>
                <th className="px-3 py-2 text-right font-semibold text-slate-500 dark:text-slate-400">Score</th>
              </tr>
            </thead>
            <tbody>
              {currentData.map((entry, i) => (
                <tr
                  key={`${entry.model}-${i}`}
                  className={`border-b border-slate-100/60 dark:border-white/[0.03] hover:bg-slate-50/60 dark:hover:bg-white/[0.03] transition-colors ${
                    i === 0 ? 'bg-cyan-50/30 dark:bg-cyan-900/10' : ''
                  }`}
                >
                  <td className="px-3 py-2">
                    <RankBadge rank={entry.rank} />
                  </td>
                  <td className={`px-3 py-2 font-medium whitespace-nowrap ${COMPANY_COLORS[entry.company] || 'text-slate-400'}`}>
                    {entry.company}
                  </td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-300 font-mono whitespace-nowrap">
                    {entry.model}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <ScoreBar score={entry.score} maxScore={maxScore} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between">
        <span className="text-[10px] text-slate-500">
          {currentData.length} models • {activeTab} category
        </span>
        <a
          href="https://arena.ai/leaderboard"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-cyan-500 hover:text-cyan-400 transition-colors"
        >
          arena.ai →
        </a>
      </div>
    </div>
  );
}
