import { BookmarkButton } from './BookmarkButton';

const CATEGORY_COLORS = {
  Models: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  Companies: 'bg-purple-500/20 text-purple-700 border-purple-500/30 dark:text-purple-400',
  Research: 'bg-emerald-500/20 text-emerald-700 border-emerald-500/30 dark:text-emerald-400',
  Tools: 'bg-amber-500/20 text-amber-700 border-amber-500/30 dark:text-amber-400',
  Policy: 'bg-red-500/20 text-red-700 border-red-500/30 dark:text-red-400',
  Web3: 'bg-indigo-500/20 text-indigo-700 border-indigo-500/30 dark:text-indigo-400',
  'AI Agents': 'bg-teal-500/20 text-teal-700 border-teal-500/30 dark:text-teal-400',
  DeFi: 'bg-orange-500/20 text-orange-700 border-orange-500/30 dark:text-orange-400',
  General: 'bg-slate-500/20 text-slate-600 border-slate-500/30 dark:text-slate-400',
  All: 'bg-slate-500/20 text-slate-600 border-slate-500/30 dark:text-slate-400',
  Bookmarks: 'bg-cyan-500/20 text-cyan-700 border-cyan-500/30 dark:text-cyan-400',
  'Free API Key': 'bg-emerald-500/20 text-emerald-700 border-emerald-500/30 dark:text-emerald-400',
  'HF Models': 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30 dark:text-yellow-400',
};

export { CATEGORY_COLORS };

export function MainNews({ news, onOpen, isBookmarked, toggleBookmark, flash }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  return (
    <article
      onClick={() => onOpen(news)}
      className={`news-card glass-card glow-border bg-white/60 dark:bg-slate-900/30 border rounded-lg p-4 mb-3 hover:border-cyan-500/30 active:scale-[0.99] transition-all cursor-pointer group gradient-accent-left ${
        flash ? 'border-cyan-400 dark:border-cyan-400 animate-flash-news' : 'border-slate-200/60 dark:border-white/[0.06]'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${colorClass}`}>
            {(news.category || 'General').toUpperCase()}
          </span>
          <span className="text-[10px] text-slate-500">{news.time}</span>
        </div>
        <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} size="lg" />
      </div>
      <h2 className="text-base sm:text-lg typo-headline text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors mb-1.5 leading-tight">
        {news.title}
      </h2>
      <p className="typo-body text-[11px] text-slate-600 dark:text-slate-400 mb-2 line-clamp-2">
        {news.summary}
      </p>
      <div className="flex items-center justify-between typo-caption text-[10px]">
        <span className="text-slate-500">via {news.source}</span>
        <span className="text-cyan-600 dark:text-cyan-400 font-medium">Read more →</span>
      </div>
    </article>
  );
}
