// Multi-source AI news with rotating queries for dynamic content.
// Sources: Google News RSS, Hacker News, plus direct RSS from top tech sites.

import { readCache, writeCache } from './cache';
import { formatRelativeTime } from './date';
import { stripHtml, hashId } from './text';
import { fetchWithTimeout, fetchWithRetry } from './fetch';

const CACHE_KEY = 'ai-bloomberg-news-cache';
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes (was 10)

// Rotating query pools — each refresh picks a different combo
const QUERY_POOLS = {
  core: ['AI artificial intelligence', 'machine learning deep learning', 'LLM large language model'],
  models: ['GPT Claude Gemini AI model', 'open source LLM', 'AI benchmark evaluation'],
  companies: ['OpenAI Anthropic Google DeepMind', 'AI startup funding', 'NVIDIA AI chips'],
  research: ['AI research paper breakthrough', 'arxiv machine learning', 'AI safety alignment'],
  tools: ['AI developer tools framework', 'AI coding assistant', 'AI agent automation'],
  news: ['AI news today', 'artificial intelligence latest', 'AI regulation policy'],
  trending: ['AI product launch release', 'generative AI creative', 'AI robotics autonomous'],
  web3: ['Web3 blockchain DeFi', 'crypto Ethereum Solana', 'NFT DAO token governance'],
};

const CATEGORY_KEYWORDS = {
  Models: ['gpt', 'claude', 'gemini', 'llama', 'mistral', 'model', 'llm', 'foundation model', 'multimodal', 'diffusion', 'sora', 'midjourney', 'stable diffusion', 'qwen', 'deepseek'],
  Companies: ['openai', 'anthropic', 'google', 'microsoft', 'meta', 'nvidia', 'apple', 'amazon', 'tesla', 'xai', 'deepmind', 'mistral ai', 'hugging face', 'cohere', 'startup', 'funding', 'acquisition', 'ipo', 'samsung', 'intel'],
  Research: ['research', 'paper', 'arxiv', 'study', 'benchmark', 'scaling', 'training', 'fine-tune', 'rlhf', 'breakthrough', 'discover', 'science'],
  Tools: ['tool', 'app', 'release', 'launch', 'available', 'open source', 'github', 'sdk', 'api', 'framework', 'library', 'plugin', 'extension', 'agent'],
  Policy: ['policy', 'regulation', 'law', 'lawsuit', 'ban', 'safety', 'ethics', 'government', 'congress', 'eu ai act', 'copyright', 'privacy', 'bias'],
  Web3: ['web3', 'blockchain', 'defi', 'nft', 'dao', 'token', 'ethereum', 'solana', 'crypto', 'bitcoin', 'l2', 'layer 2', 'smart contract', 'dapp', 'wallet', 'staking', 'airdrop', 'dex', 'amm'],
  'AI Agents': ['ai agent', 'agent framework', 'langchain', 'autogpt', 'crewai', 'agentgpt', 'autonomous agent', 'tool use', 'function calling', 'agent memory', 'multi-agent', 'agent orchestration'],
  DeFi: ['defi', 'yield farming', 'liquidity pool', 'amm', 'dex', 'uniswap', 'aave', 'compound', 'maker', 'curve', 'lending protocol', 'flash loan', 'tvl', 'total value locked', 'swap', 'vault'],
};

// Track last used query index per session
let _queryRoundRobin = 0;

function getNextQuery() {
  const pools = Object.values(QUERY_POOLS);
  const flat = pools.flat();
  const idx = _queryRoundRobin % flat.length;
  _queryRoundRobin++;
  return flat[idx];
}

function classifyCategory(text) {
  const lower = text.toLowerCase();
  let best = 'General', bestScore = 0;
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = kws.reduce((a, kw) => a + (lower.includes(kw) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = cat; }
  }
  return best;
}



// ── Source 1: Google News RSS (direct XML via CORS proxy) ─────────────────
function parseGoogleNewsRss(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const items = doc.querySelectorAll('item');

  return Array.from(items).slice(0, 20).map(item => {
    const getText = (tag) => {
      const el = item.getElementsByTagName(tag)[0];
      return el ? el.textContent.trim() : '';
    };

    const title = getText('title').replace(/\s+/g, ' ').trim();
    const link = getText('link');
    const pubDate = getText('pubDate');
    const descRaw = getText('description');
    // Google News RSS has <source url="...">source name</source>
    const sourceEl = item.getElementsByTagName('source')[0];
    const source = sourceEl ? sourceEl.textContent.trim() : 'Google News';
    const summary = stripHtml(descRaw).slice(0, 280);
    const date = pubDate ? new Date(pubDate) : new Date();

    return {
      id: hashId(link || title),
      title,
      summary: summary || title,
      source,
      feed: 'Google News',
      url: link,
      publishedAt: date.toISOString(),
      time: formatRelativeTime(date),
      category: classifyCategory(`${title} ${summary}`),
    };
  }).filter(n => n.title && n.url);
}

// CORS proxy chain — try primary, fallback to secondary
const CORS_PROXIES = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
];

async function fetchViaCorsProxy(targetUrl, timeout = 15000) {
  let lastErr;
  for (const makeProxyUrl of CORS_PROXIES) {
    try {
      const proxyUrl = makeProxyUrl(targetUrl);
      const res = await fetchWithTimeout(proxyUrl, {}, timeout);
      return res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function fetchGoogleNews(query) {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' when:5d')}&hl=en-US&gl=US&ceid=US:en`;
  const res = await fetchViaCorsProxy(rssUrl);
  const xmlText = await res.text();
  if (!xmlText.includes('<item')) throw new Error('Google News: invalid RSS response');
  return parseGoogleNewsRss(xmlText);
}

// ── Source 2: Hacker News Algolia ──────────────────────────────────────────
async function fetchHackerNews(query) {
  const fiveDaysAgo = Math.floor((Date.now() - 5 * 24 * 60 * 60 * 1000) / 1000);
  const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=20&numericFilters=created_at_i>${fiveDaysAgo}`;
  const data = await fetchWithRetry(url);
  return (data.hits || []).map(hit => {
    const title = hit.title || hit.story_title || '';
    const link = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
    const date = hit.created_at ? new Date(hit.created_at) : new Date();
    const pts = hit.points || 0, cmts = hit.num_comments || 0;
    const summary = `${pts} points, ${cmts} comments on HN. ${hit.story_text ? stripHtml(hit.story_text).slice(0, 200) : ''}`.trim();
    return { id: hashId(`hn_${hit.objectID}`), title, summary, source: 'Hacker News', feed: 'Hacker News', url: link, publishedAt: date.toISOString(), time: formatRelativeTime(date), category: classifyCategory(`${title} ${summary}`), points: pts, comments: cmts };
  }).filter(n => n.title && n.url);
}

// ── Source 3: Reddit r/artificial + r/MachineLearning (direct JSON API) ───
async function fetchRedditAI() {
  const subs = ['artificial', 'MachineLearning', 'LocalLLaMA', 'singularity'];
  const sub = subs[Math.floor(Math.random() * subs.length)];
  const url = `https://www.reddit.com/r/${sub}/hot.json?limit=20&raw_json=1`;
  const json = await fetchWithRetry(url, {
    headers: { 'User-Agent': 'AI-Bloomberg/1.0 (news dashboard; +https://github.com/ai-bloomberg)' },
  });
  const children = json?.data?.children || [];
  return children
    .map(child => {
      const d = child.data || {};
      const title = (d.title || '').trim();
      const link = d.url || `https://www.reddit.com${d.permalink}`;
      const selftext = d.selftext || '';
      const summary = stripHtml(selftext).slice(0, 280) || title;
      const date = d.created_utc ? new Date(d.created_utc * 1000) : new Date();
      const score = d.score || 0;
      const comments = d.num_comments || 0;
      return {
        id: hashId(`reddit_${d.permalink || link}`),
        title,
        summary: score > 0 ? `${summary} [${score}↑ ${comments}💬]` : summary,
        source: `r/${d.subreddit || sub}`,
        feed: 'Reddit',
        url: link,
        publishedAt: date.toISOString(),
        time: formatRelativeTime(date),
        category: classifyCategory(title),
        points: score,
        comments,
      };
    })
    .filter(n => n.title && n.url && !n.title.startsWith('[META]'));
}

// ── Source 4: Tier 2 Tech RSS Feeds ───────────────────────────────────────
const TECH_RSS_FEEDS = [
  { name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/' },
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/technology-lab' },
];

// Filter for AI/ML relevance
function isAIRelevant(title, summary) {
  const text = `${title} ${summary}`.toLowerCase();
  return /\b(ai|artificial intelligence|machine learning|deep learning|llm|gpt|claude|gemini|neural|model|openai|anthropic|google deepmind|meta ai|nvidia|transformer|diffusion|chatbot|copilot|agent|reasoning|benchmark|training|fine-?tun|rlhf|multimodal|generative|foundation model|rag|embedding|vector)\b/.test(text);
}

// Fetch from tech RSS feeds (Tier 2 sources)
function parseTechRss(xmlText, sourceName) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  // Handle both RSS (<item>) and Atom (<entry>) formats
  const items = doc.querySelectorAll('item, entry');

  return Array.from(items).slice(0, 15).map(item => {
    const getText = (tag) => {
      const el = item.getElementsByTagName(tag)[0];
      return el ? el.textContent.trim() : '';
    };

    const title = getText('title').replace(/\s+/g, ' ').trim();
    // RSS uses <link>, Atom uses <link href="...">
    const linkEl = item.getElementsByTagName('link')[0];
    let link = '';
    if (linkEl) {
      link = linkEl.textContent.trim() || linkEl.getAttribute('href') || '';
    }
    const pubDate = getText('pubDate') || getText('published') || getText('updated');
    const descRaw = getText('description') || getText('content') || getText('summary');
    const summary = stripHtml(descRaw).slice(0, 280);
    const date = pubDate ? new Date(pubDate) : new Date();

    return {
      id: hashId(link || title),
      title: title.slice(0, 200),
      summary: summary || title,
      source: sourceName,
      feed: sourceName,
      url: link,
      publishedAt: date.toISOString(),
      time: formatRelativeTime(date),
      category: classifyCategory(`${title} ${summary}`),
    };
  }).filter(n => n.title && n.url);
}

async function fetchTechRSS() {
  // Pick 2 random feeds per refresh to distribute load
  const shuffled = [...TECH_RSS_FEEDS].sort(() => Math.random() - 0.5);
  const picks = shuffled.slice(0, 2);

  const results = await Promise.allSettled(picks.map(async (feed) => {
    const res = await fetchViaCorsProxy(feed.url, 15000);
    const xmlText = await res.text();
    if (!xmlText.includes('<item') && !xmlText.includes('<entry')) return [];
    const items = parseTechRss(xmlText, feed.name);
    return items.filter(item => isAIRelevant(item.title, item.summary));
  }));

  const merged = [];
  for (const r of results) {
    if (r.status === 'fulfilled') merged.push(...r.value);
  }
  return merged;
}

// ── Source 5: ArXiv recent AI papers (direct API, no proxy) ────────────────
function parseArxivAtom(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const entries = doc.querySelectorAll('entry');

  return Array.from(entries).map(entry => {
    const getText = (tag) => {
      const el = entry.getElementsByTagName(tag)[0];
      return el ? el.textContent.trim() : '';
    };

    const title = getText('title').replace(/\s+/g, ' ').trim();
    const summary = getText('summary').replace(/\s+/g, ' ').trim().slice(0, 280);

    // Get the abstract link (not the PDF link)
    const links = entry.getElementsByTagName('link');
    let link = '';
    for (const l of links) {
      if (l.getAttribute('type') === 'text/html' || !l.getAttribute('type')) {
        link = l.getAttribute('href') || '';
        break;
      }
    }
    if (!link && links.length > 0) link = links[0].getAttribute('href') || '';

    const published = getText('published');
    const updated = getText('updated');
    const dateStr = published || updated;
    const date = dateStr ? new Date(dateStr) : new Date();

    // Collect all authors
    const authorEls = entry.getElementsByTagName('author');
    const authors = Array.from(authorEls).map(a => {
      const name = a.getElementsByTagName('name')[0];
      return name ? name.textContent.trim() : '';
    }).filter(Boolean);

    const authorStr = authors.length > 2
      ? `${authors[0]}, ${authors[1]} et al.`
      : authors.join(', ');

    return {
      id: hashId(link),
      title,
      summary: summary ? (authorStr ? `${summary} [${authorStr}]` : summary) : title,
      source: 'arXiv',
      feed: 'arXiv',
      url: link,
      publishedAt: date.toISOString(),
      time: formatRelativeTime(date),
      category: 'Research',
    };
  }).filter(n => n.title && n.url);
}

async function fetchArxivAI() {
  const cats = ['cs.AI', 'cs.CL', 'cs.LG', 'cs.CV'];
  const cat = cats[Math.floor(Math.random() * cats.length)];
  const url = `https://export.arxiv.org/api/query?search_query=cat:${cat}&sortBy=submittedDate&sortOrder=descending&max_results=15`;
  const res = await fetchWithTimeout(url, {}, 15000);
  const xmlText = await res.text();
  return parseArxivAtom(xmlText);
}

// ── Source 6: Web3 RSS (CoinDesk, The Block, Decrypt, Blockworks) ──────────
const WEB3_RSS_FEEDS = [
  { name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { name: 'The Block', url: 'https://www.theblock.co/rss.xml' },
  { name: 'Decrypt', url: 'https://decrypt.co/feed' },
  { name: 'Blockworks', url: 'https://blockworks.co/feed' },
];

function parseWeb3Rss(xmlText, sourceName) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  // Handle both RSS (<item>) and Atom (<entry>) formats
  const items = doc.querySelectorAll('item, entry');

  return Array.from(items).slice(0, 15).map(item => {
    const getText = (tag) => {
      const el = item.getElementsByTagName(tag)[0];
      return el ? el.textContent.trim() : '';
    };

    const title = getText('title').replace(/\s+/g, ' ').trim();
    // RSS uses <link>, Atom uses <link href="...">
    const linkEl = item.getElementsByTagName('link')[0];
    let link = '';
    if (linkEl) {
      link = linkEl.textContent.trim() || linkEl.getAttribute('href') || '';
    }
    const pubDate = getText('pubDate') || getText('published') || getText('updated');
    const descRaw = getText('description') || getText('content') || getText('summary');
    const summary = stripHtml(descRaw).slice(0, 280);
    const date = pubDate ? new Date(pubDate) : new Date();

    return {
      id: hashId(link || `${sourceName}_${title}`),
      title,
      summary: summary || title,
      source: sourceName,
      feed: sourceName,
      url: link,
      publishedAt: date.toISOString(),
      time: formatRelativeTime(date),
      category: classifyCategory(`${title} ${summary}`),
    };
  }).filter(n => n.title && n.url && n.title.length > 10);
}

async function fetchWeb3RSS() {
  // Pick 2 random feeds per refresh for variety
  const shuffled = [...WEB3_RSS_FEEDS].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, 2);

  const results = await Promise.allSettled(
    picked.map(async (feed) => {
      const res = await fetchViaCorsProxy(feed.url, 15000);
      const xml = await res.text();
      if (!xml.includes('<item') && !xml.includes('<entry')) return [];
      return parseWeb3Rss(xml, feed.name);
    })
  );

  return results
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value);
}

// ── Merge / dedupe ─────────────────────────────────────────────────────────
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function dedupeAndSort(groupedItems) {
  // groupedItems = array of arrays: [[google], [hn], [reddit], [x], [arxiv]]
  const seen = new Set();
  const cutoff = Date.now() - 5 * 24 * 60 * 60 * 1000;

  // Shuffle each source internally first
  const shuffled = groupedItems.map(group =>
    shuffleArray([...(group || [])])
  );

  // Interleave: take 3 from each source in round-robin, then fill remaining
  const interleaved = [];
  const perSourceLimit = 8; // max per source in first pass
  for (let round = 0; round < perSourceLimit; round++) {
    for (const group of shuffled) {
      if (round < group.length) {
        interleaved.push(group[round]);
      }
    }
  }
  // Add remaining items
  for (const group of shuffled) {
    for (let i = perSourceLimit; i < group.length; i++) {
      interleaved.push(group[i]);
    }
  }

  // Dedupe + filter age (strict: reject >5 days AND invalid dates)
  return interleaved.filter(item => {
    const key = item.title.toLowerCase().slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    const ts = new Date(item.publishedAt).getTime();
    // Reject invalid dates and items older than 5 days
    if (isNaN(ts) || ts < cutoff) return false;
    return true;
  });
}



// ── In-flight composite request deduplication ────────────────────────────
// Prevents duplicate work when searchAINews is called concurrently with the
// same query (e.g. React strict mode, fast refresh). The fetch-level dedup
// in fetch.js prevents duplicate network calls, but this avoids redundant
// parsing, classification, and deduplication work as well.
const inflightSearches = new Map();

// ── Main export ────────────────────────────────────────────────────────────
export async function searchAINews(query = '') {
  // Pick a dynamic query if none specified
  const useQuery = query.trim() || getNextQuery();
  const cacheKey = useQuery.toLowerCase().slice(0, 60);

  const fullCacheKey = `${CACHE_KEY}:${cacheKey}`;
  const cached = readCache(fullCacheKey, CACHE_TTL_MS);
  if (cached) return cached;

  // Dedup concurrent searches for the same query
  if (inflightSearches.has(fullCacheKey)) {
    return inflightSearches.get(fullCacheKey);
  }

  const searchPromise = (async () => {
    // Fire all 6 sources in parallel — don't fail if some break
    const results = await Promise.allSettled([
      fetchGoogleNews(useQuery),
      fetchHackerNews(useQuery),
      fetchRedditAI(),
      fetchTechRSS(),
      fetchArxivAI(),
      fetchWeb3RSS(),
    ]);

    // Collect per-source groups (not flat merge)
    const grouped = [];
    const errors = [];
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.length > 0) {
        grouped.push(r.value);
      } else if (r.status === 'rejected') {
        errors.push(r.reason?.message || String(r.reason));
      }
    }

    if (grouped.length === 0) throw new Error(`All sources failed: ${errors.join('; ')}`);

    // Interleave + dedupe: round-robin across sources, shuffle within each
    const final = dedupeAndSort(grouped).slice(0, 50);
    if (final.length === 0) throw new Error('No results found.');

    writeCache(fullCacheKey, final);
    return final;
  })();

  inflightSearches.set(fullCacheKey, searchPromise);
  searchPromise.finally(() => inflightSearches.delete(fullCacheKey));

  return searchPromise;
}

export const FALLBACK_NEWS = [];
