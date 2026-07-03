import { BookmarkButton } from './BookmarkButton';
import { CATEGORY_COLORS } from './MainNews';

export function NewsCard({ news, onOpen, isBookmarked, toggleBookmark, flash }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  return (
    <article
      onClick={() => onOpen(news)}
      className={`news-card bg-white dark:bg-slate-900/50 border rounded-lg p-3 sm:p-2.5 hover:border-cyan-500/40 active:scale-[0.98] transition-all cursor-pointer group ${
        flash ? 'border-cyan-400 dark:border-cyan-400 animate-flash-news' : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 mb-1.5 sm:mb-1">
        <span className={`text-[9px] sm:text-[8px] font-semibold px-1.5 py-0.5 rounded border ${colorClass}`}>
          {(news.category || 'General').toUpperCase()}
        </span>
        <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} />
      </div>
      <h3 className="text-[13px] sm:text-[12px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors mb-1.5 sm:mb-1 leading-snug line-clamp-2">
        {news.title}
      </h3>
      <p className="text-[11px] sm:text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed mb-2 sm:mb-1.5 line-clamp-2">
        {news.summary}
      </p>
      <div className="flex items-center justify-between text-[9px] pt-1.5 sm:pt-1 border-t border-slate-200 dark:border-slate-800">
        <span className="text-slate-500 truncate">{news.source}</span>
        <span className="text-slate-500 shrink-0">{news.time}</span>
      </div>
    </article>
  );
}
