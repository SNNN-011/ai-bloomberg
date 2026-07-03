/**
 * useTickerData — real-time ticker feed combining crypto prices + news sentiment.
 * Polls CoinGecko (fallback CoinCap) every 60s for live crypto prices.
 * Merges with news-derived stock sentiment for AI companies.
 * Returns items shaped for the scrolling Ticker component.
 */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { readCache, writeCache } from '../utils/cache';
import { fetchWithRetry } from '../utils/fetch';

const CACHE_KEY = 'ai-bloomberg-ticker';
const CACHE_TTL = 60 * 1000; // 60 seconds (real-time feel)
const POLL_INTERVAL = 60 * 1000; // 60s polling

// ── Crypto assets for ticker ────────────────────────────────────────────────
const CRYPTO_ASSETS = [
  { id: 'bitcoin', symbol: 'BTC', coincap: 'bitcoin' },
  { id: 'ethereum', symbol: 'ETH', coincap: 'ethereum' },
  { id: 'solana', symbol: 'SOL', coincap: 'solana' },
  { id: 'binancecoin', symbol: 'BNB', coincap: 'binance-coin' },
  { id: 'ripple', symbol: 'XRP', coincap: 'xrp' },
  { id: 'cardano', symbol: 'ADA', coincap: 'cardano' },
  { id: 'dogecoin', symbol: 'DOGE', coincap: 'dogecoin' },
  { id: 'avalanche-2', symbol: 'AVAX', coincap: 'avalanche' },
];

// ── AI companies for stock sentiment ────────────────────────────────────────
const AI_STOCKS = [
  { symbol: 'NVDA', name: 'NVIDIA', aliases: ['nvidia', 'cuda', 'h100', 'b200', 'blackwell'] },
  { symbol: 'MSFT', name: 'Microsoft', aliases: ['microsoft', 'azure ai', 'copilot'] },
  { symbol: 'GOOGL', name: 'Alphabet', aliases: ['google', 'deepmind', 'gemini', 'alphabet'] },
  { symbol: 'META', name: 'Meta', aliases: ['meta', 'llama', 'meta ai'] },
  { symbol: 'AAPL', name: 'Apple', aliases: ['apple', 'apple intelligence'] },
  { symbol: 'AMZN', name: 'Amazon', aliases: ['amazon', 'aws ai', 'bedrock'] },
  { symbol: 'TSLA', name: 'Tesla', aliases: ['tesla', 'optimus', 'fsd'] },
  { symbol: 'AMD', name: 'AMD', aliases: ['amd', 'ryzen', 'instinct'] },
];

const SENTIMENT_WORDS = {
  pos: ['surge', 'rally', 'gain', 'rise', 'jump', 'soar', 'boom', 'profit', 'record', 'upgrade', 'outperform', 'beat', 'strong', 'bullish', 'growth', 'partner', 'launch', 'invest', 'acquire', 'milestone'],
  neg: ['drop', 'fall', 'decline', 'crash', 'loss', 'downgrade', 'underperform', 'miss', 'weak', 'bearish', 'layoff', 'sue', 'ban', 'risk', 'concern', 'hack', 'delay', 'fail'],
};

// ── Fetch crypto from CoinGecko (primary) ──────────────────────────────────
async function fetchCryptoCoinGecko() {
  const ids = CRYPTO_ASSETS.map(c => c.id).join(',');
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  const data = await fetchWithRetry(url);
  return CRYPTO_ASSETS.map(c => {
    const d = data[c.id] || {};
    const price = d.usd || 0;
    const change = d.usd_24h_change || 0;
    if (!price) return null;
    return {
      symbol: c.symbol,
      name: c.symbol, // ticker shows symbol as name
      price,
      change24h: change,
      positive: change >= 0,
      type: 'crypto',
    };
  }).filter(Boolean);
}

// ── Fallback: CoinCap ──────────────────────────────────────────────────────
async function fetchCryptoCoinCap() {
  const url = 'https://api.coincap.io/v2/assets?limit=20';
  const data = await fetchWithRetry(url);
  const items = data?.data || [];
  const map = {};
  for (const item of items) map[item.id] = item;
  return CRYPTO_ASSETS.map(c => {
    const d = map[c.coincap] || {};
    const price = parseFloat(d.priceUsd) || 0;
    const change = parseFloat(d.changePercent24Hr) || 0;
    if (!price) return null;
    return {
      symbol: c.symbol,
      name: c.symbol,
      price,
      change24h: change,
      positive: change >= 0,
      type: 'crypto',
    };
  }).filter(Boolean);
}

// ── Combined crypto fetch with fallback ────────────────────────────────────
async function fetchCrypto() {
  try {
    return await fetchCryptoCoinGecko();
  } catch (e) {
    console.warn('[ticker] CoinGecko failed, trying CoinCap:', e.message);
    try {
      return await fetchCryptoCoinCap();
    } catch (e2) {
      console.warn('[ticker] CoinCap also failed:', e2.message);
      return [];
    }
  }
}

// ── Derive stock sentiment from news ───────────────────────────────────────
function deriveStockTicker(newsItems) {
  if (!newsItems || newsItems.length === 0) return [];
  return AI_STOCKS.map(stock => {
    let pos = 0, neg = 0, mentions = 0;
    for (const item of newsItems) {
      const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
      if (stock.aliases.some(a => text.includes(a))) {
        mentions++;
        for (const w of text.split(/\s+/)) {
          if (SENTIMENT_WORDS.pos.includes(w)) pos++;
          if (SENTIMENT_WORDS.neg.includes(w)) neg++;
        }
      }
    }
    if (mentions === 0) return null;
    const total = pos + neg;
    const score = total > 0 ? ((pos - neg) / total) * 10 : 0;
    const rounded = Math.round(score * 10) / 10;
    return {
      symbol: stock.symbol,
      name: stock.name,
      price: 0,
      change24h: rounded,
      positive: rounded >= 0,
      type: 'stock',
      mentions,
    };
  }).filter(Boolean).sort((a, b) => b.mentions - a.mentions).slice(0, 6);
}

// ── Format price for ticker display ────────────────────────────────────────
function formatTickerPrice(n) {
  if (!n) return '';
  if (n >= 1000) return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(4)}`;
}

function formatTickerChange(pct) {
  if (pct === undefined || pct === null) return '0.00%';
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${Math.abs(pct) < 0.01 ? '0.00' : pct.toFixed(2)}%`;
}

// ── Hook ───────────────────────────────────────────────────────────────────
export function useTickerData(newsItems = []) {
  const [cryptoItems, setCryptoItems] = useState([]);
  const [status, setStatus] = useState('idle');
  const [lastUpdate, setLastUpdate] = useState(null);
  const mountedRef = useRef(true);
  const cryptoLenRef = useRef(0);

  const doFetch = useCallback(async (force = false) => {
    // Try cache first (unless forced)
    if (!force) {
      const cached = readCache(CACHE_KEY, CACHE_TTL);
      if (cached && cached.length > 0) {
        setCryptoItems(cached);
        setStatus('live');
        setLastUpdate(Date.now());
        return;
      }
    }

    try {
      const data = await fetchCrypto();
      if (!mountedRef.current) return;
      if (data.length > 0) {
        setCryptoItems(data);
        cryptoLenRef.current = data.length;
        setStatus('live');
        setLastUpdate(Date.now());
        writeCache(CACHE_KEY, data);
      }
    } catch (e) {
      console.warn('[ticker] fetch failed:', e.message);
      if (cryptoLenRef.current === 0) setStatus('stale');
    }
  }, []);

  // Mount: initial fetch + polling
  useEffect(() => {
    mountedRef.current = true;
    doFetch();
    const id = setInterval(() => doFetch(true), POLL_INTERVAL);
    return () => { mountedRef.current = false; clearInterval(id); };
  }, [doFetch]);

  // Derive stock sentiment from news (updates when news changes)
  const stockItems = useMemo(() => deriveStockTicker(newsItems), [newsItems]);

  // Merge: crypto first, then stocks, formatted for ticker
  const items = useMemo(() => {
    const merged = [];
    for (const c of cryptoItems) {
      merged.push({
        symbol: c.symbol,
        name: c.symbol,
        price: formatTickerPrice(c.price),
        change: formatTickerChange(c.change24h),
        positive: c.change24h >= 0,
        type: 'crypto',
      });
    }
    // Separator
    if (cryptoItems.length > 0 && stockItems.length > 0) {
      merged.push({ symbol: '│', name: '', price: '', change: '', positive: true, type: 'separator' });
    }
    for (const s of stockItems) {
      merged.push({
        symbol: s.symbol,
        name: s.name,
        price: s.mentions > 0 ? `${s.mentions} ment.` : '',
        change: formatTickerChange(s.change24h),
        positive: s.change24h >= 0,
        type: 'stock',
      });
    }
    return merged;
  }, [cryptoItems, stockItems]);

  return { items, status, lastUpdate, refresh: () => doFetch(true) };
}
