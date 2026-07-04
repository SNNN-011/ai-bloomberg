/**
 * YouTube preset streams — curated live/educational channels for AI & Web3.
 * Each preset: { id, label, category, videoId?, channelUrl?, description }
 */

export const PRESET_CATEGORIES = [
  { id: 'ai-news', label: 'AI News', color: 'cyan' },
  { id: 'web3', label: 'Web3', color: 'purple' },
  { id: 'coding', label: 'Coding', color: 'green' },
  { id: 'crypto', label: 'Crypto', color: 'amber' },
];

export const YOUTUBE_PRESETS = [
  // AI News
  {
    id: 'two-min-papers',
    label: 'Two Minute Papers',
    category: 'ai-news',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@TwoMinutePapers',
    description: 'AI research explained simply',
    searchQuery: 'Two Minute Papers AI',
  },
  {
    id: 'ai-explained',
    label: 'AI Explained',
    category: 'ai-news',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@aiexplained-official',
    description: 'Deep dives into AI models',
    searchQuery: 'AI Explained latest',
  },
  {
    id: 'the-ai-news',
    label: 'AI News Daily',
    category: 'ai-news',
    videoId: null,
    channelUrl: null,
    description: 'Latest AI developments',
    searchQuery: 'artificial intelligence news today',
  },

  // Web3
  {
    id: 'bankless',
    label: 'Bankless',
    category: 'web3',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@Bankless',
    description: 'Web3 & DeFi deep dives',
    searchQuery: 'Bankless latest',
  },
  {
    id: 'whiteboard-crypto',
    label: 'Whiteboard Crypto',
    category: 'web3',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@WhiteboardCrypto',
    description: 'Web3 concepts explained',
    searchQuery: 'Whiteboard Crypto latest',
  },

  // Coding
  {
    id: 'fireship',
    label: 'Fireship',
    category: 'coding',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@Fireship',
    description: 'Fast-paced dev tutorials',
    searchQuery: 'Fireship latest',
  },
  {
    id: 'the-coding-train',
    label: 'The Coding Train',
    category: 'coding',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@TheCodingTrain',
    description: 'Creative coding & AI experiments',
    searchQuery: 'Coding Train AI',
  },

  // Crypto
  {
    id: 'coin-bureau',
    label: 'Coin Bureau',
    category: 'crypto',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@CoinBureau',
    description: 'Crypto analysis & reviews',
    searchQuery: 'Coin Bureau latest',
  },
  {
    id: 'digital-asset-news',
    label: 'Digital Asset News',
    category: 'crypto',
    videoId: null,
    channelUrl: 'https://www.youtube.com/@DigitalAssetNews',
    description: 'Daily crypto market updates',
    searchQuery: 'crypto market news today',
  },
];

// ── Custom URL persistence ─────────────────────────────────────────────────

const CUSTOM_URLS_KEY = 'yt-custom-presets';

/**
 * Load user-saved custom presets from localStorage.
 * Returns array of { id, label, url, addedAt }.
 */
export function loadCustomPresets() {
  try {
    const raw = localStorage.getItem(CUSTOM_URLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Save a custom preset URL. Returns the new preset object.
 */
export function saveCustomPreset(url, label) {
  const presets = loadCustomPresets();
  const id = `custom-${Date.now()}`;
  const preset = {
    id,
    label: label || extractLabelFromUrl(url),
    url,
    addedAt: Date.now(),
  };
  presets.unshift(preset);
  const trimmed = presets.slice(0, 20);
  try {
    localStorage.setItem(CUSTOM_URLS_KEY, JSON.stringify(trimmed));
  } catch { /* quota exceeded */ }
  return preset;
}

/**
 * Remove a custom preset by id.
 */
export function removeCustomPreset(id) {
  const presets = loadCustomPresets().filter(p => p.id !== id);
  try {
    localStorage.setItem(CUSTOM_URLS_KEY, JSON.stringify(presets));
  } catch { /* noop */ }
  return presets;
}

function extractLabelFromUrl(url) {
  if (!url) return 'Custom Stream';
  try {
    const u = new URL(url);
    const v = u.searchParams.get('v');
    if (v) return `Video ${v.slice(0, 6)}…`;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1].replace(/[-_]/g, ' ');
  } catch { /* invalid URL */ }
  return 'Custom Stream';
}
