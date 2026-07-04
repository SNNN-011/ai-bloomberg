/**
 * Article fetcher — fetches full article text via r.jina.ai proxy.
 * Extracts first 2-3 key paragraphs for summary display.
 */

// Cache fetched articles in memory (per session)
const articleCache = new Map();

/**
 * Fetch full article text via r.jina.ai proxy.
 * Returns { paragraphs: string[], error?: string }
 * @param {string} url — original article URL
 */
export async function fetchArticle(url) {
  if (!url) return { paragraphs: [], error: 'No URL' };

  // Check cache
  if (articleCache.has(url)) return articleCache.get(url);

  try {
    const proxyUrl = `https://r.jina.ai/${url}`;
    const res = await fetch(proxyUrl, {
      signal: AbortSignal.timeout(15000),
      headers: { 'Accept': 'text/plain' },
    });

    if (!res.ok) {
      const result = { paragraphs: [], error: `HTTP ${res.status}` };
      articleCache.set(url, result);
      return result;
    }

    const text = await res.text();
    const cleaned = cleanArticleText(text);
    const paragraphs = extractKeyParagraphs(cleaned, 3);

    const result = { paragraphs };
    articleCache.set(url, result);
    return result;
  } catch (err) {
    const result = { paragraphs: [], error: err.name === 'AbortError' ? 'Timeout' : err.message };
    // Don't cache errors — allow retry
    return result;
  }
}

/**
 * Clean raw article text: remove noise lines, collapse whitespace.
 */
function cleanArticleText(text) {
  const lines = text.split('\n');
  const cleaned = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Skip empty, very short, or common noise patterns
    if (!trimmed) continue;
    if (trimmed.length < 20) continue;
    if (/^(Menu|Skip to|Sign up|Subscribe|Log in|Cookie|Advertisement|Loading)/i.test(trimmed)) continue;
    if (/^\[image\]|^!\[|^Image:|^Photo:/i.test(trimmed)) continue;
    if (/^(Share|Tweet|Pin|Email|Print)\b/i.test(trimmed)) continue;
    if (/^-{3,}|^\*{3,}|^_{3,}$/.test(trimmed)) continue;

    cleaned.push(trimmed);
  }

  return cleaned;
}

/**
 * Extract the first N substantial paragraphs from cleaned lines.
 * Merges short consecutive lines into paragraph blocks.
 */
function extractKeyParagraphs(lines, count = 3) {
  if (lines.length === 0) return [];

  const paragraphs = [];
  let current = [];

  for (const line of lines) {
    current.push(line);
    // A line ending with sentence-ending punctuation is a paragraph boundary
    if (/[.!?]$/.test(line) && current.join(' ').length > 80) {
      paragraphs.push(current.join(' '));
      current = [];
      if (paragraphs.length >= count) break;
    }
  }

  // Flush remaining
  if (current.length > 0 && paragraphs.length < count) {
    paragraphs.push(current.join(' '));
  }

  return paragraphs.slice(0, count);
}

/**
 * Clear the article cache (for memory management).
 */
export function clearArticleCache() {
  articleCache.clear();
}
