import { useMemo } from 'react';
import { BookmarkButton } from './BookmarkButton';
import { CATEGORY_COLORS } from './MainNews';

// Gradient backgrounds per category for the hero cards
const HERO_GRADIENTS = {
  Models: 'from-blue-600/20 via-blue-500/10 to-transparent',
  Companies: 'from-purple-600/20 via-purple-500/10 to-transparent',
  Research: 'from-emerald-600/20 via-emerald-500/10 to-transparent',
  Tools: 'from-amber-600/20 via-amber-500/10 to-transparent',
  Policy: 'from-red-600/20 via-red-500/10 to-transparent',
  General: 'from-slate-600/20 via-slate-500/10 to-transparent',
  Web3: 'from-violet-600/20 via-violet-500/10 to-transparent',
  'AI Agents': 'from-cyan-600/20 via-cyan-500/10 to-transparent',
};

// Source favicon domains for source badges
const SOURCE_FAVICON = {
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

function estimateReadTime(summary) {
  if (!summary) return null;
  const words = summary.split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 40)); // RSS summaries are shorter
  return `${minutes} min read`;
}

function SourceBadge({ source }) {
  const favicon = SOURCE_FAVICON[source];
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/10 dark:bg-white/5 border border-white/10 dark:border-white/[0.06] text-[10px] font-medium text-slate-300">
      {favicon && (
        <img
          src={favicon}
          alt=""
          className="w-3.5 h-3.5 rounded-sm"
          onError={(e) => { e.target.style.display = 'none'; }}
        />
      )}
      <span>{source}</span>
    </span>
  );
}

function SentimentDot({ sentiment }) {
  if (!sentiment) return null;
  const s = String(sentiment).toLowerCase();
  const color = s === 'positive' ? 'bg-emerald-400' : s === 'negative' ? 'bg-red-400' : 'bg-amber-400';
  return (
    <span className={`inline-block w-2 h-2 rounded-full ${color}`} title={`${sentiment} sentiment`} />
  );
}

export function HeroSection({ news, onOpen, isBookmarked, toggleBookmark }) {
  const heroItems = useMemo(() => {
    if (!news || news.length === 0) return [];
    // Pick top 3 by relevance (points + comments*2) or recency
    const sorted = [...news].sort((a, b) => {
      const scoreA = (a.points || 0) + (a.comments || 0) * 2;
      const scoreB = (b.points || 0) + (b.comments || 0) * 2;
      if (scoreA !== scoreB) return scoreB - scoreA;
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    });
    return sorted.slice(0, 3);
  }, [news]);

  if (heroItems.length === 0) return null;

  const primary = heroItems[0];
  const secondaries = heroItems.slice(1);

  return (
    <section className="mb-4 sm:mb-5">
      {/* Desktop: 1 large + 2 stacked */}
      <div className="hidden md:grid md:grid-cols-5 gap-3">
        {/* Primary hero card — spans 3 cols */}
        <HeroCardLarge
          news={primary}
          onOpen={onOpen}
          isBookmarked={isBookmarked(primary.id)}
          toggleBookmark={toggleBookmark}
        />
        {/* Secondary cards — stacked in 2 cols */}
        <div className="col-span-2 flex flex-col gap-3">
          {secondaries.map((item) => (
            <HeroCardSmall
              key={item.id}
              news={item}
              onOpen={onOpen}
              isBookmarked={isBookmarked(item.id)}
              toggleBookmark={toggleBookmark}
            />
          ))}
        </div>
      </div>

      {/* Mobile: all 3 stacked */}
      <div className="md:hidden flex flex-col gap-2.5">
        {heroItems.map((item) => (
          <HeroCardMobile
            key={item.id}
            news={item}
            onOpen={onOpen}
            isBookmarked={isBookmarked(item.id)}
            toggleBookmark={toggleBookmark}
          />
        ))}
      </div>
    </section>
  );
}

function HeroCardLarge({ news, onOpen, isBookmarked, toggleBookmark }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  const gradientClass = HERO_GRADIENTS[news.category] || HERO_GRADIENTS.General;
  const readTime = estimateReadTime(news.summary);

  return (
    <article
      onClick={() => onOpen(news)}
      className={`col-span-3 relative overflow-hidden rounded-xl border cursor-pointer group transition-all duration-300 hover:shadow-lg hover:shadow-cyan-500/10 hover:border-cyan-500/30 active:scale-[0.995] border-slate-200/60 dark:border-white/[0.06] bg-white/60 dark:bg-slate-900/40`}
    >
      {/* Gradient overlay */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} pointer-events-none`} />

      {/* Subtle mesh pattern */}
      <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative p-5 sm:p-6 flex flex-col h-full min-h-[220px]">
        {/* Top row: badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`typo-label text-[9px] px-2 py-0.5 rounded-full border ${colorClass}`}>
              {(news.category || 'General').toUpperCase()}
            </span>
            <SourceBadge source={news.source} />
          </div>
          <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} size="lg" />
        </div>

        {/* Title */}
        <h2 className="typo-headline text-lg sm:text-xl lg:text-2xl text-slate-900 dark:text-slate-50 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors mb-2.5 leading-tight">
          {news.title}
        </h2>

        {/* Summary */}
        <p className="typo-body text-[12px] sm:text-[13px] text-slate-600 dark:text-slate-400 mb-auto line-clamp-3 leading-relaxed">
          {news.summary}
        </p>

        {/* Bottom row: metadata */}
        <div className="flex items-center gap-3 mt-4 pt-3 border-t border-slate-200/40 dark:border-white/[0.04]">
          <SentimentDot sentiment={news.sentiment} />
          <span className="typo-caption text-[10px] text-slate-500">{news.time}</span>
          {readTime && (
            <span className="typo-caption text-[10px] text-slate-500 flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {readTime}
            </span>
          )}
          <span className="ml-auto text-[11px] text-cyan-600 dark:text-cyan-400 font-medium group-hover:translate-x-0.5 transition-transform">
            Read more →
          </span>
        </div>
      </div>
    </article>
  );
}

function HeroCardSmall({ news, onOpen, isBookmarked, toggleBookmark }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  const gradientClass = HERO_GRADIENTS[news.category] || HERO_GRADIENTS.General;
  const readTime = estimateReadTime(news.summary);

  return (
    <article
      onClick={() => onOpen(news)}
      className={`relative overflow-hidden rounded-xl border cursor-pointer group transition-all duration-300 hover:shadow-md hover:shadow-cyan-500/10 hover:border-cyan-500/30 active:scale-[0.995] border-slate-200/60 dark:border-white/[0.06] bg-white/60 dark:bg-slate-900/40`}
    >
      {/* Gradient overlay */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} pointer-events-none`} />

      <div className="relative p-4 flex flex-col h-full">
        {/* Top row */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`typo-label text-[8px] px-1.5 py-0.5 rounded-full border ${colorClass}`}>
              {(news.category || 'General').toUpperCase()}
            </span>
            <SourceBadge source={news.source} />
          </div>
          <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} />
        </div>

        {/* Title */}
        <h3 className="typo-subhead text-[14px] sm:text-[15px] text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors mb-1.5 leading-snug">
          {news.title}
        </h3>

        {/* Summary */}
        <p className="typo-body text-[11px] text-slate-600 dark:text-slate-400 mb-auto line-clamp-2">
          {news.summary}
        </p>

        {/* Bottom row */}
        <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-200/40 dark:border-white/[0.04]">
          <SentimentDot sentiment={news.sentiment} />
          <span className="typo-caption text-[9px] text-slate-500">{news.time}</span>
          {readTime && (
            <span className="typo-caption text-[9px] text-slate-500 flex items-center gap-1">
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {readTime}
            </span>
          )}
          <span className="ml-auto text-[10px] text-cyan-600 dark:text-cyan-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            Read →
          </span>
        </div>
      </div>
    </article>
  );
}

function HeroCardMobile({ news, onOpen, isBookmarked, toggleBookmark }) {
  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  const gradientClass = HERO_GRADIENTS[news.category] || HERO_GRADIENTS.General;

  return (
    <article
      onClick={() => onOpen(news)}
      className={`relative overflow-hidden rounded-xl border cursor-pointer group active:scale-[0.99] transition-all border-slate-200/60 dark:border-white/[0.06] bg-white/60 dark:bg-slate-900/40`}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} pointer-events-none`} />

      <div className="relative p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`typo-label text-[8px] px-1.5 py-0.5 rounded-full border ${colorClass}`}>
              {(news.category || 'General').toUpperCase()}
            </span>
            <SourceBadge source={news.source} />
          </div>
          <BookmarkButton isBookmarked={isBookmarked} onToggle={() => toggleBookmark(news)} />
        </div>

        <h3 className="typo-subhead text-[14px] text-slate-900 dark:text-slate-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors mb-1.5 leading-snug">
          {news.title}
        </h3>

        <p className="typo-body text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mb-2">
          {news.summary}
        </p>

        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/40 dark:border-white/[0.04]">
          <SentimentDot sentiment={news.sentiment} />
          <span className="typo-caption text-[9px] text-slate-500">{news.time}</span>
          <span className="ml-auto text-[10px] text-cyan-600 dark:text-cyan-400 font-medium">
            Read →
          </span>
        </div>
      </div>
    </article>
  );
}
