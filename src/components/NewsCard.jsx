import { memo } from 'react';
import { BookmarkButton } from './BookmarkButton';
import { ShareButton } from './ShareButton';
import { CATEGORY_COLORS } from '../utils/categoryColors';
import { SourceBadge, SentimentDot } from './SourceBadge';
import { estimateReadTime } from '../utils/cardUtils';

export const NewsCard = memo(function NewsCard({ news, onOpen, isBookmarked, toggleBookmark, flash, isRead }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  const readTime = estimateReadTime(news.summary);

  return (
    <article
      onClick={() => onOpen(news)}
      className={`news-card glass-card glow-border bg-white/70 dark:bg-slate-900/30 border rounded-xl p-4 hover:border-cyan-500/30 hover:shadow-md hover:shadow-cyan-500/5 active:scale-[0.98] transition-all duration-200 cursor-pointer group ${
        flash ? 'border-cyan-400 dark:border-cyan-400 animate-flash-news' : 'border-slate-200/60 dark:border-white/[0.06]'
      }`}
    >
      {/* Top: category + bookmark */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className={`typo-label text-[9px] px-2 py-0.5 rounded-full border ${colorClass}`}>
            {(news.category || 'General').toUpperCase()}
          </span>
          {!isRead && (
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" aria-label="Unread" />
          )}
        </div>
        <div className="flex items-center gap-1">
          <ShareButton news={news} />
          <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} />
        </div>
      </div>

      {/* Title — larger, better typography */}
      <h3 className="typo-subhead text-[15px] text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors mb-2 leading-snug line-clamp-2">
        {news.title}
      </h3>

      {/* Summary */}
      <p className="typo-body text-[12px] text-slate-500 dark:text-slate-400 mb-3 line-clamp-2 leading-relaxed">
        {news.summary}
      </p>

      {/* Bottom: source, sentiment, read time */}
      <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-white/[0.06]">
        <SourceBadge source={news.source} />
        <SentimentDot sentiment={news.sentiment} />
        {readTime && (
          <span className="typo-caption text-[9px] text-slate-400 dark:text-slate-500 flex items-center gap-1 ml-auto">
            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {readTime}
          </span>
        )}
      </div>
    </article>
  );
});
