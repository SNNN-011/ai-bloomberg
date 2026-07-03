// Dynamic data extraction from live news feeds.
// Extracts trending topics, company mentions, and sentiment — all from real data.

// ── Company registry ──────────────────────────────────────────────────────────
const AI_COMPANIES = [
  { name: 'OpenAI', aliases: ['openai', 'gpt-4', 'gpt-5', 'chatgpt', 'sora', 'dall-e', 'o1', 'o3', 'o4'], symbol: 'OAI', sector: 'Foundation Models' },
  { name: 'Anthropic', aliases: ['anthropic', 'claude', 'claude 3', 'claude 4', 'constitutional ai'], symbol: 'ANTH', sector: 'Foundation Models' },
  { name: 'Google DeepMind', aliases: ['google', 'deepmind', 'gemini', 'gemma', 'palm', 'alphabet'], symbol: 'GOOG', sector: 'Foundation Models' },
  { name: 'Meta AI', aliases: ['meta', 'llama', 'meta ai', 'fair'], symbol: 'META', sector: 'Open Source' },
  { name: 'Mistral AI', aliases: ['mistral', 'mixtral'], symbol: 'MIST', sector: 'Foundation Models' },
  { name: 'NVIDIA', aliases: ['nvidia', 'cuda', 'h100', 'b200', 'blackwell', 'hopper'], symbol: 'NVDA', sector: 'Hardware' },
  { name: 'Microsoft', aliases: ['microsoft', 'azure ai', 'copilot', 'bing ai'], symbol: 'MSFT', sector: 'Enterprise' },
  { name: 'Hugging Face', aliases: ['hugging face', 'huggingface', 'hugging'], symbol: 'HUGG', sector: 'Platform' },
  { name: 'xAI', aliases: ['xai', 'grok', 'x.ai'], symbol: 'XAI', sector: 'Foundation Models' },
  { name: 'Cohere', aliases: ['cohere', 'command r'], symbol: 'COHR', sector: 'Enterprise' },
  { name: 'Stability AI', aliases: ['stability ai', 'stable diffusion', 'sdxl', 'stablediffusion'], symbol: 'STAB', sector: 'Generative Media' },
  { name: 'Midjourney', aliases: ['midjourney', 'mj'], symbol: 'MIDJ', sector: 'Generative Media' },
  { name: 'Perplexity', aliases: ['perplexity', 'perplexity ai'], symbol: 'PPLX', sector: 'Search' },
  { name: 'Runway', aliases: ['runway', 'runway ml', 'gen-2', 'gen-3'], symbol: 'RWAI', sector: 'Generative Media' },
  { name: 'Hume AI', aliases: ['hume', 'hume ai'], symbol: 'HUME', sector: 'Emotional AI' },
  { name: 'ElevenLabs', aliases: ['elevenlabs', 'eleven labs'], symbol: '11LA', sector: 'Voice AI' },
  { name: 'MosaicML', aliases: ['mosaic', 'mosaicml', 'databricks'], symbol: 'DBX', sector: 'Training' },
  { name: 'Scale AI', aliases: ['scale ai', 'scale'], symbol: 'SCLE', sector: 'Data/Infra' },
  { name: 'Apple', aliases: ['apple', 'apple intelligence', 'on-device ai'], symbol: 'AAPL', sector: 'Hardware' },
  { name: 'Amazon', aliases: ['amazon', 'aws ai', 'bedrock', 'alexa'], symbol: 'AMZN', sector: 'Cloud/Enterprise' },
];

// ── Topic keywords for trending detection ─────────────────────────────────────
const TOPIC_KEYWORDS = [
  'gpt-5', 'gpt-4', 'claude', 'gemini', 'llama', 'mistral', 'grok', 'sora',
  'stable diffusion', 'midjourney', 'open source', 'agi', 'alignment',
  'fine-tuning', 'rlhf', 'reasoning', 'multimodal', 'agent', 'rag',
  'inference', 'quantization', 'distillation', 'benchmark', 'mmlu',
  'safety', 'regulation', 'eu ai act', 'copyright', 'deepfake',
  'diffusion', 'transformer', 'moe', 'mamba', 'state space',
  'edge ai', 'on-device', 'robotics', 'embodied', 'world model',
  'video generation', 'music generation', 'code generation', 'coding agent',
  'context window', 'long context', 'retrieval', 'embedding',
  'reinforcement learning', 'self-play', 'chain of thought', 'cot',
  'scaling law', 'chinchilla', 'data center', 'gpu', 'tpu',
  'regulation', 'safety', 'alignment', 'interpretable', 'explainable',
  'enterprise ai', 'ai startup', 'funding', 'valuation', 'ipo',
];

// ── Sentiment lexicons ────────────────────────────────────────────────────────
const POSITIVE_WORDS = new Set([
  'breakthrough', 'innovation', 'revolutionary', 'impressive', 'excellent',
  'outperform', 'surpass', 'best', 'leading', 'advanced', 'powerful',
  'efficient', 'fast', 'accurate', 'improved', 'upgrade', 'success',
  'launch', 'release', 'announce', 'partnership', 'milestone', 'record',
  'profit', 'growth', 'funding', 'invest', 'backed', 'valuation',
  'open-source', 'free', 'accessible', 'democratize', 'empower',
  'award', 'winner', 'top', 'superior', 'state-of-the-art', 'sota',
  'progress', 'advance', 'achieve', 'unlock', 'enable', 'transform',
]);

const NEGATIVE_WORDS = new Set([
  'fail', 'failure', 'crash', 'bug', 'vulnerability', 'exploit',
  'dangerous', 'risk', 'threat', 'concern', 'worry', 'fear',
  'ban', 'restrict', 'prohibit', 'lawsuit', 'sue', 'fine',
  'layoff', 'fired', 'shutdown', 'discontinue', 'deprecated',
  'slow', 'lag', 'behind', 'underperform', 'weak', 'poor',
  'controversy', 'scandal', 'misuse', 'abuse', 'harm', 'bias',
  'hallucinate', 'hallucination', 'error', 'inaccurate', 'wrong',
  'overpriced', 'expensive', 'costly', 'delay', 'postpone',
  'decline', 'drop', 'fall', 'loss', 'negative', 'criticize',
]);

// ── Core functions ────────────────────────────────────────────────────────────

/** Simple sentiment score: -1 (negative) to +1 (positive) */
export function analyzeSentiment(text) {
  if (!text) return { score: 0, label: 'neutral', positive: 0, negative: 0 };
  const words = text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').split(/\s+/);
  let pos = 0, neg = 0;
  for (const w of words) {
    if (POSITIVE_WORDS.has(w)) pos++;
    if (NEGATIVE_WORDS.has(w)) neg++;
  }
  const total = pos + neg;
  const score = total === 0 ? 0 : (pos - neg) / total;
  const label = score > 0.15 ? 'positive' : score < -0.15 ? 'negative' : 'neutral';
  return { score, label, positive: pos, negative: neg };
}

/** Batch sentiment for multiple texts */
export function batchSentiment(newsItems) {
  return newsItems.map(item => {
    const combined = `${item.title || ''} ${item.summary || ''}`;
    return { ...item, sentiment: analyzeSentiment(combined) };
  });
}

/** Get overall sentiment across all news */
export function overallSentiment(newsItems) {
  if (!newsItems.length) return { score: 0, label: 'neutral', positive: 0, negative: 0, neutral: 0 };
  const sentiments = newsItems.map(item => {
    const combined = `${item.title || ''} ${item.summary || ''}`;
    return analyzeSentiment(combined);
  });
  const pos = sentiments.filter(s => s.label === 'positive').length;
  const neg = sentiments.filter(s => s.label === 'negative').length;
  const neu = sentiments.filter(s => s.label === 'neutral').length;
  const avgScore = sentiments.reduce((a, s) => a + s.score, 0) / sentiments.length;
  const label = avgScore > 0.1 ? 'positive' : avgScore < -0.1 ? 'negative' : 'neutral';
  return { score: avgScore, label, positive: pos, negative: neg, neutral: neu, total: newsItems.length };
}

/** Extract company mentions and stats from news */
export function extractCompanies(newsItems) {
  const mentions = {};
  for (const company of AI_COMPANIES) {
    mentions[company.name] = { ...company, count: 0, recentArticles: [], sentimentSum: 0 };
  }

  for (const item of newsItems) {
    const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
    const sentiment = analyzeSentiment(`${item.title || ''} ${item.summary || ''}`);

    for (const company of AI_COMPANIES) {
      const matched = company.aliases.some(alias => text.includes(alias));
      if (matched) {
        mentions[company.name].count++;
        mentions[company.name].recentArticles.push(item);
        mentions[company.name].sentimentSum += sentiment.score;
      }
    }
  }

  return Object.values(mentions)
    .filter(c => c.count > 0)
    .map(c => ({
      ...c,
      sentiment: c.count > 0 ? c.sentimentSum / c.count : 0,
      change: formatSentimentChange(c.count > 0 ? c.sentimentSum / c.count : 0),
    }))
    .sort((a, b) => b.count - a.count);
}

/** Extract trending topics from news by keyword frequency */
export function extractTrendingTopics(newsItems) {
  const counts = {};

  for (const item of newsItems) {
    const text = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
    for (const topic of TOPIC_KEYWORDS) {
      if (text.includes(topic)) {
        counts[topic] = (counts[topic] || 0) + 1;
      }
    }
  }

  return Object.entries(counts)
    .map(([tag, posts]) => ({
      tag: tag.charAt(0).toUpperCase() + tag.slice(1),
      posts,
      postsFormatted: posts >= 1000 ? `${(posts / 1000).toFixed(1)}k` : String(posts),
    }))
    .sort((a, b) => b.posts - a.posts)
    .slice(0, 10);
}

/** Extract unique sources from news */
export function extractSources(newsItems) {
  const sourceCounts = {};
  for (const item of newsItems) {
    const src = item.source || 'Unknown';
    sourceCounts[src] = (sourceCounts[src] || 0) + 1;
  }
  return Object.entries(sourceCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

/** Create dynamic ticker items from news */
export function createTickerItems(newsItems) {
  const companies = extractCompanies(newsItems);
  return companies.slice(0, 12).map(c => ({
    symbol: c.symbol,
    name: c.name,
    change: c.change,
    positive: c.sentiment >= 0,
    mentions: c.count,
  }));
}

/** Summary stats from news */
export function computeStats(newsItems) {
  const companies = extractCompanies(newsItems);
  const topics = extractTrendingTopics(newsItems);
  const sources = extractSources(newsItems);
  const sentiment = overallSentiment(newsItems);
  const ticker = createTickerItems(newsItems);

  return { companies, topics, sources, sentiment, ticker, articleCount: newsItems.length };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatSentimentChange(score) {
  const pct = Math.round(Math.abs(score) * 10);
  if (score > 0.1) return `+${pct}%`;
  if (score < -0.1) return `-${pct}%`;
  return `${pct > 0 ? '+' : ''}${pct > 0 ? pct : 0}%`;
}
