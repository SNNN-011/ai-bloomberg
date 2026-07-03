import { memo } from 'react';

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const Stats = memo(function Stats({ newsCount, lastUpdated, refreshCountdown, onRefresh, loading }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5 mb-3">
      {[
        { label: 'Articles', value: newsCount, color: 'text-cyan-600 dark:text-cyan-400', gradient: 'from-cyan-500/10 to-blue-500/5 dark:from-cyan-500/10 dark:to-blue-500/5' },
        { label: 'Sources', value: 'Live', color: 'text-emerald-600 dark:text-emerald-400', gradient: 'from-emerald-500/10 to-teal-500/5 dark:from-emerald-500/10 dark:to-teal-500/5' },
        { label: 'Updated', value: lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), color: 'text-amber-600 dark:text-amber-400', gradient: 'from-amber-500/10 to-orange-500/5 dark:from-amber-500/10 dark:to-orange-500/5' },
        { label: 'Next Refresh', value: formatCountdown(refreshCountdown), color: 'text-purple-600 dark:text-purple-400', gradient: 'from-purple-500/10 to-violet-500/5 dark:from-purple-500/10 dark:to-violet-500/5' },
      ].map((stat, i) => (
        <div key={i} className={`glass-card bg-gradient-to-br ${stat.gradient} border border-slate-200/60 dark:border-white/[0.06] rounded-lg p-2`}>
          <p className="typo-label text-[8px] text-slate-500">{stat.label}</p>
          <p className={`typo-data text-sm ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
      <button
        onClick={onRefresh}
        disabled={loading}
        className="glass-card bg-gradient-to-br from-cyan-500/5 to-blue-500/5 dark:from-cyan-500/10 dark:to-blue-500/5 border border-slate-200/60 dark:border-white/[0.06] rounded-lg p-2 flex flex-col items-center justify-center hover:border-cyan-500/40 transition-colors disabled:opacity-50"
      >
        <svg className={`w-4 h-4 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span className="text-[8px] text-slate-500 mt-0.5">{loading ? 'Loading...' : 'Refresh'}</span>
      </button>
    </div>
  );
});
