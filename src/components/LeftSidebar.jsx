import { useMarketData } from '../hooks/useMarketData';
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

// ── Sub-components ──────────────────────────────────────────────────────────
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
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={`flex items-center gap-2 px-3 py-1.5 hover:bg-slate-800/60 transition-colors group ${flashed ? 'animate-flash bg-cyan-500/10' : ''}`}>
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

// ── Trending Topics (from news) ─────────────────────────────────────────────
function TrendingSection({ topics }) {
  if (!topics || topics.length === 0) {
    return (
      <div className="px-3 pb-3 text-[10px] text-slate-600">$ waiting for news...</div>
    );
  }
  return (
    <div className="pb-2 px-3 space-y-1">
      {topics.slice(0, 8).map((item, i) => (
        <div key={i} className="flex items-center justify-between py-0.5 hover:bg-slate-800/40 px-1 rounded transition-colors">
          <span className="text-[10px] text-cyan-400 font-medium">#{item.tag}</span>
          <span className="text-[9px] text-slate-500">{item.posts}x</span>
        </div>
      ))}
    </div>
  );
}

// ── AI Companies (from news) ────────────────────────────────────────────────
function CompaniesSection({ companies }) {
  if (!companies || companies.length === 0) {
    return (
      <div className="px-3 pb-3 text-[10px] text-slate-600">$ waiting for news...</div>
    );
  }
  return (
    <div className="pb-2 px-3 space-y-0.5">
      {companies.slice(0, 8).map((c, i) => {
        const sentimentColor = c.sentiment > 0.1
          ? 'text-emerald-400'
          : c.sentiment < -0.1
            ? 'text-red-400'
            : 'text-slate-400';
        return (
          <a key={i}
            href={`https://finance.yahoo.com/quote/${c.symbol}/`}
            target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-between py-1 px-1 hover:bg-slate-800/40 rounded transition-colors group">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-200 group-hover:text-cyan-400 transition-colors truncate">{c.name}</span>
              </div>
              <span className="text-[8px] text-slate-600">{c.sector}</span>
            </div>
            <div className="flex flex-col items-end shrink-0 ml-2">
              <span className={`text-[10px] font-semibold ${sentimentColor}`}>{c.change}</span>
              <span className="text-[8px] text-slate-600">{c.count} articles</span>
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
      <div className="px-3 pb-3 text-[10px] text-slate-600">$ waiting for news...</div>
    );
  }
  return (
    <div className="pb-2 px-3 flex flex-wrap gap-1">
      {sources.slice(0, 12).map(src => (
        <span key={src.name} className="px-1.5 py-0.5 text-[9px] bg-slate-800/60 text-slate-400 rounded border border-slate-700/50">
          {src.name}
          <span className="text-slate-600 ml-0.5">({src.count})</span>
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

function DeFiTVLSection({ defiTvl }) {
  if (!defiTvl || !defiTvl.chains || defiTvl.chains.length === 0) {
    return (
      <div className="px-3 pb-3 text-[10px] text-slate-600">$ loading TVL data...</div>
    );
  }
  const { chains, totalTvl } = defiTvl;
  const maxTvl = chains[0]?.tvl || 1;
  return (
    <div className="pb-2 px-3 space-y-1.5">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[9px] text-slate-500">Total DeFi TVL</span>
        <span className="text-[10px] text-cyan-400 font-semibold">{formatTVL(totalTvl)}</span>
      </div>
      {chains.slice(0, 8).map((chain) => {
        const pct = (chain.tvl / maxTvl) * 100;
        return (
          <div key={chain.name} className="space-y-0.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-300 font-medium">{chain.name}</span>
              <span className="text-[10px] text-slate-400">{formatTVL(chain.tvl)}</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-700"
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
      <div className="px-3 pb-3 text-[10px] text-slate-600">$ loading gas...</div>
    );
  }

  const chain = gasPrices.eth || gasPrices.polygon;
  const chainLabel = gasPrices.eth ? 'ETH' : 'POLYGON';
  if (!chain) {
    return (
      <div className="px-3 pb-3 text-[10px] text-slate-600">$ gas data unavailable</div>
    );
  }

  const tiers = [
    { label: '🐢 Standard', value: chain.standard, color: 'text-emerald-400' },
    { label: '⚡ Fast', value: chain.fast, color: 'text-amber-400' },
    { label: '🚀 Rapid', value: chain.rapid, color: 'text-red-400' },
  ];

  return (
    <div className="pb-2 px-3">
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="text-[9px] text-slate-500">{chainLabel} Gas</span>
        <span className="text-[8px] text-slate-600">Gwei</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {tiers.map((t) => (
          <div key={t.label} className="bg-slate-800/50 rounded px-2 py-1.5 text-center">
            <div className="text-[8px] text-slate-500 mb-0.5">{t.label}</div>
            <div className={`text-[11px] font-bold ${t.color}`}>{t.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Collapsible section wrapper ─────────────────────────────────────────────
function Section({ label, color, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  const colors = {
    amber: 'text-amber-400',
    cyan: 'text-cyan-400',
    purple: 'text-purple-400',
    emerald: 'text-emerald-400',
  };
  return (
    <div className="border-t border-white/[0.06]">
      <button onClick={() => setOpen(!open)}
        className="w-full px-3 pt-2 pb-1 flex items-center gap-1.5 hover:bg-slate-800/30 transition-colors cursor-pointer">
        <span className="text-slate-600">{open ? '├─' : '├─'}</span>
        <span className={`${colors[color] || 'text-slate-400'} font-semibold tracking-wider text-[10px]`}>{label}</span>
        <svg className={`w-3 h-3 text-slate-600 ml-auto transition-transform ${open ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
  const { crypto, stocks, defiTvl, gasPrices, status, lastFetch, isRefreshing, refresh } = useMarketData(newsItems);

  const stats = useMemo(() => {
    if (!newsItems || newsItems.length === 0) return null;
    return computeStats(newsItems);
  }, [newsItems]);

  const [tick, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 30000); return () => clearInterval(id); }, []);

  const statusMap = {
    live: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'LIVE' },
    loading: { dot: 'bg-cyan-400 animate-pulse', text: 'text-cyan-400', label: 'SYNC' },
    stale: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'STALE' },
    idle: { dot: 'bg-slate-500', text: 'text-slate-500', label: 'IDLE' },
  };
  const s = statusMap[status] || statusMap.idle;

  return (
    <>
      {/* Header */}
      <div className="px-3 pt-4 pb-3 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-slate-600">┌─</span>
            <span className="text-amber-400 font-semibold tracking-wider">TERMINAL</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${isRefreshing ? 'bg-cyan-400 animate-pulse' : s.dot}`} />
            <span className={`text-[10px] font-semibold tracking-wider ${isRefreshing ? 'text-cyan-400' : s.text}`}>
              {isRefreshing ? 'REFRESH' : s.label}
            </span>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 space-y-0.5">
          <div><span className="text-slate-600">│ </span>Markets: <span className="text-slate-300">{timeSince(lastFetch)}</span></div>
          <div><span className="text-slate-600">│ </span>Articles: <span className="text-slate-300">{newsItems?.length || 0}</span></div>
          <div className="text-slate-600">└──────────────────────────</div>
        </div>
        <button onClick={refresh} disabled={isRefreshing}
          className={`mt-2 w-full text-[10px] text-left transition-colors ${isRefreshing ? 'text-cyan-400 animate-pulse cursor-wait' : 'text-slate-500 hover:text-amber-400 cursor-pointer'}`}>
          {isRefreshing ? '$ refreshing...' : '$ refresh --now'}
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto terminal-scroll">
        {/* CRYPTO */}
        <Section label="CRYPTO" color="amber">
          {crypto.length === 0 ? (
            <div className="px-3 pb-3 text-[10px] text-slate-600">
              {status === 'loading' ? '$ fetching prices...' : '$ no data'}
            </div>
          ) : (
            <div className="pb-2">
              {crypto.map(c => <MarketRow key={c.id} item={c} flashed={isRefreshing} />)}
            </div>
          )}
        </Section>

        {/* DEFI TVL */}
        <Section label="DeFi TVL" color="emerald">
          <DeFiTVLSection defiTvl={defiTvl} />
        </Section>

        {/* GAS FEES */}
        <Section label="GAS FEES" color="amber" defaultOpen={false}>
          <GasSection gasPrices={gasPrices} />
        </Section>

        {/* AI STOCKS · SENTIMENT */}
        <Section label="AI STOCKS · SENTIMENT" color="cyan">
          {stocks.length === 0 ? (
            <div className="px-3 pb-3 text-[10px] text-slate-600">
              {newsItems?.length > 0 ? '$ no mentions found' : '$ loading news...'}
            </div>
          ) : (
            <div className="pb-2">
              {stocks.map(s => <MarketRow key={s.symbol} item={s} flashed={false} />)}
            </div>
          )}
        </Section>

        {/* TRENDING TOPICS */}
        <Section label="TRENDING" color="cyan">
          <TrendingSection topics={stats?.topics} />
        </Section>

        {/* AI COMPANIES */}
        <Section label="AI COMPANIES" color="purple">
          <CompaniesSection companies={stats?.companies} />
        </Section>

        {/* SOURCES */}
        <Section label="SOURCES" color="emerald">
          <SourcesSection sources={stats?.sources} />
        </Section>

        {/* ALERTS */}
        <div className="px-2 py-2">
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
      <div className="px-3 py-2 border-t border-white/[0.06] text-[9px] text-slate-600 flex items-center justify-between shrink-0">
        <span>{crypto.length + stocks.length} market items</span>
        <span className="text-slate-700">{newsItems?.length || 0} articles</span>
      </div>
    </>
  );
}

// ── Main Left Sidebar (desktop) ──────────────────────────────────────────
export function LeftSidebar({ newsItems, alerts }) {
  return (
    <aside style={{position:'fixed',top:0,left:0,width:260,height:'100vh',zIndex:50}} className="hidden lg:flex flex-col border-r border-white/[0.06] bg-slate-950/95 dark:bg-slate-950/90 font-mono text-[12px] leading-relaxed">
      <LeftSidebarContent newsItems={newsItems} alerts={alerts} />
    </aside>
  );
}
