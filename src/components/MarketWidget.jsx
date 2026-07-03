function formatPrice(n) {
  if (!n) return '$0';
  if (n >= 1_000_000_000_000) return `$${(n / 1_000_000_000_000).toFixed(2)}T`;
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 0.001) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

function formatChange(pct) {
  if (pct === undefined || pct === null) return '--';
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

function formatVolume(n) {
  if (!n) return '--';
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}

function ChangeBadge({ value }) {
  const isPositive = value >= 0;
  return (
    <span className={`text-[10px] font-semibold px-1 py-0.5 rounded ${
      isPositive
        ? 'text-emerald-400 bg-emerald-500/10'
        : 'text-red-400 bg-red-500/10'
    }`}>
      {formatChange(value)}
    </span>
  );
}

function MiniSparkline({ positive }) {
  const color = positive ? '#34d399' : '#f87171';
  const points = positive
    ? 'M0,12 L4,10 L8,11 L12,8 L16,9 L20,6 L24,7 L28,4 L32,5 L36,2'
    : 'M0,4 L4,5 L8,3 L12,6 L16,5 L20,8 L24,7 L28,10 L32,9 L36,12';
  return (
    <svg className="w-10 h-4 shrink-0" viewBox="0 0 36 16" fill="none">
      <path d={points} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MarketRow({ item }) {
  const isPositive = item.change24h >= 0;
  const href = item.type === 'crypto'
    ? `https://www.coingecko.com/en/coins/${item.id}`
    : `https://finance.yahoo.com/quote/${item.symbol}/`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-800/50 transition-colors group"
    >
      <MiniSparkline positive={isPositive} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-200 shrink-0 group-hover:text-cyan-400 transition-colors">{item.symbol}</span>
          <span className="text-[9px] text-slate-500 truncate">{item.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-400">{formatPrice(item.price)}</span>
          {item.volume > 0 && (
            <span className="text-[9px] text-slate-600">Vol {formatVolume(item.volume)}</span>
          )}
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <ChangeBadge value={item.change24h} />
        <svg className="w-3 h-3 text-slate-600 group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
      </div>
    </a>
  );
}

export function MarketWidget({ crypto, stocks, status }) {
  return (
    <div className="glass-card bg-white/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/[0.06] rounded-xl overflow-hidden glass-highlight">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-amber-500 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          <h3 className="typo-subhead text-sm text-slate-700 dark:text-slate-300">Markets</h3>
        </div>
        {status === 'loading' && (
          <span className="text-[10px] text-cyan-400 animate-pulse">SYNC</span>
        )}
      </div>

      {/* Crypto */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center gap-1.5 mb-1">
          <span className="text-[10px] font-semibold text-amber-500 dark:text-amber-400 uppercase tracking-wider">Crypto</span>
        </div>
      </div>
      {crypto.length === 0 ? (
        <div className="px-4 pb-2 text-[10px] text-slate-500">
          {status === 'loading' ? 'Fetching prices...' : 'No data'}
        </div>
      ) : (
        <div className="pb-2">
          {crypto.map(c => <MarketRow key={c.id} item={c} />)}
        </div>
      )}

      {/* Stocks */}
      <div className="px-4 pt-2 pb-1 border-t border-slate-100/60 dark:border-white/[0.04]">
        <div className="flex items-center gap-1.5 mb-1">
          <span className="text-[10px] font-semibold text-cyan-500 dark:text-cyan-400 uppercase tracking-wider">AI Stocks</span>
        </div>
      </div>
      {stocks.length === 0 ? (
        <div className="px-4 pb-2 text-[10px] text-slate-500">
          {status === 'loading' ? 'Fetching quotes...' : 'No data'}
        </div>
      ) : (
        <div className="pb-2">
          {stocks.map(s => <MarketRow key={s.symbol} item={s} />)}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-100/60 dark:border-white/[0.04] text-[9px] typo-caption text-slate-500 flex items-center justify-between">
        <span>CoinGecko · Yahoo Finance</span>
        <span>5m refresh</span>
      </div>
    </div>
  );
}
