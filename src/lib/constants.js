/**
 * Shared constants — single source of truth.
 * Used by: CategoryTabs, SearchBar, search.js, useMarketData, useTickerData, useWeb3Trending
 */

// ── Categories ───────────────────────────────────────────────────────────

/** News-only categories used for classification and search filters */
export const NEWS_CATEGORIES = [
  'Models', 'Companies', 'Research', 'Tools', 'Policy',
  'Web3', 'AI Agents', 'DeFi', 'General',
];

/** All categories including special views (tabs, navigation) */
export const ALL_CATEGORIES = [
  'All', 'Models', 'Companies', 'Research', 'Tools', 'Policy',
  'Web3', 'AI Agents', 'DeFi',
  'Bookmarks', 'Compare', 'Benchmarks', 'Free API Key', 'HF Models', 'Agent Tracker',
];

// ── News Sources ─────────────────────────────────────────────────────────

export const NEWS_SOURCES = [
  'Google News', 'Hacker News', 'Reddit', 'arXiv',
  'TechCrunch', 'MIT Tech Review', 'The Verge', 'Ars Technica',
  'CoinDesk', 'The Block', 'Decrypt', 'Blockworks',
];

// ── Crypto Assets ────────────────────────────────────────────────────────

/** CoinGecko ids + symbols + CoinCap slugs. Superset for market data & ticker. */
export const CRYPTO_IDS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', coincap: 'bitcoin' },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', coincap: 'ethereum' },
  { id: 'solana', symbol: 'SOL', name: 'Solana', coincap: 'solana' },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', coincap: 'binance-coin' },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', coincap: 'xrp' },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', coincap: 'cardano' },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', coincap: 'dogecoin' },
  { id: 'avalanche-2', symbol: 'AVAX', name: 'Avalanche', coincap: 'avalanche' },
  { id: 'matic-network', symbol: 'POL', name: 'Polygon', coincap: 'polygon' },
  { id: 'arbitrum', symbol: 'ARB', name: 'Arbitrum', coincap: 'arbitrum' },
  { id: 'optimism', symbol: 'OP', name: 'Optimism', coincap: 'optimism' },
];

// ── L1/L2 Chains for DeFi TVL ───────────────────────────────────────────

export const L1L2_CHAINS = [
  'Ethereum', 'Solana', 'Avalanche', 'Polygon', 'Arbitrum',
  'Optimism', 'BSC', 'Base', 'Sui', 'Aptos',
];

// ── AI Companies (stock sentiment) ───────────────────────────────────────

export const AI_STOCKS = [
  { symbol: 'NVDA', name: 'NVIDIA', aliases: ['nvidia', 'cuda', 'h100', 'b200', 'blackwell'] },
  { symbol: 'MSFT', name: 'Microsoft', aliases: ['microsoft', 'azure ai', 'copilot'] },
  { symbol: 'GOOGL', name: 'Alphabet', aliases: ['google', 'deepmind', 'gemini', 'alphabet'] },
  { symbol: 'META', name: 'Meta', aliases: ['meta', 'llama', 'meta ai'] },
  { symbol: 'AAPL', name: 'Apple', aliases: ['apple', 'apple intelligence'] },
  { symbol: 'AMZN', name: 'Amazon', aliases: ['amazon', 'aws ai', 'bedrock'] },
  { symbol: 'TSLA', name: 'Tesla', aliases: ['tesla', 'optimus', 'fsd'] },
  { symbol: 'AMD', name: 'AMD', aliases: ['amd', 'ryzen', 'instinct'] },
];

// ── CORS Proxies ─────────────────────────────────────────────────────────

export const CORS_PROXIES = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
];

// ── Category Keywords (news classification) ──────────────────────────────

export const CATEGORY_KEYWORDS = {
  Models: ['gpt', 'claude', 'gemini', 'llama', 'mistral', 'model', 'llm', 'foundation model', 'multimodal', 'diffusion', 'sora', 'midjourney', 'stable diffusion', 'qwen', 'deepseek'],
  Companies: ['openai', 'anthropic', 'google', 'microsoft', 'meta', 'nvidia', 'apple', 'amazon', 'tesla', 'xai', 'deepmind', 'mistral ai', 'hugging face', 'cohere', 'startup', 'funding', 'acquisition', 'ipo', 'samsung', 'intel'],
  Research: ['research', 'paper', 'arxiv', 'study', 'benchmark', 'scaling', 'training', 'fine-tune', 'rlhf', 'breakthrough', 'discover', 'science'],
  Tools: ['tool', 'app', 'release', 'launch', 'available', 'open source', 'github', 'sdk', 'api', 'framework', 'library', 'plugin', 'extension', 'agent'],
  Policy: ['policy', 'regulation', 'law', 'lawsuit', 'ban', 'safety', 'ethics', 'government', 'congress', 'eu ai act', 'copyright', 'privacy', 'bias'],
  Web3: ['web3', 'blockchain', 'defi', 'nft', 'dao', 'token', 'ethereum', 'solana', 'crypto', 'bitcoin', 'l2', 'layer 2', 'smart contract', 'dapp', 'wallet', 'staking', 'airdrop', 'dex', 'amm'],
  'AI Agents': ['ai agent', 'agent framework', 'langchain', 'autogpt', 'crewai', 'agentgpt', 'autonomous agent', 'tool use', 'function calling', 'agent memory', 'multi-agent', 'agent orchestration'],
  DeFi: ['defi', 'yield farming', 'liquidity pool', 'amm', 'dex', 'uniswap', 'aave', 'compound', 'maker', 'curve', 'lending protocol', 'flash loan', 'tvl', 'total value locked', 'swap', 'vault'],
};

// ── Sentiment Words ──────────────────────────────────────────────────────

export const SENTIMENT_WORDS = {
  pos: ['surge', 'rally', 'gain', 'rise', 'jump', 'soar', 'boom', 'profit', 'record', 'upgrade', 'outperform', 'beat', 'strong', 'bullish', 'growth', 'partner', 'launch', 'invest', 'acquire', 'milestone'],
  neg: ['drop', 'fall', 'decline', 'crash', 'loss', 'downgrade', 'underperform', 'miss', 'weak', 'bearish', 'layoff', 'sue', 'ban', 'risk', 'concern', 'hack', 'delay', 'fail'],
};
