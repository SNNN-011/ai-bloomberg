/**
 * Ticker — scrolling market ticker with real-time crypto prices + AI stock sentiment.
 * Displays BTC, ETH, SOL, etc. with live 24h change percentages.
 * Stocks show news-derived sentiment scores.
 */
export function Ticker({ items, status }) {
  if (!items || items.length === 0) return null;
  const doubled = [...items, ...items, ...items];

  return (
    <div className="glass bg-white/50 dark:bg-slate-900/40 border-b border-slate-200/40 dark:border-slate-800/30 overflow-hidden whitespace-nowrap ticker-fade relative">
      {/* Live indicator */}
      {status === 'live' && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500/60 z-10" />
      )}
      <div className="inline-flex animate-ticker">
        {doubled.map((item, i) => {
          if (item.type === 'separator') {
            return (
              <div key={i} className="inline-flex items-center px-2 sm:px-3 py-2">
                <span className="text-slate-300 dark:text-slate-700 text-xs">│</span>
              </div>
            );
          }
          return (
            <div
              key={i}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 border-r border-slate-200/40 dark:border-white/[0.04] hover:bg-slate-100/40 dark:hover:bg-white/[0.03] transition-colors cursor-default"
            >
              {/* Symbol */}
              <span className="typo-data text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200">
                {item.symbol}
              </span>
              {/* Price (crypto only) */}
              {item.price && (
                <span className="typo-data-sm text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                  {item.price}
                </span>
              )}
              {/* Change % */}
              <span className={`typo-data-sm text-[10px] sm:text-[11px] font-semibold ${
                item.positive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {item.change}
              </span>
              {/* Type badge */}
              {item.type === 'stock' && (
                <span className="text-[8px] text-slate-400 dark:text-slate-600 uppercase">
                  AI
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
