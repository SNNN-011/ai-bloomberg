// GitHub trending fetcher.
// Primary: r.jina.ai proxy of github.com/trending (returns rendered markdown, no key needed).
// Fallback: GitHub Search API for repos created in the last week, sorted by stars.

import { fetchWithTimeout } from './fetch';
import { sanitizeJinaText } from './sanitize';

const JINA_URL = 'https://r.jina.ai/https://github.com/trending';
const GITHUB_SEARCH_URL = 'https://api.github.com/search/repositories';

function parseStars(text) {
  if (!text) return 0;
  const cleaned = String(text).replace(/,/g, '').trim();
  const m = cleaned.match(/([\d.]+)\s*([kKmM])?/);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  const suffix = (m[2] || '').toLowerCase();
  if (suffix === 'k') return Math.round(n * 1000);
  if (suffix === 'm') return Math.round(n * 1_000_000);
  return Math.round(n);
}

// Parse the markdown returned by r.jina.ai. The page renders each repo roughly as:
//   ## [owner / name](/owner/name)
//   description text
//   Python    342 stars today
// We split by repo heading and extract fields per block.
function parseJinaMarkdown(md) {
  if (!md || typeof md !== 'string') return [];

  // Split by "## " headers and keep blocks that start with a link.
  const blocks = md.split(/\n## /).slice(1);

  const repos = [];
  for (const block of blocks) {
    // Heading line example: "[ owner / name ](/owner/name)"
    const titleMatch = block.match(/^\[\s*([^/\]]+?)\s*\/\s*([^\]]+?)\s*\]\(([^)]+)\)/);
    if (!titleMatch) continue;

    const owner = titleMatch[1].trim();
    const name = titleMatch[2].trim();
    const href = titleMatch[3].trim();
    const fullName = `${owner}/${name}`;

    // Description: first non-empty line after the heading that isn't a link/metadata.
    const lines = block.split('\n').slice(1).map((l) => l.trim());
    let description = '';
    for (const line of lines) {
      if (!line) continue;
      if (line.startsWith('[') || line.startsWith('![')) continue;
      if (/^\d[\d,]*$/.test(line)) continue;
      if (/stars? today/i.test(line)) continue;
      if (/Built by/i.test(line)) continue;
      description = line;
      break;
    }

    // Stars today: number followed by "stars today".
    const todayMatch = block.match(/([\d,]+)\s*stars?\s*today/i);
    const starsToday = todayMatch ? parseStars(todayMatch[1]) : 0;

    // Total stars: largest standalone integer in the block (heuristic).
    const numbers = [...block.matchAll(/(?<![\w/])([\d][\d,.]*[kKmM]?)(?![\w/])/g)]
      .map((m) => parseStars(m[1]))
      .filter((n) => n >= 100);
    const stars = numbers.length ? Math.max(...numbers) : 0;

    // Language: usually appears as plain text near the stars line. Heuristic: short
    // capitalized token without spaces and not "Star" / "Sponsor".
    let language = '';
    for (const line of lines) {
      if (/^(Star|Sponsor|Built|Watch|Fork)/i.test(line)) continue;
      const m = line.match(/^([A-Za-z+#][\w+#.-]{0,20})$/);
      if (m && !['MIT', 'Apache', 'GPL'].includes(m[1])) {
        language = m[1];
        break;
      }
    }

    const url = href.startsWith('http') ? href : `https://github.com${href}`;

    repos.push({
      id: fullName.toLowerCase(),
      fullName,
      owner,
      name,
      description,
      url,
      stars,
      starsToday,
      language,
      source: 'github-trending',
    });
  }

  return repos;
}

async function fetchViaJina() {
  const res = await fetchWithTimeout(JINA_URL, { headers: { Accept: 'text/plain' } }, 15000);
  const rawMd = await res.text();
  const md = sanitizeJinaText(rawMd);
  const repos = parseJinaMarkdown(md);
  if (repos.length === 0) throw new Error('jina parsed 0 repos');
  return repos.slice(0, 25);
}

async function fetchViaSearchApi() {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const url = `${GITHUB_SEARCH_URL}?q=${encodeURIComponent(`created:>${since}`)}&sort=stars&order=desc&per_page=25`;
  const res = await fetchWithTimeout(url, { headers: { Accept: 'application/vnd.github+json' } }, 15000);
  const data = await res.json();
  return (data.items || []).map((it) => ({
    id: it.full_name.toLowerCase(),
    fullName: it.full_name,
    owner: it.owner?.login || '',
    name: it.name,
    description: it.description || '',
    url: it.html_url,
    stars: it.stargazers_count || 0,
    starsToday: 0, // not exposed by search API
    language: it.language || '',
    source: 'github-search',
  }));
}

export async function fetchTrending() {
  try {
    return await fetchViaJina();
  } catch (e) {
    console.warn('[github] jina failed, falling back to search API:', e.message);
    return await fetchViaSearchApi();
  }
}
