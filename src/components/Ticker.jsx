/**
 * Ticker — scrolling market ticker with real-time crypto prices + AI stock sentiment.
 * Displays BTC, ETH, SOL, etc. with live 24h change percentages.
 * Stocks show news-derived sentiment scores.
 * Shows LIVE indicator with pulse + seconds-ago counter.
 */
import { memo, useState, useEffect, useRef, useMemo } from 'react';

export const Ticker = memo(function Ticker({ items, status, lastUpdate }) {
  const [secondsAgo, setSecondsAgo] = useState(0);
  const prevPrices = useRef({});
  const [flashes, setFlashes] = useState({});

  // Seconds-ago counter
  useEffect(() => {
    if (!lastUpdate) return;
    const tick = () => setSecondsAgo(Math.floor((Date.now() - lastUpdate) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lastUpdate]);

  // Flash on price change
  useEffect(() => {
    if (!items || items.length === 0) return;
    const newFlashes = {};
    for (const item of items) {
      if (item.type === 'separator') continue;
      const prev = prevPrices.current[item.symbol];
      if (prev !== undefined && prev !== item.price) {
        newFlashes[item.symbol] = item.positive ? 'flash-green' : 'flash-red';
      }
      prevPrices.current[item.symbol] = item.price;
    }
    if (Object.keys(newFlashes).length > 0) {
      setFlashes(newFlashes);
      const t = setTimeout(() => setFlashes({}), 800);
      return () => clearTimeout(t);
    }
  }, [items]);

  // Memoize tripled array for seamless CSS animation loop
  const doubled = useMemo(() => items && items.length > 0 ? [...items, ...items, ...items] : [], [items]);

  if (!items || items.length === 0) return null;

  return (
    <div className="glass bg-white/50 dark:bg-slate-900/40 border-b border-slate-200/40 dark:border-slate-800/30 overflow-hidden whitespace-nowrap ticker-fade relative">
      {/* Live indicator + seconds ago */}
      {status === 'live' && (
        <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center pl-2 pr-3 gap-1.5 bg-gradient-to-r from-emerald-500/10 to-transparent">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="typo-data-sm text-[9px] text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
            {secondsAgo < 60 ? `${secondsAgo}s` : `${Math.floor(secondsAgo / 60)}m`}
          </span>
        </div>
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
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 border-r border-slate-200/40 dark:border-white/[0.04] hover:bg-slate-100/40 dark:hover:bg-white/[0.03] transition-colors cursor-default ${flashes[item.symbol] || ''}`}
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
});
