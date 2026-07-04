/**
 * Web3Trending — displays trending crypto tokens and DeFi protocols.
 * Used inside LeftSidebar as collapsible sections.
 */
import React from 'react';
import { formatChange, formatTVL } from '../utils/formatters';



/** Trending Tokens — from CoinGecko search/trending. */
const TrendingTokensList = React.memo(function TrendingTokensList({ tokens }) {
  if (!tokens || tokens.length === 0) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Loading trending tokens...</div>
    );
  }

  return (
    <div className="pb-2 px-2 space-y-1">
      {tokens.slice(0, 7).map((t, i) => (
        <a
          key={t.id || i}
          href={`https://www.coingecko.com/en/coins/${t.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 group
            bg-slate-50/50 dark:bg-white/[0.03] hover:bg-slate-100/50 dark:hover:bg-white/[0.06] border border-transparent hover:border-slate-200 dark:hover:border-white/[0.08]"
        >
          {/* Token image or rank badge */}
          {t.thumb ? (
            <img src={t.thumb} alt={t.symbol} className="w-6 h-6 rounded-full shrink-0 bg-slate-800" />
          ) : (
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0">
              <span className="text-[8px] font-bold text-white">#{t.marketCapRank || i + 1}</span>
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors truncate">
                {t.symbol}
              </span>
              <span className="text-[10px] text-slate-500 truncate">{t.name}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-0.5 shrink-0">
            {t.marketCapRank && (
              <span className="text-[9px] text-slate-500 bg-slate-100 dark:bg-white/[0.05] px-1.5 py-0.5 rounded-md">
                #{t.marketCapRank}
              </span>
            )}
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-semibold
              bg-amber-500/10 text-amber-400">
              🔥 {t.score}
            </span>
          </div>
        </a>
      ))}
    </div>
  );
});

/** Trending DeFi Protocols — from DefiLlama, sorted by 1d TVL change. */
const TrendingProtocolsList = React.memo(function TrendingProtocolsList({ protocols }) {
  if (!protocols || protocols.length === 0) {
    return (
      <div className="px-3 pb-3 text-[11px] text-slate-500">Loading DeFi protocols...</div>
    );
  }

  // Max TVL for progress bar scaling
  const maxTvl = Math.max(...protocols.map((p) => p.tvl), 1);

  return (
    <div className="pb-2 px-2 space-y-1">
      {protocols.slice(0, 10).map((p, i) => {
        const isPos = p.change1d >= 0;
        const barWidth = Math.min((p.tvl / maxTvl) * 100, 100);
        return (
          <a
            key={p.slug || i}
            href={`https://defillama.com/protocol/${p.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 group
              bg-slate-50/50 dark:bg-white/[0.03] hover:bg-slate-100/50 dark:hover:bg-white/[0.06] border border-transparent hover:border-slate-200 dark:hover:border-white/[0.08]"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors truncate">
                  {p.name}
                </span>
                <span className="text-[9px] text-slate-500 bg-slate-100 dark:bg-white/[0.05] px-1 py-0.5 rounded shrink-0">
                  {p.category}
                </span>
              </div>
              {/* TVL bar */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-200 dark:bg-white/[0.06] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500/60 to-emerald-400/40"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">{formatTVL(p.tvl)}</span>
              </div>
              {/* Chain badges */}
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {p.chains.slice(0, 3).map((chain) => (
                  <span key={chain} className="text-[9px] text-slate-500 bg-slate-100 dark:bg-white/[0.04] px-1 py-0.5 rounded">
                    {chain}
                  </span>
                ))}
                {p.chains.length > 3 && (
                  <span className="text-[9px] text-slate-600">+{p.chains.length - 3}</span>
                )}
              </div>
            </div>

            {/* Change badges */}
            <div className="flex flex-col items-end gap-0.5 shrink-0">
              <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold
                ${isPos ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                {isPos ? '↑' : '↓'} {formatChange(p.change1d)}
              </span>
              {p.change7d !== 0 && (
                <span className="text-[9px] text-slate-500">
                  7d: {formatChange(p.change7d)}
                </span>
              )}
            </div>
          </a>
        );
      })}
    </div>
  );
});

/**
 * Web3Trending — full section with tokens + protocols.
 * Exported for use in LeftSidebar.
 */
export function Web3TrendingSection({ tokens, protocols }) {
  return (
    <>
      <TrendingTokensList tokens={tokens} />
      {protocols && protocols.length > 0 && (
        <div className="px-3 pb-1">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider font-medium pb-1">
            DeFi Gainers (24h)
          </div>
        </div>
      )}
      <TrendingProtocolsList protocols={protocols} />
    </>
  );
}
