export function EmptyState({ message, onRetry }) {
  return (
    <div role="status" className="glass-card bg-white/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/[0.06] rounded-xl p-6 text-center glass-highlight">
      <svg aria-hidden="true" className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium rounded-lg transition-colors">
          Retry
        </button>
      )}
    </div>
  );
}
