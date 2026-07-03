import { useState, useEffect, useCallback } from 'react';

const FREE_API_QUERIES = [
  'free API key',
  'free api key giveaway',
  'free openai api key',
  'free anthropic api key',
  'free claude api key',
  'free gpt api key',
  'api key free tier',
  'free api access',
  'api free credits',
  'free llm api',
];

// RSS sources that often cover API keys, free tiers, developer tools
const API_NEWS_FEEDS = [
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/technology-lab' },
  { name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/' },
];

function stripHtml(html) {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function hashId(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

function formatRelativeTime(date) {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// Check if article is about free API keys, tiers, credits, or developer access
function isFreeAPIRelevant(title, summary) {
  const text = `${title} ${summary}`.toLowerCase();
  const hasAPI = /\b(api|key|token|endpoint|sdk|developer|openai|anthropic|claude|gpt|gemini|mistral|llm|model|access)\b/.test(text);
  const hasFree = /\b(free|giveaway|promo|trial|credit|tier|open.?source|gratis|no.?cost|launch|release|new|available|announce|introducing|launching|get.?started)\b/.test(text);
  return hasAPI && hasFree;
}

// Fetch free API key news from Hacker News + tech RSS feeds
async function fetchFreeAPIPosts() {
  // Source A: Hacker News Algolia — search for free API key posts
  const hnPromise = (async () => {
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent('free API key')}&tags=story&hitsPerPage=15`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HN HTTP ${res.status}`);
    const data = await res.json();
    return (data.hits || []).map(hit => {
      const title = hit.title || hit.story_title || '';
      const link = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
      const date = hit.created_at ? new Date(hit.created_at) : new Date();
      const pts = hit.points || 0;
      return {
        id: hashId(`hn_api_${hit.objectID}`),
        title: title.slice(0, 200),
        summary: `${pts} points on HN`,
        source: 'Hacker News',
        url: link,
        publishedAt: date.toISOString(),
        time: formatRelativeTime(date),
      };
    }).filter(n => n.title && n.url);
  })();

  // Source B: Pick 2 RSS feeds and filter for API key related content
  const shuffled = [...API_NEWS_FEEDS].sort(() => Math.random() - 0.5);
  const picks = shuffled.slice(0, 2);
  const rssPromises = picks.map(async (feed) => {
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`${feed.name} HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok') return [];
    return (data.items || [])
      .filter(item => {
        const title = (item.title || '').replace(/\s+/g, ' ').trim();
        const descRaw = stripHtml(item.description || item.content || '');
        return isFreeAPIRelevant(title, descRaw);
      })
      .slice(0, 10)
      .map(item => {
        const title = (item.title || '').replace(/\s+/g, ' ').trim();
        const link = item.link || '';
        const descRaw = item.description || item.content || '';
        const summary = stripHtml(descRaw).slice(0, 280);
        const date = item.pubDate ? new Date(item.pubDate) : new Date();
        return {
          id: hashId(link || title),
          title: title.slice(0, 200),
          summary: summary || title,
          source: feed.name,
          url: link,
          publishedAt: date.toISOString(),
          time: formatRelativeTime(date),
        };
      })
      .filter(n => n.title && n.url);
  });

  const [hnResult, ...rssResults] = await Promise.allSettled([hnPromise, ...rssPromises]);
  const merged = [];
  if (hnResult.status === 'fulfilled') merged.push(...hnResult.value);
  for (const r of rssResults) {
    if (r.status === 'fulfilled') merged.push(...r.value);
  }
  return merged;
}

export function FreeAPIKey() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await fetchFreeAPIPosts();
      // Dedupe by title
      const seen = new Set();
      const deduped = results.filter(item => {
        const key = item.title.toLowerCase().slice(0, 60);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setPosts(deduped);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('FreeAPI fetch failed:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5 * 60 * 1000); // refresh every 5 min
    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Free API Keys</h3>
          <span className="text-[10px] text-slate-500">from HN + RSS</span>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[10px] text-slate-500">{lastUpdated.toLocaleTimeString()}</span>
          )}
          <button
            onClick={fetchData}
            disabled={loading}
            className="text-[10px] px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-400 transition-colors disabled:opacity-50"
          >
            {loading ? '...' : '↻'}
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && posts.length === 0 && (
        <div className="flex items-center justify-center py-8">
          <svg className="w-6 h-6 animate-spin text-emerald-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {/* Error */}
      {error && posts.length === 0 && (
        <div className="px-4 py-6 text-center">
          <p className="text-xs text-red-400">{error}</p>
          <button onClick={fetchData} className="mt-2 text-xs text-cyan-500 hover:underline">Retry</button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && posts.length === 0 && (
        <div className="px-4 py-8 text-center">
          <p className="text-xs text-slate-500">No free API key posts found right now.</p>
          <p className="text-[10px] text-slate-600 mt-1">Checking HN and tech RSS feeds for posts about free API keys, trials, credits...</p>
        </div>
      )}

      {/* Posts */}
      {posts.length > 0 && (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/50 max-h-[500px] overflow-y-auto">
          {posts.map(post => (
            <a
              key={post.id}
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-start gap-2">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-bold flex-shrink-0 mt-0.5">
                  🔑
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                    {post.title}
                  </p>
                  {post.summary && post.summary !== post.title && (
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">
                      {post.summary}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] text-cyan-500 font-mono">{post.source}</span>
                    <span className="text-[10px] text-slate-500">•</span>
                    <span className="text-[10px] text-slate-500">{post.time}</span>
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800">
        <span className="text-[10px] text-slate-500">
          {posts.length} posts • Keywords: free API key, giveaway, trial, credits
        </span>
      </div>
    </div>
  );
}
