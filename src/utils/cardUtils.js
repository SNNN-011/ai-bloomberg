// Shared card utilities: source favicons, read time estimation

// Source favicon domains for source badges
export const SOURCE_FAVICON = {
  'Hacker News': 'https://news.ycombinator.com/favicon.ico',
  'ArXiv': 'https://arxiv.org/favicon.ico',
  'TechCrunch': 'https://techcrunch.com/favicon.ico',
  'The Verge': 'https://theverge.com/favicon.ico',
  'MIT Tech Review': 'https://technologyreview.com/favicon.ico',
  'Ars Technica': 'https://arstechnica.com/favicon.ico',
  'VentureBeat': 'https://venturebeat.com/favicon.ico',
  'Google News': 'https://news.google.com/favicon.ico',
  'Reddit': 'https://www.redditstatic.com/favicon.ico',
  'GitHub': 'https://github.com/favicon.ico',
  'HuggingFace': 'https://huggingface.co/favicon.ico',
  'CoinDesk': 'https://www.coindesk.com/favicon.ico',
  'The Block': 'https://www.theblock.co/favicon.ico',
  'Decrypt': 'https://decrypt.co/favicon.ico',
  'Blockworks': 'https://blockworks.co/favicon.ico',
};

export function estimateReadTime(summary) {
  if (!summary) return null;
  const words = summary.split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 40));
  return `${minutes} min read`;
}
