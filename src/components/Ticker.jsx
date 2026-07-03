export function Ticker({ items }) {
  if (!items || items.length === 0) return null;
  const doubled = [...items, ...items, ...items];
  return (
    <div className="glass bg-white/50 dark:bg-slate-900/40 border-b border-slate-200/40 dark:border-slate-800/30 overflow-hidden whitespace-nowrap ticker-fade">
      <div className="inline-flex animate-ticker">
        {doubled.map((item, i) => (
          <div
            key={i}
            className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 border-r border-slate-200/60 dark:border-white/[0.06]"
          >
            <span className="typo-data text-[11px] sm:text-xs text-slate-700 dark:text-slate-300">{item.symbol}</span>
            <span className="typo-caption text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">{item.name}</span>
            <span className={`typo-data-sm text-[11px] sm:text-xs ${item.positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
              {item.change}
            </span>
            <span className="text-slate-300 dark:text-slate-700 mx-2">•</span>
          </div>
        ))}
      </div>
    </div>
  );
}
