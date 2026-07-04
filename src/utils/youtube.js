// YouTube search utilities — public APIs (no key required) with fallback chain.
// Primary: Piped API → Invidious API → r.jina.ai scrape

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.adminforge.de',
  'https://api.piped.projectsegfau.lt',
];

const INVIDIOUS_INSTANCES = [
  'https://vid.puffyan.us',
  'https://invidious.fdn.fr',
  'https://invidious.privacyredirect.com',
  'https://yt.artemislena.eu',
];

// Curated AI/Web3 YouTube channels for quick suggestions
export const SUGGESTED_CHANNELS = [
  { name: 'Two Minute Papers', query: 'Two Minute Papers AI', icon: '🎓' },
  { name: 'AI Explained', query: 'AI Explained latest', icon: '🧠' },
  { name: 'Matt Wolfe', query: 'Matt Wolfe AI tools', icon: '🔧' },
  { name: 'Yannic Kilcher', query: 'Yannic Kilcher ML paper', icon: '📄' },
  { name: 'Coin Bureau', query: 'Coin Bureau crypto news', icon: '🪙' },
  { name: 'Bankless', query: 'Bankless Web3 DeFi', icon: '🏦' },
  { name: 'The Defiant', query: 'The Defiant DeFi news', icon: '🛡️' },
  { name: 'Lex Fridman', query: 'Lex Fridman AI podcast', icon: '🎙️' },
  { name: 'All About AI', query: 'All About AI latest', icon: '🤖' },
  { name: 'a16z crypto', query: 'a16z crypto web3', icon: '🔗' },
];

/**
 * Search YouTube videos via public APIs with instance fallback.
 * Returns normalized video objects or empty array on total failure.
 */
export async function searchYouTube(query, maxResults = 20) {
  if (!query?.trim()) return [];

  const errors = [];

  // Try Piped instances first (most reliable JSON API)
  for (const instance of PIPED_INSTANCES) {
    try {
      const url = `${instance}/search?q=${encodeURIComponent(query)}&filter=videos`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = data.items || data;
      if (!Array.isArray(items)) throw new Error('Invalid Piped response');

      return items
        .filter(item => (item.type === 'stream' || item.url?.includes('/watch')) && item.url)
        .slice(0, maxResults)
        .map(normalizePipedItem);
    } catch (err) {
      errors.push(`piped ${instance}: ${err.message}`);
    }
  }

  // Try Invidious instances
  for (const instance of INVIDIOUS_INSTANCES) {
    try {
      const url = `${instance}/api/v1/search?q=${encodeURIComponent(query)}&type=video&sort_by=relevance`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Invalid Invidious response');

      return data
        .filter(item => item.type === 'video' && item.videoId)
        .slice(0, maxResults)
        .map(normalizeInvidiousItem);
    } catch (err) {
      errors.push(`invidious ${instance}: ${err.message}`);
    }
  }

  // Last resort: r.jina.ai scrape
  try {
    return await searchYouTubeViaJina(query, maxResults);
  } catch (err) {
    errors.push(`jina: ${err.message}`);
  }

  console.warn('YouTube search: all sources failed', errors);
  return [];
}

// ── Normalizers ────────────────────────────────────────────────────────────

function normalizePipedItem(item) {
  const videoId = extractIdFromUrl(item.url);
  return {
    videoId,
    title: item.title || 'Untitled',
    channel: item.uploaderName || 'Unknown',
    channelId: extractChannelId(item.uploaderUrl),
    thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    duration: formatDuration(item.duration),
    durationSeconds: item.duration || 0,
    views: formatViewCount(item.views),
    viewsRaw: item.views || 0,
    publishedText: item.uploadedDate || '',
    verified: !!item.uploaderVerified,
  };
}

function normalizeInvidiousItem(item) {
  return {
    videoId: item.videoId,
    title: item.title || 'Untitled',
    channel: item.author || 'Unknown',
    channelId: item.authorId || '',
    thumbnail: getBestThumbnail(item.videoThumbnails, item.videoId),
    duration: formatDuration(item.lengthSeconds),
    durationSeconds: item.lengthSeconds || 0,
    views: formatViewCount(item.viewCount),
    viewsRaw: item.viewCount || 0,
    publishedText: item.publishedText || '',
    verified: false,
  };
}

// ── r.jina.ai fallback (scrape YouTube search page) ───────────────────────

async function searchYouTubeViaJina(query, maxResults) {
  const url = `https://r.jina.ai/https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  const text = await res.text();

  const videos = [];
  const seen = new Set();

  // Extract video IDs from watch links
  const videoIdPattern = /watch\?v=([a-zA-Z0-9_-]{11})/g;
  let match;

  while ((match = videoIdPattern.exec(text)) !== null && videos.length < maxResults) {
    const id = match[1];
    if (seen.has(id)) continue;
    seen.add(id);

    // Try to extract title from surrounding markdown context
    const idx = match.index;
    const ctxStart = Math.max(0, idx - 300);
    const ctxEnd = Math.min(text.length, idx + 100);
    const ctx = text.slice(ctxStart, ctxEnd);

    // Look for markdown link pattern [Title](...)
    const linkMatch = ctx.match(/\[([^\]]{8,120})\]\(https?:\/\/[^)]*watch\?v=[^)]*\)/);
    const title = linkMatch ? cleanTitle(linkMatch[1]) : `Video ${id}`;

    videos.push({
      videoId: id,
      title,
      channel: '',
      channelId: '',
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      duration: '',
      durationSeconds: 0,
      views: '',
      viewsRaw: 0,
      publishedText: '',
      verified: false,
    });
  }

  return videos;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function extractIdFromUrl(url) {
  if (!url) return '';
  // Piped URLs like /watch?v=VIDEO_ID
  const match = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (match) return match[1];
  // Or just the path segment
  const pathMatch = url.match(/\/watch\/([a-zA-Z0-9_-]{11})/);
  return pathMatch ? pathMatch[1] : '';
}

function extractChannelId(url) {
  if (!url) return '';
  const match = url.match(/\/channel\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : '';
}

function getBestThumbnail(thumbnails, videoId) {
  if (Array.isArray(thumbnails) && thumbnails.length > 0) {
    const preferred =
      thumbnails.find(t => t.quality === 'medium') ||
      thumbnails.find(t => t.quality === 'high') ||
      thumbnails[0];
    return preferred.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatViewCount(count) {
  if (!count) return '';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

function cleanTitle(raw) {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
}
