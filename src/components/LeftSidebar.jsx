import { useMarketData } from '../hooks/useMarketData';
import { useWeb3Trending } from '../hooks/useWeb3Trending';
import { Web3TrendingSection } from './Web3Trending';
import { computeStats } from '../utils/extractData';
import { AlertPanel } from './AlertPanel';
import { useMemo, useState, useEffect } from 'react';

// ── Formatters ──────────────────────────────────────────────────────────────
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

function timeSince(ts) {
  if (!ts) return '--:--';
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 5) return 'just now';
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  return `${Math.floor(secs / 3600)}h ago`;
}

// ── Company logo helper ────────────────────────────────────────────────────
const COMPANY_LOGOS = {
  'MSFT': 'MS', 'GOOGL': 'GO', 'GOOG': 'GO', 'AAPL': 'AP', 'AMZN': 'AZ',
  'META': 'ME', 'NVDA': 'NV', 'TSLA': 'TS', 'AMD': 'AM', 'INTC': 'IN',
  'CRM': 'CR', 'ORCL': 'OR', 'IBM': 'IB', 'NFLX': 'NF', 'BIDU': 'BI',
  'PLTR': 'PL', 'AI': 'AI', 'SNOW': 'SN', 'MDB': 'MD', 'NET': 'NE',
};

const COMPANY_COLORS = {
  'MSFT': 'from-blue-500 to-blue-600',
  'GOOGL': 'from-red-500 to-yellow-500',
  'GOOG': 'from-red-500 to-yellow-500',
  'AAPL': 'from-slate-400 to-slate-600',
  'AMZN': 'from-amber-500 to-orange-600',
  'META': 'from-blue-600 to-indigo-600',
  'NVDA': 'from-green-500 to-emerald-600',
  'TSLA': 'from-red-500 to-red-700',
  'AMD': 'from-cyan-500 to-blue-600',
  'INTC': 'from-blue-400 to-blue-600',
  'CRM': 'from-sky-500 to-cyan-600',
  'ORCL': 'from-red-600 to-red-800',
  'PLTR': 'from-teal-500 to-teal-700',
  'AI': 'from-violet-500 to-purple-600',
};

// ── Sub-components ──────────────────────────────────────────────────────────
function MiniChart({ positive }) {
  const color = positive ? '#34d399' : '#f87171';
  const fillColor = positive ? 'rgba(52,211,153,0.12)' : 'rgba(248,113,113,0.12)';
  const d = positive
    ? 'M0,16 L5,14 L10,15 L15,11 L20,12 L25,8 L30,9 L35,5 L40,6 L45,2'
    : 'M0,5 L5,7 L10,4 L15,9 L20,8 L25,12 L30,11 L35,15 L40,14 L45,18';
  const area = positive
    ? `${d} L45,20 L0,20 Z`
    : `${d} L45,20 L0,20 Z`;
  return (
    <svg className="w-12 h-5 shrink-0" viewBox="0 0 45 20" fill="none" preserveAspectRatio="none">
      <path d={area} fill={fillColor} />
      <path d={d} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function MarketRow({ item, flashed }) {
  const isPos = item.change24h >= 0;
  const href = item.type === 'crypto'
    ? `https://www.coingecko.com/en/coins/${item.id}`
    : `https://finance.yahoo.com/quote/${item.symbol}/`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group
        bg-white/[0.03] hover:bg-white/[0.06] border border-transparent hover:border-white/[0.08]
        ${flashed ? 'animate-flash bg-cyan-500/10' : ''}`}>
      <MiniChart positive={isPos} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition-colors shrink-0">{item.symbol}</span>
          <span className="text-[10px] text-slate-500 truncate">{item.name}</span>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {item.price > 0 && <span className="text-[11px] font-mono text-slate-400">{formatPrice(item.price)}</span>}
          {item.type === 'stock' && item.mentions > 0 && <span className="text-[10px] text-slate-600">{item.mentions} articles</span>}
          {item.type === 'crypto' && item.volume > 0 && <span className="text-[10px] text-slate-600">Vol {(item.volume / 1e6).toFixed(1)}M</span>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold
          ${isPos ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
          {isPos ? '↑' : '↓'} {formatChange(item.change24h)}
        </span>
      </div>
    </a>
  );
}

// ── Trending Topics (from news) ─────────────────────────────────────────────
function TrendingSection({ topics }) {
  if (!topics || topics.length === 0) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Waiting for news data...</div>
    );
  }
  return (
    <div className="pb-3 px-3 flex flex-wrap gap-2">
      {topics.slice(0, 8).map((item, i) => (
        <span key={i}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-full
            bg-gradient-to-r from-cyan-500/10 to-blue-500/10 text-cyan-300
            border border-cyan-500/20 hover:border-cyan-400/40 hover:from-cyan-500/15 hover:to-blue-500/15
            transition-all duration-200 cursor-default">
          <span className="text-cyan-500/50">#</span>{item.tag}
          <span className="text-[9px] text-cyan-400/50 bg-cyan-500/10 px-1.5 py-0.5 rounded-full">{item.posts}×</span>
        </span>
      ))}
    </div>
  );
}

// ── AI Companies (from news) ────────────────────────────────────────────────
function CompaniesSection({ companies }) {
  if (!companies || companies.length === 0) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Waiting for news data...</div>
    );
  }
  return (
    <div className="pb-3 px-3 space-y-1.5">
      {companies.slice(0, 8).map((c, i) => {
        const sentimentColor = c.sentiment > 0.1
          ? 'text-emerald-400'
          : c.sentiment < -0.1
            ? 'text-red-400'
            : 'text-slate-400';
        const initials = COMPANY_LOGOS[c.symbol] || c.symbol?.slice(0, 2) || '??';
        const gradient = COMPANY_COLORS[c.symbol] || 'from-slate-500 to-slate-700';
        return (
          <a key={i}
            href={`https://finance.yahoo.com/quote/${c.symbol}/`}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 py-2 px-3 rounded-xl transition-all duration-200 group
              bg-white/[0.03] hover:bg-white/[0.06] border border-transparent hover:border-white/[0.08]">
            {/* Company initial badge */}
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 shadow-sm`}>
              <span className="text-[10px] font-bold text-white/90">{initials}</span>
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-xs font-semibold text-slate-200 group-hover:text-cyan-400 transition-colors truncate block">{c.name}</span>
              <div className="text-[10px] text-slate-500 mt-0.5">{c.sector}</div>
            </div>
            <div className="flex flex-col items-end shrink-0">
              <span className={`text-[11px] font-mono font-bold ${sentimentColor}`}>{c.change}</span>
              <span className="text-[10px] text-slate-500">{c.count} articles</span>
            </div>
          </a>
        );
      })}
    </div>
  );
}

// ── Sources (from news) ─────────────────────────────────────────────────────
function SourcesSection({ sources }) {
  if (!sources || sources.length === 0) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Waiting for news data...</div>
    );
  }
  return (
    <div className="pb-3 px-3 flex flex-wrap gap-1.5">
      {sources.slice(0, 12).map(src => (
        <span key={src.name}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded-lg
            bg-white/[0.04] text-slate-400 border border-white/[0.06]
            hover:bg-white/[0.06] hover:border-white/[0.1] transition-all duration-200">
          {src.name}
          <span className="text-slate-500 text-[10px] bg-white/[0.05] px-1.5 py-0.5 rounded-md">{src.count}</span>
        </span>
      ))}
    </div>
  );
}

// ── DeFi TVL by Chain ──────────────────────────────────────────────────────
function formatTVL(n) {
  if (!n) return '$0';
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(0)}M`;
  return `$${(n / 1e3).toFixed(0)}K`;
}

const CHAIN_COLORS = {
  'Ethereum': 'from-blue-500 to-indigo-500',
  'Solana': 'from-purple-500 to-violet-600',
  'BSC': 'from-amber-500 to-yellow-600',
  'Arbitrum': 'from-sky-500 to-blue-600',
  'Avalanche': 'from-red-500 to-red-700',
  'Polygon': 'from-violet-500 to-purple-700',
  'Base': 'from-blue-600 to-blue-800',
  'Optimism': 'from-red-500 to-pink-600',
};

function DeFiTVLSection({ defiTvl }) {
  if (!defiTvl || !defiTvl.chains || defiTvl.chains.length === 0) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Loading DeFi data...</div>
    );
  }
  const { chains, totalTvl } = defiTvl;
  const maxTvl = chains[0]?.tvl || 1;
  return (
    <div className="pb-3 px-3 space-y-2">
      <div className="flex items-center justify-between mb-1 px-1">
        <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">Total DeFi TVL</span>
        <span className="text-xs text-cyan-400 font-bold font-mono">{formatTVL(totalTvl)}</span>
      </div>
      {chains.slice(0, 8).map((chain) => {
        const pct = (chain.tvl / maxTvl) * 100;
        const gradient = CHAIN_COLORS[chain.name] || 'from-cyan-500 to-blue-500';
        return (
          <div key={chain.name}
            className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.05] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-300 font-semibold">{chain.name}</span>
              <span className="text-[11px] text-slate-400 font-mono">{formatTVL(chain.tvl)}</span>
            </div>
            <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${gradient} rounded-full transition-all duration-700`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Gas Fees Widget ────────────────────────────────────────────────────────
function GasSection({ gasPrices }) {
  if (!gasPrices) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Loading gas data...</div>
    );
  }

  const chain = gasPrices.eth || gasPrices.polygon;
  const chainLabel = gasPrices.eth ? 'Ethereum' : 'Polygon';
  if (!chain) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Gas data unavailable</div>
    );
  }

  const tiers = [
    { label: 'Standard', value: chain.standard, icon: '🐢', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Fast', value: chain.fast, icon: '⚡', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
    { label: 'Rapid', value: chain.rapid, icon: '🚀', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
  ];

  return (
    <div className="pb-3 px-3">
      <div className="flex items-center gap-1.5 mb-2.5 px-1">
        <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">{chainLabel}</span>
        <span className="text-[10px] text-slate-600">Gwei</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {tiers.map((t) => (
          <div key={t.label} className={`${t.bg} border rounded-xl px-2.5 py-2.5 text-center transition-all duration-200 hover:scale-[1.02]`}>
            <div className="text-[10px] text-slate-500 mb-1">{t.icon} {t.label}</div>
            <div className={`text-sm font-bold font-mono ${t.color}`}>{t.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Forex Section ──────────────────────────────────────────────────────────
function ForexSection({ forex }) {
  if (!forex) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Loading forex data...</div>
    );
  }
  const rate = forex.rate;
  const formatted = rate >= 1000
    ? `Rp ${rate.toLocaleString('id-ID', { maximumFractionDigits: 0 })}`
    : `Rp ${rate.toFixed(2)}`;
  return (
    <div className="pb-3 px-3">
      <div className="flex items-center justify-between bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 rounded-xl px-4 py-3">
        <div>
          <div className="text-[10px] text-slate-500 font-medium uppercase tracking-wide mb-0.5">USD / IDR</div>
          <div className="text-base font-bold font-mono text-cyan-300">{formatted}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-slate-500">Indonesian Rupiah</div>
          {forex.lastUpdate && (
            <div className="text-[9px] text-slate-600 mt-0.5">Updated: {forex.lastUpdate.split(' ').slice(0, 4).join(' ')}</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Modern section wrapper ──────────────────────────────────────────────────
function Section({ label, color, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  const colors = {
    amber: 'text-amber-400 bg-amber-500/10',
    cyan: 'text-cyan-400 bg-cyan-500/10',
    purple: 'text-purple-400 bg-purple-500/10',
    emerald: 'text-emerald-400 bg-emerald-500/10',
  };
  const labelColors = {
    amber: 'text-amber-400',
    cyan: 'text-cyan-400',
    purple: 'text-purple-400',
    emerald: 'text-emerald-400',
  };
  return (
    <div className="border-t border-white/[0.04]">
      <button onClick={() => setOpen(!open)}
        className="w-full px-4 pt-3 pb-2 flex items-center gap-2 hover:bg-white/[0.02] transition-colors cursor-pointer">
        <span className={`w-1.5 h-1.5 rounded-full ${colors[color] || 'text-slate-400 bg-slate-500/10'}`} />
        <span className={`${labelColors[color] || 'text-slate-400'} font-semibold text-[11px] uppercase tracking-wider`}>{label}</span>
        <svg className={`w-3 h-3 text-slate-600 ml-auto transition-transform duration-200 ${open ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
      {open && children}
    </div>
  );
}

/**
 * LeftSidebarContent — the inner sidebar widgets, reusable in both
 * the fixed desktop sidebar and the mobile drawer.
 */
export function LeftSidebarContent({ newsItems, alerts }) {
  const { crypto, stocks, defiTvl, gasPrices, forex, status, lastFetch, isRefreshing, refresh } = useMarketData(newsItems);
  const { tokens: trendingTokens, protocols: trendingProtocols } = useWeb3Trending();

  const stats = useMemo(() => {
    if (!newsItems || newsItems.length === 0) return null;
    return computeStats(newsItems);
  }, [newsItems]);

  const [_tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 30000); return () => clearInterval(id); }, []);

  const statusMap = {
    live: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'Live', bg: 'bg-emerald-500/10' },
    loading: { dot: 'bg-cyan-400 animate-pulse', text: 'text-cyan-400', label: 'Syncing', bg: 'bg-cyan-500/10' },
    stale: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'Stale', bg: 'bg-amber-500/10' },
    idle: { dot: 'bg-slate-500', text: 'text-slate-500', label: 'Idle', bg: 'bg-slate-500/10' },
  };
  const s = statusMap[status] || statusMap.idle;

  return (
    <>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-100 tracking-tight">Markets</h2>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ${s.bg} ${s.text} border border-white/[0.06]`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-cyan-400 animate-pulse' : s.dot}`} />
            {isRefreshing ? 'Refreshing' : s.label}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span>Updated <span className="text-slate-300">{timeSince(lastFetch)}</span></span>
          <span className="text-slate-700">·</span>
          <span><span className="text-slate-300">{newsItems?.length || 0}</span> articles</span>
        </div>
        <button onClick={refresh} disabled={isRefreshing}
          className={`mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer border ${
            isRefreshing
              ? 'bg-cyan-500/10 text-cyan-400 animate-pulse cursor-wait border-cyan-500/20'
              : 'bg-white/[0.04] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200 border-white/[0.06] hover:border-white/[0.1]'
          }`}>
          <svg className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto modern-scroll space-y-0.5">
        {/* CRYPTO */}
        <Section label="Crypto" color="amber">
          {crypto.length === 0 ? (
            <div className="px-3 pb-3 text-[11px] text-slate-500">
              {status === 'loading' ? 'Fetching prices...' : 'No data available'}
            </div>
          ) : (
            <div className="pb-2 px-2 space-y-1">
              {crypto.map(c => <MarketRow key={c.id} item={c} flashed={isRefreshing} />)}
            </div>
          )}
        </Section>

        {/* DEFI TVL */}
        <Section label="DeFi TVL" color="emerald">
          <DeFiTVLSection defiTvl={defiTvl} />
        </Section>

        {/* WEB3 TRENDING */}
        <Section label="Web3 Trending" color="amber" defaultOpen={false}>
          <Web3TrendingSection tokens={trendingTokens} protocols={trendingProtocols} />
        </Section>

        {/* GAS FEES */}
        <Section label="Gas Fees" color="amber" defaultOpen={false}>
          <GasSection gasPrices={gasPrices} />
        </Section>

        {/* FOREX */}
        <Section label="Forex" color="cyan" defaultOpen={false}>
          <ForexSection forex={forex} />
        </Section>

        {/* AI STOCKS · SENTIMENT */}
        <Section label="AI Stocks" color="cyan">
          {stocks.length === 0 ? (
            <div className="px-3 pb-3 text-[11px] text-slate-500">
              {newsItems?.length > 0 ? 'No mentions found' : 'Loading news...'}
            </div>
          ) : (
            <div className="pb-2 px-2 space-y-1">
              {stocks.map(s => <MarketRow key={s.symbol} item={s} flashed={false} />)}
            </div>
          )}
        </Section>

        {/* TRENDING TOPICS */}
        <Section label="Trending" color="cyan">
          <TrendingSection topics={stats?.topics} />
        </Section>

        {/* AI COMPANIES */}
        <Section label="AI Companies" color="purple">
          <CompaniesSection companies={stats?.companies} />
        </Section>

        {/* SOURCES */}
        <Section label="Sources" color="emerald">
          <SourcesSection sources={stats?.sources} />
        </Section>

        {/* ALERTS */}
        <div className="px-3 py-3">
          <AlertPanel
            alerts={alerts?.alerts || []}
            triggered={alerts?.triggered || []}
            addAlert={alerts?.addAlert}
            removeAlert={alerts?.removeAlert}
            toggleAlert={alerts?.toggleAlert}
            clearTriggered={alerts?.clearTriggered}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-white/[0.06] text-[10px] text-slate-600 flex items-center justify-between shrink-0">
        <span>{crypto.length + stocks.length} market items</span>
        <span className="text-slate-700">{newsItems?.length || 0} articles</span>
      </div>
    </>
  );
}

// ── Main Left Sidebar (desktop) ──────────────────────────────────────────
export function LeftSidebar({ newsItems, alerts }) {
  return (
    <aside style={{position:'fixed',top:0,left:0,width:280,height:'100vh',zIndex:50}} className="hidden lg:flex flex-col border-r border-white/[0.06] bg-slate-950/95 dark:bg-slate-950/90 text-[12px] leading-relaxed">
      <LeftSidebarContent newsItems={newsItems} alerts={alerts} />
    </aside>
  );
}
