import { useState, useEffect, useCallback, useRef } from 'react';

const CACHE_KEY = 'ai-bloomberg-market';
const CACHE_TTL = 5 * 60 * 1000;

const CRYPTO_IDS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche' },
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

async function fetchCrypto() {
  const ids = CRYPTO_IDS.map(c => c.id).join(',');
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`coingecko ${res.status}`);
  const data = await res.json();
  return CRYPTO_IDS.map(c => {
    const d = data[c.id] || {};
    return { ...c, price: d.usd || 0, change24h: d.usd_24h_change || 0, volume: d.usd_24h_vol || 0, marketCap: d.usd_market_cap || 0, type: 'crypto' };
  }).filter(c => c.price > 0);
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
