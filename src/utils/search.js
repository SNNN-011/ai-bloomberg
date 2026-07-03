// Multi-source AI news with rotating queries for dynamic content.
// Sources: Google News RSS, Hacker News, plus direct RSS from top tech sites.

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
};

const CATEGORY_KEYWORDS = {
  Models: ['gpt', 'claude', 'gemini', 'llama', 'mistral', 'model', 'llm', 'foundation model', 'multimodal', 'diffusion', 'sora', 'midjourney', 'stable diffusion', 'qwen', 'deepseek'],
  Companies: ['openai', 'anthropic', 'google', 'microsoft', 'meta', 'nvidia', 'apple', 'amazon', 'tesla', 'xai', 'deepmind', 'mistral ai', 'hugging face', 'cohere', 'startup', 'funding', 'acquisition', 'ipo', 'samsung', 'intel'],
  Research: ['research', 'paper', 'arxiv', 'study', 'benchmark', 'scaling', 'training', 'fine-tune', 'rlhf', 'breakthrough', 'discover', 'science'],
  Tools: ['tool', 'app', 'release', 'launch', 'available', 'open source', 'github', 'sdk', 'api', 'framework', 'library', 'plugin', 'extension', 'agent'],
  Policy: ['policy', 'regulation', 'law', 'lawsuit', 'ban', 'safety', 'ethics', 'government', 'congress', 'eu ai act', 'copyright', 'privacy', 'bias'],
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

function formatRelativeTime(date) {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
}

function hashId(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return `n_${Math.abs(h)}`;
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
      url: link,
      publishedAt: date.toISOString(),
      time: formatRelativeTime(date),
      category: classifyCategory(`${title} ${summary}`),
    };
  }).filter(n => n.title && n.url);
}

async function fetchGoogleNews(query) {
  const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' when:5d')}&hl=en-US&gl=US&ceid=US:en`;
  // Use allorigins CORS proxy to fetch raw XML, parse natively (no rss2json dependency)
  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(rssUrl)}`;
  const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Google News HTTP ${res.status}`);
  const xmlText = await res.text();
  if (!xmlText.includes('<item')) throw new Error('Google News: invalid RSS response');
  return parseGoogleNewsRss(xmlText);
}

// ── Source 2: Hacker News Algolia ──────────────────────────────────────────
async function fetchHackerNews(query) {
  const fiveDaysAgo = Math.floor((Date.now() - 5 * 24 * 60 * 60 * 1000) / 1000);
  const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=20&numericFilters=created_at_i>${fiveDaysAgo}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HN HTTP ${res.status}`);
  const data = await res.json();
  return (data.hits || []).map(hit => {
    const title = hit.title || hit.story_title || '';
    const link = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
    const date = hit.created_at ? new Date(hit.created_at) : new Date();
    const pts = hit.points || 0, cmts = hit.num_comments || 0;
    const summary = `${pts} points, ${cmts} comments on HN. ${hit.story_text ? stripHtml(hit.story_text).slice(0, 200) : ''}`.trim();
    return { id: hashId(`hn_${hit.objectID}`), title, summary, source: 'Hacker News', url: link, publishedAt: date.toISOString(), time: formatRelativeTime(date), category: classifyCategory(`${title} ${summary}`), points: pts, comments: cmts };
  }).filter(n => n.title && n.url);
}

// ── Source 3: Reddit r/artificial + r/MachineLearning (direct JSON API) ───
async function fetchRedditAI() {
  const subs = ['artificial', 'MachineLearning', 'LocalLLaMA', 'singularity'];
  const sub = subs[Math.floor(Math.random() * subs.length)];
  const url = `https://www.reddit.com/r/${sub}/hot.json?limit=20&raw_json=1`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'AI-Bloomberg/1.0 (news dashboard; +https://github.com/ai-bloomberg)' },
  });
  if (!res.ok) throw new Error(`Reddit HTTP ${res.status}`);
  const json = await res.json();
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
async function fetchTechRSS() {
  // Pick 2 random feeds per refresh to distribute load
  const shuffled = [...TECH_RSS_FEEDS].sort(() => Math.random() - 0.5);
  const picks = shuffled.slice(0, 2);

  const results = await Promise.allSettled(picks.map(async (feed) => {
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`${feed.name} HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok') throw new Error(`rss2json ${feed.name}: ${data.message}`);
    return (data.items || [])
      .filter(item => {
        const title = (item.title || '').replace(/\s+/g, ' ').trim();
        const descRaw = stripHtml(item.description || item.content || '');
        return isAIRelevant(title, descRaw);
      })
      .slice(0, 12)
      .map(item => {
        const title = (item.title || '').replace(/\s+/g, ' ').trim();
        const link = item.link || '';
        const pubDate = item.pubDate || '';
        const descRaw = item.description || item.content || '';
        const summary = stripHtml(descRaw).slice(0, 280);
        const date = pubDate ? new Date(pubDate) : new Date();
        return {
          id: hashId(link || title),
          title: title.slice(0, 200),
          summary: summary || title,
          source: feed.name,
          url: link,
          publishedAt: date.toISOString(),
          time: formatRelativeTime(date),
          category: classifyCategory(`${title} ${summary}`),
        };
      })
      .filter(n => n.title && n.url);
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
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`ArXiv HTTP ${res.status}`);
  const xmlText = await res.text();
  return parseArxivAtom(xmlText);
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

// ── Cache ──────────────────────────────────────────────────────────────────
function readCache(key) {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY}:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch { return null; }
}

function writeCache(key, data) {
  try { localStorage.setItem(`${CACHE_KEY}:${key}`, JSON.stringify({ timestamp: Date.now(), data })); } catch {}
}

// ── Main export ────────────────────────────────────────────────────────────
export async function searchAINews(query = '') {
  // Pick a dynamic query if none specified
  const useQuery = query.trim() || getNextQuery();
  const cacheKey = useQuery.toLowerCase().slice(0, 60);

  const cached = readCache(cacheKey);
  if (cached) return cached;

  // Fire all 5 sources in parallel — don't fail if some break
  const results = await Promise.allSettled([
    fetchGoogleNews(useQuery),
    fetchHackerNews(useQuery),
    fetchRedditAI(),
    fetchTechRSS(),
    fetchArxivAI(),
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

  writeCache(cacheKey, final);
  return final;
}

export const FALLBACK_NEWS = [];
