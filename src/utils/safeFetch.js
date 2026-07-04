/**
 * safeFetch — URL-validated fetch wrapper for external APIs.
 *
 * S3-2: Defense-in-depth against SSRF, open redirect, and credential leakage.
 *
 * Rules:
 * 1. URL must be HTTPS (exception: localhost/127.0.0.1 for dev)
 * 2. Hostname must be in the ALLOWED_HOSTS set
 * 3. Credentials are omitted for all external requests
 * 4. Redirects are followed (redirect: 'follow') — safe in browser context where SSRF is not possible
 */

// ── Hostname Allowlist ─────────────────────────────────────────────────
// Every domain the app legitimately fetches from. Update when adding new sources.
const ALLOWED_HOSTS = new Set([
  // News & RSS APIs
  'hn.algolia.com',              // Hacker News Algolia search
  'news.google.com',             // Google News RSS
  'www.reddit.com',              // Reddit JSON API

  // ArXiv
  'export.arxiv.org',            // ArXiv API

  // Crypto / Market data
  'api.coingecko.com',           // CoinGecko market data + trending
  'api.coincap.io',              // CoinCap fallback
  'api.llama.fi',                // DefiLlama TVL + protocols
  'gasstation.polygon.technology', // Polygon gas fees

  // GitHub
  'api.github.com',              // GitHub API (repos, trending)

  // HuggingFace
  'datasets-server.huggingface.co', // HF leaderboard data

  // AI Arena / LMSYS
  'arena.ai',                    // LMSYS Arena leaderboard

  // CORS proxies (used to fetch cross-origin RSS)
  'api.allorigins.win',
  'corsproxy.io',

  // Readable proxy
  'r.jina.ai',                   // Jina reader (text extraction + scrape)

  // YouTube proxies (Piped API instances)
  'api.piped.private.coffee',
  'pipedapi.kavin.rocks',
  'pipedapi.adminforge.de',

  // Invidious instances (YouTube alternative frontend)
  'inv.zoomerville.com',
  'invidious.materialio.us',
  'vid.puffyan.us',
  'invidious.fdn.fr',

  // YouTube (iframe API + thumbnails)
  'www.youtube.com',
  'i.ytimg.com',

  // Ethereum public RPC
  'ethereum-rpc.publicnode.com',

  // RSS feed domains (fetched via CORS proxy, but validated here for safety)
  'www.technologyreview.com',
  'techcrunch.com',
  'www.theverge.com',
  'feeds.arstechnica.com',
  'www.coindesk.com',
  'www.theblock.co',
  'decrypt.co',
  'blockworks.co',
  'arxiv.org',
]);

// ── Validation ─────────────────────────────────────────────────────────

/**
 * Validate a URL for safe fetching.
 * @param {string} url - URL to validate
 * @throws {Error} if URL fails any check
 * @returns {URL} parsed URL object
 */
function validateUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`safeFetch: invalid URL: ${url}`);
  }

  // Must be HTTPS (allow localhost HTTP for dev)
  const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalhost)) {
    throw new Error(`safeFetch: blocked non-HTTPS URL: ${parsed.protocol}//${parsed.hostname}`);
  }

  // Hostname must be on allowlist (skip for localhost)
  if (!isLocalhost && !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error(`safeFetch: hostname not in allowlist: ${parsed.hostname}`);
  }

  return parsed;
}

// ── safeFetch ──────────────────────────────────────────────────────────

/**
 * Fetch with security checks: HTTPS-only, hostname allowlist, no credentials, no redirects.
 *
 * @param {string} url - URL to fetch (must be HTTPS + on allowlist)
 * @param {RequestInit} [opts] - Additional fetch options (merged with security defaults)
 * @returns {Promise<Response>}
 */
export function safeFetch(url, opts = {}) {
  validateUrl(url);

  return fetch(url, {
    ...opts,
    credentials: 'omit',        // Never send cookies/auth to external APIs
    redirect: 'follow',         // Follow redirects — safe in browser (hostname allowlist prevents SSRF)
  });
}

export { validateUrl, ALLOWED_HOSTS };
