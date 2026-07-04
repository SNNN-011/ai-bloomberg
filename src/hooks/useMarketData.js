import { useState, useEffect, useCallback, useRef } from 'react';
import { readCache, writeCache } from '../utils/cache';
import { fetchWithRetry } from '../utils/fetch';

const CACHE_KEY = 'ai-bloomberg-market';
const CACHE_TTL = 10 * 60 * 1000; // 10 min (was 5)
const DEFI_CACHE_KEY = 'ai-bloomberg-defi';
const DEFI_CACHE_TTL = 15 * 60 * 1000; // 15 min
const GAS_CACHE_KEY = 'ai-bloomberg-gas';
const GAS_CACHE_TTL = 2 * 60 * 1000; // 2 min (gas changes fast)
const FOREX_CACHE_KEY = 'ai-bloomberg-forex';
const FOREX_CACHE_TTL = 60 * 60 * 1000; // 1 hour (forex changes slowly)

const CRYPTO_IDS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', coincap: 'bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', coincap: 'ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana', coincap: 'solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', coincap: 'binance-coin' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', coincap: 'xrp' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', coincap: 'cardano' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', coincap: 'dogecoin' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', coincap: 'avalanche' },
  { id: 'matic-network', symbol: 'POL', name: 'Polygon', coincap: 'polygon' },
  { id: 'arbitrum', symbol: 'ARB', name: 'Arbitrum', coincap: 'arbitrum' },
  { id: 'optimism', symbol: 'OP', name: 'Optimism', coincap: 'optimism' },
];

// L1/L2 chains for dedicated DeFi TVL display
const L1L2_CHAINS = [
  'Ethereum', 'Solana', 'Avalanche', 'Polygon', 'Arbitrum',
  'Optimism', 'BSC', 'Base', 'Sui', 'Aptos',
];

const STOCK_COMPANIES = [
  { symbol: 'NVDA', name: 'NVIDIA', aliases: ['nvidia', 'cuda', 'h100', 'b200', 'blackwell'] },
  { symbol: 'MSFT', name: 'Microsoft', aliases: ['microsoft', 'azure ai', 'copilot'] },
  { symbol: 'GOOGL', name: 'Alphabet', aliases: ['google', 'deepmind', 'gemini', 'alphabet'] },
  { symbol: 'META', name: 'Meta', aliases: ['meta', 'llama', 'meta ai'] },
  { symbol: 'AAPL', name: 'Apple', aliases: ['apple', 'apple intelligence'] },
  { symbol: 'AMZN', name: 'Amazon', aliases: ['amazon', 'aws ai', 'bedrock'] },
  { symbol: 'TSLA', name: 'Tesla', aliases: ['tesla', 'optimus', 'fsd'] },
  { symbol: 'AMD', name: 'AMD', aliases: ['amd', 'ryzen', 'instinct'] },
];



// Primary: CoinGecko
async function fetchFromCoinGecko() {
  const ids = CRYPTO_IDS.map(c => c.id).join(',');
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true`;
  const data = await fetchWithRetry(url);
  return CRYPTO_IDS.map(c => {
    const d = data[c.id] || {};
    return { ...c, price: d.usd || 0, change24h: d.usd_24h_change || 0, volume: d.usd_24h_vol || 0, marketCap: d.usd_market_cap || 0, type: 'crypto' };
  }).filter(c => c.price > 0);
}

// Fallback: CoinCap API (free, no key needed)
async function fetchFromCoinCap() {
  const url = 'https://api.coincap.io/v2/assets?limit=20';
  const data = await fetchWithRetry(url);
  const items = data?.data || [];
  const coincapMap = {};
  for (const item of items) {
    coincapMap[item.id] = item;
  }
  return CRYPTO_IDS.map(c => {
    const d = coincapMap[c.coincap] || {};
    return {
      ...c,
      price: parseFloat(d.priceUsd) || 0,
      change24h: parseFloat(d.changePercent24Hr) || 0,
      volume: parseFloat(d.volumeUsd24Hr) || 0,
      marketCap: parseFloat(d.marketCapUsd) || 0,
      type: 'crypto',
    };
  }).filter(c => c.price > 0);
}

// Try CoinGecko → fallback to CoinCap
async function fetchCrypto() {
  try {
    return await fetchFromCoinGecko();
  } catch (e) {
    console.warn('[market] CoinGecko failed, trying CoinCap:', e.message);
    try {
      return await fetchFromCoinCap();
    } catch (e2) {
      console.warn('[market] CoinCap also failed:', e2.message);
      throw new Error(`Both crypto APIs failed: ${e.message} / ${e2.message}`);
    }
  }
}

// ── DeFi TVL via DefiLlama (free, no key) ──────────────────────────────────
async function fetchDeFiTVL() {
  const url = 'https://api.llama.fi/v2/chains';
  const data = await fetchWithRetry(url);
  if (!Array.isArray(data)) return [];

  // Filter to well-known L1/L2 chains, sort by TVL descending
  const chains = data
    .filter(c => L1L2_CHAINS.includes(c.name))
    .map(c => ({
      name: c.name,
      tvl: c.tvl || 0,
      tokenSymbol: c.tokenSymbol || '',
      geckoId: c.gecko_id || '',
    }))
    .sort((a, b) => b.tvl - a.tvl);

  // Also compute total DeFi TVL across all chains
  const totalTvl = data.reduce((sum, c) => sum + (c.tvl || 0), 0);

  return { chains, totalTvl };
}

// ── Gas prices via public ETH RPC ───────────────────────────────────────────
const GAS_RPCS = [
  'https://eth.llamarpc.com',
  'https://rpc.ankr.com/eth',
  'https://ethereum-rpc.publicnode.com',
];

async function fetchGasPrice() {
  for (const rpc of GAS_RPCS) {
    try {
      const res = await fetch(rpc, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0', id: 1, method: 'eth_gasPrice', params: [],
        }),
        signal: AbortSignal.timeout(8000),
      });
      const json = await res.json();
      if (json.result) {
        // Result is hex wei value
        const wei = parseInt(json.result, 16);
        const gwei = wei / 1e9;
        return {
          eth: { standard: Math.round(gwei), fast: Math.round(gwei * 1.2), rapid: Math.round(gwei * 1.5) },
        };
      }
    } catch (e) {
      console.warn('[gas] RPC failed:', rpc, e.message);
    }
  }
  // Fallback: try Polygon gas station
  try {
    const res = await fetch('https://gasstation.polygon.technology/v2', {
      signal: AbortSignal.timeout(8000),
    });
    const json = await res.json();
    return {
      eth: null,
      polygon: {
        standard: Math.round(json.standard?.maxFee || 30),
        fast: Math.round(json.fast?.maxFee || 50),
        rapid: Math.round(json.fast?.maxFee * 1.3 || 65),
      },
    };
  } catch (e) {
    console.warn('[gas] Polygon gas station also failed:', e.message);
    return null;
  }
}

// ── Forex via open.er-api.com (free, no key) ───────────────────────────────
async function fetchForex() {
  const url = 'https://open.er-api.com/v6/latest/USD';
  const data = await fetchWithRetry(url);
  const idr = data?.rates?.IDR;
  if (!idr) return null;
  return {
    pair: 'USD/IDR',
    rate: idr,
    base: 'USD',
    target: 'IDR',
    lastUpdate: data?.time_last_update_utc || null,
  };
}

function deriveStockScores(newsItems) {
  if (!newsItems || newsItems.length === 0) return [];
  const POSITIVE = ['surge','rally','gain','rise','jump','soar','boom','profit','record','upgrade','outperform','beat','strong','bullish','growth','partner','launch','invest','acquire','milestone'];
  const NEGATIVE = ['drop','fall','decline','crash','loss','downgrade','underperform','miss','weak','bearish','layoff','sue','ban','risk','concern','hack','delay','fail'];

  return STOCK_COMPANIES.map(stock => {
    const matched = [];
    let pos = 0, neg = 0;
    for (const item of newsItems) {
      const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
      if (stock.aliases.some(a => text.includes(a))) {
        matched.push(item);
        text.split(/\s+/).forEach(w => { if (POSITIVE.includes(w)) pos++; if (NEGATIVE.includes(w)) neg++; });
      }
    }
    const total = pos + neg;
    const sentiment = total > 0 ? ((pos - neg) / total) * 10 : 0;
    return { symbol: stock.symbol, name: stock.name, price: 0, change24h: Math.round(sentiment * 10) / 10, volume: matched.length, marketCap: 0, type: 'stock', mentions: matched.length, sentiment };
  }).filter(s => s.mentions > 0).sort((a, b) => b.mentions - a.mentions);
}

export function useMarketData(newsItems = []) {
  const [crypto, setCrypto] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [defiTvl, setDefiTvl] = useState(null);
  const [gasPrices, setGasPrices] = useState(null);
  const [forex, setForex] = useState(null);
  const [status, setStatus] = useState('idle');
  const [lastFetch, setLastFetch] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mountedRef = useRef(true);
  const cryptoLenRef = useRef(0);

  const doRefresh = useCallback(async (force = false) => {
    setIsRefreshing(true);

    try {
      if (!force) {
        const cached = readCache(CACHE_KEY, CACHE_TTL);
        if (cached) {
          setCrypto(cached.crypto || []);
          setStatus('live');
          setLastFetch(cached.ts);
        }
        const defiCached = readCache(DEFI_CACHE_KEY, DEFI_CACHE_TTL);
        if (defiCached) setDefiTvl(defiCached);
        const gasCached = readCache(GAS_CACHE_KEY, GAS_CACHE_TTL);
        if (gasCached) setGasPrices(gasCached);
        const forexCached = readCache(FOREX_CACHE_KEY, FOREX_CACHE_TTL);
        if (forexCached) setForex(forexCached);
      }

      // Fetch all four in parallel
      const [cryptoResult, defiResult, gasResult, forexResult] = await Promise.allSettled([
        fetchCrypto(),
        fetchDeFiTVL(),
        fetchGasPrice(),
        fetchForex(),
      ]);

      if (!mountedRef.current) return;

      if (cryptoResult.status === 'fulfilled') {
        setCrypto(cryptoResult.value);
        cryptoLenRef.current = cryptoResult.value.length;
        setStatus('live');
        setLastFetch(Date.now());
        writeCache(CACHE_KEY, { crypto: cryptoResult.value });
      } else {
        console.warn('[market] crypto fetch failed:', cryptoResult.reason?.message);
        if (cryptoLenRef.current === 0) setStatus('stale');
      }

      if (defiResult.status === 'fulfilled' && defiResult.value) {
        setDefiTvl(defiResult.value);
        writeCache(DEFI_CACHE_KEY, defiResult.value);
      } else {
        console.warn('[market] DeFi TVL fetch failed:', defiResult.reason?.message);
      }

      if (gasResult.status === 'fulfilled' && gasResult.value) {
        setGasPrices(gasResult.value);
        writeCache(GAS_CACHE_KEY, gasResult.value);
      } else {
        console.warn('[market] gas fetch failed:', gasResult.reason?.message);
      }

      if (forexResult.status === 'fulfilled' && forexResult.value) {
        setForex(forexResult.value);
        writeCache(FOREX_CACHE_KEY, forexResult.value);
      } else {
        console.warn('[market] forex fetch failed:', forexResult.reason?.message);
      }
    } catch (e) {
      console.warn('[market] refresh error:', e.message);
      if (cryptoLenRef.current === 0) setStatus('stale');
    } finally {
      setTimeout(() => { if (mountedRef.current) setIsRefreshing(false); }, 500);
    }
  }, []);

  useEffect(() => {
    const scores = deriveStockScores(newsItems);
    setStocks(scores);
  }, [newsItems]);

  useEffect(() => {
    mountedRef.current = true;
    doRefresh();
    const id = setInterval(() => doRefresh(false), CACHE_TTL);
    return () => { mountedRef.current = false; clearInterval(id); };
  }, [doRefresh]);

  return { crypto, stocks, defiTvl, gasPrices, forex, status, lastFetch, isRefreshing, refresh: () => doRefresh(true) };
}
