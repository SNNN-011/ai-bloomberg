import { memo } from 'react';

export const SentimentBar = memo(function SentimentBar({ sentiment }) {
  if (!sentiment || sentiment.total === 0) return null;

  const { positive, negative, neutral, total, label } = sentiment;
  const posPct = Math.round((positive / total) * 100);
  const negPct = Math.round((negative / total) * 100);
  const neuPct = 100 - posPct - negPct;

  const labelColors = {
    positive: 'text-emerald-600 dark:text-emerald-400',
    negative: 'text-red-500 dark:text-red-400',
    neutral: 'text-slate-500 dark:text-slate-400',
  };

  const labelEmoji = {
    positive: '🟢',
    negative: '🔴',
    neutral: '⚪',
  };

  return (
    <div className="glass-card bg-white/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/[0.06] rounded-xl p-4 glass-highlight">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-500 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="typo-subhead text-sm text-slate-700 dark:text-slate-300">Market Sentiment</h3>
        </div>
        <span className={`typo-data-sm text-xs ${labelColors[label]}`}>
          {labelEmoji[label]} {label.charAt(0).toUpperCase() + label.slice(1)}
        </span>
      </div>

      {/* Sentiment bar */}
      <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800 mb-3">
        {posPct > 0 && (
          <div className="bg-emerald-500 transition-[width] duration-500" style={{ width: `${posPct}%` }} />
        )}
        {neuPct > 0 && (
          <div className="bg-slate-400 dark:bg-slate-600 transition-[width] duration-500" style={{ width: `${neuPct}%` }} />
        )}
        {negPct > 0 && (
          <div className="bg-red-500 transition-[width] duration-500" style={{ width: `${negPct}%` }} />
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-emerald-500 rounded-full" />
            <span className="typo-caption text-slate-600 dark:text-slate-400">Positive</span>
            <span className="typo-data text-emerald-600 dark:text-emerald-400">{positive}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-slate-400 dark:bg-slate-600 rounded-full" />
            <span className="typo-caption text-slate-600 dark:text-slate-400">Neutral</span>
            <span className="typo-data text-slate-600 dark:text-slate-400">{neutral}</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-red-500 rounded-full" />
            <span className="typo-caption text-slate-600 dark:text-slate-400">Negative</span>
            <span className="typo-data text-red-500 dark:text-red-400">{negative}</span>
          </span>
        </div>
        <span className="typo-caption text-slate-500">{total} articles</span>
      </div>
    </div>
  );
});
