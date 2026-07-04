/**
 * useWeb3Trending — tracks trending tokens (CoinGecko) and DeFi protocols (DefiLlama).
 * Separate from useMarketData to keep concerns isolated and allow independent refresh.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { readCache, writeCache } from '../utils/cache';
import { fetchWithRetry } from '../utils/fetch';
import { ensureArray } from '../utils/sanitize';

const CACHE_KEY = 'ai-bloomberg-web3-trending';
const CACHE_TTL = 10 * 60 * 1000; // 10 min

/**
 * CoinGecko search/trending — top 7 trending coins right now.
 * Free, no API key needed.
 */
async function fetchTrendingTokens() {
  const data = await fetchWithRetry('https://api.coingecko.com/api/v3/search/trending');
  const coins = ensureArray(data?.coins, 'web3-trending-tokens');
  return coins.map((entry) => {
    const c = entry.item || {};
    return {
      id: c.id || '',
      name: c.name || '',
      symbol: (c.symbol || '').toUpperCase(),
      price: c.price_btc || 0,
      marketCapRank: c.market_cap_rank || null,
      thumb: c.thumb || '',
      score: c.score ?? 0,        // 0-100 trending score
      slug: c.slug || '',
    };
  });
}

/**
 * DefiLlama protocols — top protocols by TVL change (1d) to find trending DeFi.
 * Free, no API key needed.
 */
async function fetchTrendingProtocols() {
  const data = await fetchWithRetry('https://api.llama.fi/protocols');
  if (!Array.isArray(data)) return [];

  // Filter to protocols with meaningful TVL and sort by 1d change
  return data
    .filter((p) => p.tvl > 1_000_000 && p.change_1d !== null && p.change_1d !== undefined)
    .map((p) => ({
      name: p.name || '',
      slug: p.slug || '',
      tvl: p.tvl || 0,
      change1d: p.change_1d || 0,
      change7d: p.change_7d || 0,
      change1m: p.change_1m || 0,
      chain: p.chain || 'Multi-chain',
      category: p.category || '',
      chains: p.chains || [],
      logo: p.logo || '',
    }))
    .sort((a, b) => b.change1d - a.change1d) // biggest gainers first
    .slice(0, 15);
}

export function useWeb3Trending() {
  const [tokens, setTokens] = useState([]);
  const [protocols, setProtocols] = useState([]);
  const [status, setStatus] = useState('idle');
  const [lastFetch, setLastFetch] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mountedRef = useRef(true);
  const tokensLenRef = useRef(0);

  const doRefresh = useCallback(async (force = false) => {
    setIsRefreshing(true);

    try {
      if (!force) {
        const cached = readCache(CACHE_KEY, CACHE_TTL);
        if (cached) {
          if (cached.tokens) setTokens(cached.tokens);
          if (cached.protocols) setProtocols(cached.protocols);
          setStatus('live');
          setLastFetch(cached.ts || Date.now());
        }
      }

      const [tokenResult, protocolResult] = await Promise.allSettled([
        fetchTrendingTokens(),
        fetchTrendingProtocols(),
      ]);

      if (!mountedRef.current) return;

      const newTokens = tokenResult.status === 'fulfilled' ? ensureArray(tokenResult.value, 'web3-tokens') : [];
      const newProtocols = protocolResult.status === 'fulfilled' ? ensureArray(protocolResult.value, 'web3-protocols') : [];

      if (tokenResult.status === 'rejected') {
        console.warn('[web3-trending] tokens fetch failed:', tokenResult.reason?.message);
      }
      if (protocolResult.status === 'rejected') {
        console.warn('[web3-trending] protocols fetch failed:', protocolResult.reason?.message);
      }

      const hasData = newTokens.length > 0 || newProtocols.length > 0;
      tokensLenRef.current = newTokens.length;
      setTokens(newTokens);
      setProtocols(newProtocols);
      setStatus(hasData ? 'live' : 'stale');
      setLastFetch(Date.now());
      writeCache(CACHE_KEY, { tokens: newTokens, protocols: newProtocols });
    } catch (e) {
      console.warn('[web3-trending] refresh error:', e.message);
      setStatus(tokensLenRef.current > 0 ? 'stale' : 'idle');
    } finally {
      setTimeout(() => { if (mountedRef.current) setIsRefreshing(false); }, 500);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    doRefresh();
    const id = setInterval(() => doRefresh(false), CACHE_TTL);
    return () => { mountedRef.current = false; clearInterval(id); };
  }, [doRefresh]);

  return { tokens, protocols, status, lastFetch, isRefreshing, refresh: () => doRefresh(true) };
}
