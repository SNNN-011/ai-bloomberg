import { useState, useEffect, useCallback, useRef } from 'react';

const CACHE_KEY = 'ai-bloomberg-market';
const CACHE_TTL = 10 * 60 * 1000; // 10 min (was 5)

const CRYPTO_IDS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', coincap: 'bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', coincap: 'ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana', coincap: 'solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', coincap: 'binance-coin' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', coincap: 'xrp' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', coincap: 'cardano' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', coincap: 'dogecoin' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', coincap: 'avalanche' },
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

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts > CACHE_TTL) return null;
    return parsed.data;
  } catch { return null; }
}

function writeCache(data) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch {}
}

// Exponential backoff retry wrapper
async function fetchWithRetry(url, opts = {}, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(10000) });
      if (res.status === 429) {
        // Rate limited — wait with exponential backoff
        const wait = Math.min(1000 * Math.pow(2, attempt), 5000);
        if (attempt < maxRetries) {
          await new Promise(r => setTimeout(r, wait));
          continue;
        }
        throw new Error(`Rate limited (429) after ${maxRetries + 1} attempts`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (attempt === maxRetries) throw e;
      const wait = Math.min(1000 * Math.pow(2, attempt), 5000);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}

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
  const [status, setStatus] = useState('idle');
  const [lastFetch, setLastFetch] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mountedRef = useRef(true);

  const doRefresh = useCallback(async (force = false) => {
    setIsRefreshing(true);

    if (!force) {
      const cached = readCache();
      if (cached) {
        setCrypto(cached.crypto || []);
        setStatus('live');
        setLastFetch(cached.ts);
      }
    }

    try {
      const newCrypto = await fetchCrypto();
      if (!mountedRef.current) return;
      setCrypto(newCrypto);
      setStatus('live');
      setLastFetch(Date.now());
      writeCache({ crypto: newCrypto });
    } catch (e) {
      console.warn('[market] crypto fetch failed:', e.message);
      if (crypto.length === 0) setStatus('stale');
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

  return { crypto, stocks, status, lastFetch, isRefreshing, refresh: () => doRefresh(true) };
}
