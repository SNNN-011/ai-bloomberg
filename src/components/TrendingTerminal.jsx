import { memo, useEffect, useRef, useState } from 'react';
import { formatStars } from '../utils/formatters';
import { useGithubTrending } from '../hooks/useGithubTrending';



function formatTime(ts) {
  if (!ts) return '--:--';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatCountdown(s) {
  if (s === null || s === undefined) return '--';
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${String(r).padStart(2, '0')}s`;
}

const STATUS_STYLES = {
  live: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'Live', bg: 'bg-emerald-500/10' },
  loading: { dot: 'bg-cyan-400 animate-pulse', text: 'text-cyan-400', label: 'Syncing', bg: 'bg-cyan-500/10' },
  stale: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'Stale', bg: 'bg-amber-500/10' },
  idle: { dot: 'bg-slate-500', text: 'text-slate-500', label: 'Idle', bg: 'bg-slate-500/10' },
};

/**
 * TrendingContent — inner content for reuse in both fixed sidebar and mobile drawer.
 */
export function TrendingContent({ onPoll, onRepoClick }) {
  const { history, status, lastPoll, secondsToNext, refresh } = useGithubTrending();
  const listRef = useRef(null);
  const [flashIds, setFlashIds] = useState(() => new Set());

  const lastHistoryRef = useRef([]);
  useEffect(() => {
    const prevKeys = new Set(lastHistoryRef.current.map((h) => `${h.ts}-${h.repo.id}`));
    const incomingNew = history.filter(
      (h) => h.kind === 'new' && !prevKeys.has(`${h.ts}-${h.repo.id}`),
    );

    if (incomingNew.length > 0) {
      setFlashIds((prev) => {
        const next = new Set(prev);
        incomingNew.forEach((h) => next.add(`${h.ts}-${h.repo.id}`));
        return next;
      });
      if (listRef.current && listRef.current.scrollTop < 80) {
        listRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      const t = setTimeout(() => {
        setFlashIds((prev) => {
          const next = new Set(prev);
          incomingNew.forEach((h) => next.delete(`${h.ts}-${h.repo.id}`));
          return next;
        });
      }, 1400);
      lastHistoryRef.current = history;
      return () => clearTimeout(t);
    }
    lastHistoryRef.current = history;
    return undefined;
  }, [history]);

  const s = STATUS_STYLES[status] || STATUS_STYLES.idle;

  return (
    <>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h2 className="typo-subhead text-sm text-slate-100">GitHub Trending</h2>
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${s.bg} ${s.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            {s.label}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span>Poll <span className="text-slate-300">{formatTime(lastPoll)}</span></span>
          <span className="text-slate-700">·</span>
          <span>Next in <span className="text-slate-300">{formatCountdown(secondsToNext)}</span></span>
        </div>
        <button
          onClick={() => { refresh(); if (onPoll) onPoll(); }}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.05] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-all cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Poll Now
        </button>
      </div>

      {/* List */}
      <div ref={listRef} className="flex-1 overflow-y-auto modern-scroll">
        <div className="px-3 py-3">
          {history.length === 0 ? (
            <div className="px-2 py-8 text-center">
              <div className="inline-flex items-center gap-2 text-slate-500 text-xs">
                <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Fetching trending repos...
              </div>
            </div>
          ) : (
            <ul className="space-y-2">
              {history.map((entry) => {
                const key = `${entry.ts}-${entry.repo.id}`;
                const isFlash = flashIds.has(key);
                const isNew = entry.kind === 'new';
                return (
                  <li
                    key={key}
                    className={`group px-3 py-2.5 rounded-lg border transition-all duration-200 cursor-pointer ${
                      isFlash
                        ? 'border-cyan-400/40 bg-cyan-500/10 animate-flash'
                        : isNew
                          ? 'border-cyan-700/30 bg-white/[0.02] hover:border-cyan-500/40 hover:bg-white/[0.04]'
                          : 'border-white/[0.04] hover:border-white/[0.08] hover:bg-white/[0.03]'
                    }`}
                    onClick={(e) => {
                      // Don't intercept clicks on the repo link itself
                      if (e.target.closest('a')) return;
                      if (onRepoClick) onRepoClick(entry.repo);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {isNew && (
                            <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-cyan-400 bg-cyan-500/15 rounded">
                              NEW
                            </span>
                          )}
                          {entry.repo.aiScore > 0 && (
                            <span className="shrink-0 px-1.5 py-0.5 text-[9px] font-bold text-violet-400 bg-violet-500/15 rounded">
                              🤖 AI
                            </span>
                          )}
                          <a
                            href={entry.repo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 hover:underline truncate"
                            title={entry.repo.fullName}
                          >
                            {entry.repo.fullName}
                          </a>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] flex-wrap mt-1">
                          <span className="inline-flex items-center gap-0.5 text-amber-400/80">
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                            {formatStars(entry.repo.stars)}
                          </span>
                          {entry.repo.starsToday > 0 && (
                            <span className="text-emerald-400/80">+{entry.repo.starsToday} today</span>
                          )}
                          {entry.repo.language && (
                            <span className="text-slate-500">{entry.repo.language}</span>
                          )}
                        </div>
                        {entry.repo.description && (
                          <div className="text-[11px] text-slate-500 mt-1 line-clamp-2 group-hover:text-slate-400">
                            {entry.repo.description}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 text-[10px] text-slate-600 font-mono">{formatTime(entry.ts)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-white/[0.06] text-[10px] text-slate-600 flex items-center justify-between shrink-0">
        <span>{history.length} repos tracked{history.filter(h => h.repo.aiScore > 0).length > 0 && <span className="text-violet-400 ml-1">· {history.filter(h => h.repo.aiScore > 0).length} AI</span>}</span>
        <span className="text-slate-700">github.com/trending</span>
      </div>
    </>
  );
}

export const TrendingTerminal = memo(function TrendingTerminal({ onPoll, onRepoClick }) {
  return (
    <aside style={{position:'fixed',top:0,right:0,width:340,height:'100vh',zIndex:50}} className="hidden xl:flex flex-col border-l border-white/[0.06] bg-slate-950/95 dark:bg-slate-950/90 text-[12px] leading-relaxed">
      <TrendingContent onPoll={onPoll} onRepoClick={onRepoClick} />
    </aside>
  );
});
