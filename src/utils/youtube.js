// YouTube search utilities — public APIs (no key required) with fallback chain.
// Primary: Piped API → Invidious API → r.jina.ai scrape

import { sanitizeQuery, sanitizeJinaText } from './sanitize';
import { safeFetch } from './safeFetch';

const PIPED_INSTANCES = [
  'https://api.piped.private.coffee',
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.adminforge.de',
];

const INVIDIOUS_INSTANCES = [
  'https://inv.zoomerville.com',
  'https://invidious.materialio.us',
  'https://vid.puffyan.us',
  'https://invidious.fdn.fr',
];

// Curated AI/Web3 YouTube channels for quick suggestions
// NOTE: Must not duplicate entries from YOUTUBE_PRESETS (Two Minute Papers, AI Explained,
// Bankless, Coin Bureau are already in presets)
export const SUGGESTED_CHANNELS = [
  { name: 'Matt Wolfe', query: 'Matt Wolfe AI tools', icon: '🔧' },
  { name: 'Yannic Kilcher', query: 'Yannic Kilcher ML paper', icon: '📄' },
  { name: 'The Defiant', query: 'The Defiant DeFi news', icon: '🛡️' },
  { name: 'Lex Fridman', query: 'Lex Fridman AI podcast', icon: '🎙️' },
  { name: 'All About AI', query: 'All About AI latest', icon: '🤖' },
  { name: 'a16z crypto', query: 'a16z crypto web3', icon: '🔗' },
  { name: 'Andrej Karpathy', query: 'Andrej Karpathy AI', icon: '🧪' },
  { name: '3Blue1Brown', query: '3Blue1Brown math neural', icon: '📐' },
  { name: 'Sentdex', query: 'Sentdex Python ML', icon: '🐍' },
  { name: 'The AI Advantage', query: 'The AI Advantage latest', icon: '⚡' },
];

/**
 * Search YouTube videos via public APIs with instance fallback.
 * Returns normalized video objects or empty array on total failure.
 */
export async function searchYouTube(query, maxResults = 20, signal) {
  const safeQuery = sanitizeQuery(query);
  if (!safeQuery) return [];

  const errors = [];
  const fetchOpts = (timeout) => ({
    signal: signal || AbortSignal.timeout(timeout),
  });

  // Try Piped instances first (most reliable JSON API)
  for (const instance of PIPED_INSTANCES) {
    try {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const url = `${instance}/search?q=${encodeURIComponent(safeQuery)}&filter=videos`;
      const res = await safeFetch(url, fetchOpts(10000));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = data.items || data;
      if (!Array.isArray(items)) throw new Error('Invalid Piped response');

      return items
        .filter(item => (item.type === 'stream' || item.url?.includes('/watch')) && item.url)
        .slice(0, maxResults)
        .map(normalizePipedItem);
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      errors.push(`piped ${instance}: ${err.message}`);
    }
  }

  // Try Invidious instances
  for (const instance of INVIDIOUS_INSTANCES) {
    try {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const url = `${instance}/api/v1/search?q=${encodeURIComponent(safeQuery)}&type=video&sort_by=relevance`;
      const res = await safeFetch(url, fetchOpts(8000));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('Invalid Invidious response');

      return data
        .filter(item => item.type === 'video' && item.videoId)
        .slice(0, maxResults)
        .map(normalizeInvidiousItem);
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      errors.push(`invidious ${instance}: ${err.message}`);
    }
  }

  // Last resort: r.jina.ai scrape
  try {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    return await searchYouTubeViaJina(safeQuery, maxResults, signal);
  } catch (err) {
    if (err.name === 'AbortError') throw err;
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

async function searchYouTubeViaJina(query, maxResults, signal) {
  const url = `https://r.jina.ai/https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  const res = await safeFetch(url, {
    signal: signal || AbortSignal.timeout(15000),
    headers: { 'Accept': 'text/plain' },
  });
  if (!res.ok) throw new Error(`Jina HTTP ${res.status}`);
  const rawText = await res.text();
  const text = sanitizeJinaText(rawText);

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
    const ctxStart = Math.max(0, idx - 400);
    const ctxEnd = Math.min(text.length, idx + 200);
    const ctx = text.slice(ctxStart, ctxEnd);

    // Look for markdown link pattern [Title](...) — try multiple patterns
    let title = null;
    // Pattern 1: standard markdown link
    const linkMatch = ctx.match(/\[([^\]]{8,200})\]\(https?:\/\/[^)]*watch\?v=[^)]*\)/);
    if (linkMatch) title = cleanTitle(linkMatch[1]);

    // Pattern 2: title before the URL on same or nearby line
    if (!title) {
      const lineMatch = ctx.match(/([^[\n]{8,120})\s*(?:\n|)\s*\[?\s*https?:\/\/[^)]*watch\?v=/);
      if (lineMatch) {
        const candidate = lineMatch[1].trim();
        if (candidate && !candidate.match(/^https?:/) && candidate.length > 5) {
          title = cleanTitle(candidate);
        }
      }
    }

    // Pattern 3: Look for text between link markers
    if (!title) {
      const altMatch = ctx.match(/(?:^|\n)\s*(.{8,120})\s*\n.*?watch\?v=/);
      if (altMatch) title = cleanTitle(altMatch[1]);
    }

    title = title || `Video ${id}`;

    // Try to extract channel name
    const channelMatch = ctx.match(/(?:by |channel:?\s*|uploader:?\s*)([A-Z][^\n[\]]{2,40})/i);
    const channel = channelMatch ? cleanTitle(channelMatch[1]) : '';

    videos.push({
      videoId: id,
      title,
      channel,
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
    .replace(/\s+/g, ' ')
    .trim();
}
