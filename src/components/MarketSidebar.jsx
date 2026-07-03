import { useMarketData } from '../hooks/useMarketData';

function formatPrice(n) {
  if (!n) return '$0';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (n >= 0.001) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

function formatChange(pct) {
  if (pct === undefined || pct === null) return '--';
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
}

function ChangeBadge({ value }) {
  const isPos = value >= 0;
  return (
    <span className={`text-[10px] font-semibold ${isPos ? 'text-emerald-400' : 'text-red-400'}`}>
      {formatChange(value)}
    </span>
  );
}

function MiniSpark({ positive }) {
  const color = positive ? '#34d399' : '#f87171';
  const d = positive
    ? 'M0,12 L4,10 L8,11 L12,8 L16,9 L20,6 L24,7 L28,4 L32,5 L36,2'
    : 'M0,4 L4,5 L8,3 L12,6 L16,5 L20,8 L24,7 L28,10 L32,9 L36,12';
  return (
    <svg className="w-9 h-3.5 shrink-0" viewBox="0 0 36 14" fill="none">
      <path d={d} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MarketRow({ item, flashed }) {
  const isPos = item.change24h >= 0;
  const href = item.type === 'crypto'
    ? `https://www.coingecko.com/en/coins/${item.id}`
    : `https://finance.yahoo.com/quote/${item.symbol}/`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-2 px-3 py-1.5 hover:bg-slate-800/60 transition-colors group ${flashed ? 'animate-flash bg-cyan-500/10' : ''}`}
    >
      <MiniSpark positive={isPos} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-200 group-hover:text-cyan-400 transition-colors shrink-0">{item.symbol}</span>
          <span className="text-[9px] text-slate-500 truncate">{item.name}</span>
        </div>
        <div className="flex items-center gap-2">
          {item.price > 0 && <span className="text-[10px] text-slate-400">{formatPrice(item.price)}</span>}
          {item.type === 'stock' && item.mentions > 0 && <span className="text-[9px] text-slate-600">{item.mentions} articles</span>}
          {item.type === 'crypto' && item.volume > 0 && <span className="text-[9px] text-slate-600">Vol {(item.volume / 1e6).toFixed(1)}M</span>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <ChangeBadge value={item.change24h} />
        <svg className="w-2.5 h-2.5 text-slate-700 group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
      </div>
    </a>
  );
}

function timeSince(ts) {
  if (!ts) return '--:--';
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 5) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

export function MarketSidebar({ newsItems }) {
  const { crypto, stocks, status, lastFetch, isRefreshing, refresh } = useMarketData(newsItems);

  const statusMap = {
    live: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'LIVE' },
    loading: { dot: 'bg-cyan-400 animate-pulse', text: 'text-cyan-400', label: 'SYNC' },
    stale: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'STALE' },
    idle: { dot: 'bg-slate-500', text: 'text-slate-500', label: 'IDLE' },
  };
  const s = statusMap[status] || statusMap.idle;

  return (
    <aside className="hidden lg:flex flex-col w-[260px] fixed top-0 left-0 h-screen z-40 border-r border-slate-800 bg-black/95 font-mono text-[12px] leading-relaxed">
      {/* Header */}
      <div className="px-3 pt-4 pb-3 border-b border-slate-800/80">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-slate-600">┌─</span>
            <span className="text-amber-400 font-semibold tracking-wider">MARKETS</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-cyan-400 animate-pulse' : s.dot}`} />
            <span className={`text-[10px] font-semibold tracking-wider ${isRefreshing ? 'text-cyan-400' : s.text}`}>
              {isRefreshing ? 'REFRESH' : s.label}
            </span>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 space-y-0.5">
          <div>
            <span className="text-slate-600">│ </span>
            Updated: <span className="text-slate-300">{timeSince(lastFetch)}</span>
          </div>
          <div className="text-slate-600">└──────────────────────────</div>
        </div>
        <button
          onClick={refresh}
          disabled={isRefreshing}
          className={`mt-2 w-full text-[10px] text-left transition-colors ${isRefreshing ? 'text-cyan-400 animate-pulse cursor-wait' : 'text-slate-500 hover:text-amber-400 cursor-pointer'}`}
        >
          {isRefreshing ? '$ refreshing...' : '$ refresh --now'}
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto terminal-scroll">
        {/* Crypto */}
        <div className="px-3 pt-3 pb-1">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-slate-600">├─</span>
            <span className="text-amber-400 font-semibold tracking-wider text-[10px]">CRYPTO</span>
          </div>
        </div>
        {crypto.length === 0 ? (
          <div className="px-3 pb-3 text-[10px] text-slate-600">
            {status === 'loading' ? '$ fetching prices...' : '$ no data'}
          </div>
        ) : (
          <div className="pb-2">
            {crypto.map(c => <MarketRow key={c.id} item={c} flashed={isRefreshing} />)}
          </div>
        )}

        {/* Stocks */}
        <div className="px-3 pt-2 pb-1 border-t border-slate-800/50">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-slate-600">├─</span>
            <span className="text-cyan-400 font-semibold tracking-wider text-[10px]">AI STOCKS · SENTIMENT</span>
          </div>
        </div>
        {stocks.length === 0 ? (
          <div className="px-3 pb-3 text-[10px] text-slate-600">
            {newsItems?.length > 0 ? '$ no mentions found' : '$ loading news...'}
          </div>
        ) : (
          <div className="pb-2">
            {stocks.map(s => <MarketRow key={s.symbol} item={s} flashed={false} />)}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-3 py-2 border-t border-slate-800/80 text-[9px] text-slate-600 flex items-center justify-between">
        <span>{crypto.length + stocks.length} items</span>
        <span className="text-slate-700">CoinGecko · News</span>
      </div>
    </aside>
  );
}
