import { useEffect } from 'react';

const CATEGORY_COLORS = {
  Models: 'bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30',
  Companies: 'bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30',
  Research: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  Tools: 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30',
  Policy: 'bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30',
  Web3: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border-indigo-500/30',
  'AI Agents': 'bg-teal-500/20 text-teal-700 dark:text-teal-400 border-teal-500/30',
  DeFi: 'bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-500/30',
  General: 'bg-slate-500/20 text-slate-700 dark:text-slate-400 border-slate-500/30',
};

export function NewsDetailModal({ news, onClose, isBookmarked, toggleBookmark }) {
  useEffect(() => {
    if (!news) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [news, onClose]);

  if (!news) return null;

  const colorClass = CATEGORY_COLORS[news.category] || CATEGORY_COLORS.General;
  const fullDate = news.publishedAt ? new Date(news.publishedAt).toLocaleString() : news.time;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="glass-card bg-white/80 dark:bg-slate-900/60 border border-slate-200/60 dark:border-white/[0.06] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl glass-highlight"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 glass bg-white/80 dark:bg-slate-900/80 border-b border-slate-200/60 dark:border-white/[0.06] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`text-[10px] font-semibold px-2 py-1 rounded border ${colorClass}`}>
              {(news.category || 'General').toUpperCase()}
            </span>
            <span className="text-xs text-slate-500">{fullDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleBookmark(news)}
              className={`p-2 rounded-lg transition-colors ${
                isBookmarked
                  ? 'text-cyan-500 bg-cyan-500/10'
                  : 'text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            >
              <svg className="w-5 h-5" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="px-6 py-5">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-3 leading-tight">
            {news.title}
          </h2>
          <p className="text-sm text-slate-500 mb-5">via {news.source}</p>

          <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line mb-6">
            {news.summary}
          </p>

          {(news.points !== undefined || news.comments !== undefined) && (
            <div className="flex items-center gap-4 mb-6 text-xs text-slate-500">
              {news.points !== undefined && <span>▲ {news.points} points</span>}
              {news.comments !== undefined && <span>💬 {news.comments} comments</span>}
            </div>
          )}

          <a
            href={news.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Read original article
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
