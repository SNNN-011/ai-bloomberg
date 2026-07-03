// Shared card utilities: source favicons, read time, sentiment, badges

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
};

export function estimateReadTime(summary) {
  if (!summary) return null;
  const words = summary.split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 40));
  return `${minutes} min read`;
}

export function SentimentDot({ sentiment }) {
  if (!sentiment) return null;
  const s = String(sentiment).toLowerCase();
  const color = s === 'positive' ? 'bg-emerald-400' : s === 'negative' ? 'bg-red-400' : 'bg-amber-400';
  return (
    <span className={`inline-block w-2 h-2 rounded-full ${color} shrink-0`} title={`${sentiment} sentiment`} />
  );
}

export function SourceBadge({ source, size = 'sm' }) {
  const favicon = SOURCE_FAVICON[source];
  const sizeClasses = size === 'lg'
    ? 'px-2.5 py-1 text-[11px] gap-2'
    : 'px-2 py-0.5 text-[10px] gap-1.5';
  const imgSize = size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  return (
    <span className={`inline-flex items-center ${sizeClasses} rounded-full bg-white/10 dark:bg-white/5 border border-white/10 dark:border-white/[0.06] font-medium text-slate-500 dark:text-slate-400`}>
      {favicon && (
        <img
          src={favicon}
          alt=""
          className={`${imgSize} rounded-sm`}
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      )}
      <span>{source}</span>
    </span>
  );
}
