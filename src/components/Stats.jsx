function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function Stats({ newsCount, lastUpdated, refreshCountdown, onRefresh, loading }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5 mb-3">
      {[
        { label: 'Articles', value: newsCount, color: 'text-cyan-600 dark:text-cyan-400' },
        { label: 'Sources', value: 'Live', color: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Updated', value: lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), color: 'text-amber-600 dark:text-amber-400' },
        { label: 'Next Refresh', value: formatCountdown(refreshCountdown), color: 'text-purple-600 dark:text-purple-400' },
      ].map((stat, i) => (
        <div key={i} className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-2">
          <p className="text-[8px] text-slate-500 uppercase tracking-wider">{stat.label}</p>
          <p className={`text-sm font-semibold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
      <button
        onClick={onRefresh}
        disabled={loading}
        className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-2 flex flex-col items-center justify-center hover:border-cyan-500/40 transition-colors disabled:opacity-50"
      >
        <svg className={`w-4 h-4 text-cyan-600 dark:text-cyan-400 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span className="text-[8px] text-slate-500 mt-0.5">{loading ? 'Loading...' : 'Refresh'}</span>
      </button>
    </div>
  );
}
