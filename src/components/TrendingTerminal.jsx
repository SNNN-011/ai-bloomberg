import { useEffect, useRef, useState } from 'react';
import { useGithubTrending } from '../hooks/useGithubTrending';

function formatStars(n) {
  if (!n) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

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
  live: { dot: 'bg-emerald-400', text: 'text-emerald-400', label: 'LIVE' },
  loading: { dot: 'bg-cyan-400 animate-pulse', text: 'text-cyan-400', label: 'SYNC' },
  stale: { dot: 'bg-amber-400', text: 'text-amber-400', label: 'STALE' },
  idle: { dot: 'bg-slate-500', text: 'text-slate-500', label: 'IDLE' },
};

/**
 * TrendingContent — inner content for reuse in both fixed sidebar and mobile drawer.
 */
export function TrendingContent({ onPoll }) {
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
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.06]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-slate-600">┌─</span>
            <span className="text-cyan-400 font-semibold tracking-wider">GH://TRENDING</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            <span className={`text-[10px] font-semibold tracking-wider ${s.text}`}>{s.label}</span>
          </div>
        </div>
        <div className="text-[10px] text-slate-500 space-y-0.5">
          <div>
            <span className="text-slate-600">│ </span>
            Last poll: <span className="text-slate-300">{formatTime(lastPoll)}</span>
          </div>
          <div>
            <span className="text-slate-600">│ </span>
            Next: <span className="text-slate-300">in {formatCountdown(secondsToNext)}</span>
          </div>
          <div className="text-slate-600">└──────────────────────────────</div>
        </div>
        <button
          onClick={() => { refresh(); if (onPoll) onPoll(); }}
          className="mt-2 w-full text-[10px] text-slate-500 hover:text-cyan-400 transition-colors text-left"
        >
          $ poll --now
        </button>
      </div>

      {/* List */}
      <div ref={listRef} className="flex-1 overflow-y-auto terminal-scroll">
        <div className="px-2 py-2">
          {history.length === 0 ? (
            <div className="px-2 py-6 text-slate-600 text-[11px]">
              <div className="animate-pulse">$ fetching github.com/trending...</div>
            </div>
          ) : (
            <ul className="space-y-1">
              {history.map((entry) => {
                const key = `${entry.ts}-${entry.repo.id}`;
                const isFlash = flashIds.has(key);
                const isNew = entry.kind === 'new';
                return (
                  <li
                    key={key}
                    className={`group px-2 py-1.5 border-l-2 transition-colors ${
                      isFlash
                        ? 'border-cyan-400 bg-cyan-500/10 animate-flash'
                        : isNew
                          ? 'border-cyan-700/50 hover:border-cyan-400 hover:bg-slate-900'
                          : 'border-transparent hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-slate-600 shrink-0">[{formatTime(entry.ts)}]</span>
                      {isNew ? (
                        <span className="text-cyan-400 font-bold text-[10px] tracking-wider shrink-0">
                          NEW
                        </span>
                      ) : (
                        <span className="text-slate-700 text-[10px] shrink-0">···</span>
                      )}
                      <a
                        href={entry.repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-300 hover:text-cyan-200 hover:underline truncate"
                        title={entry.repo.fullName}
                      >
                        {entry.repo.fullName}
                      </a>
                    </div>
                    <div className="pl-12 text-[10px] text-slate-500 flex items-center gap-2 flex-wrap">
                      <span className="text-amber-400/80">★ {formatStars(entry.repo.stars)}</span>
                      {entry.repo.starsToday > 0 && (
                        <span className="text-emerald-400/80">+{entry.repo.starsToday} today</span>
                      )}
                      {entry.repo.language && (
                        <span className="text-slate-500">· {entry.repo.language}</span>
                      )}
                    </div>
                    {entry.repo.description && (
                      <div className="pl-12 text-[10px] text-slate-600 truncate group-hover:text-slate-500">
                        {entry.repo.description}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-white/[0.06] text-[10px] text-slate-600 flex items-center justify-between">
        <span>{history.length} entries</span>
        <span className="text-slate-700">github.com/trending</span>
      </div>
    </>
  );
}

export function TrendingTerminal({ onPoll }) {
  return (
    <aside style={{position:'fixed',top:0,right:0,width:320,height:'100vh',zIndex:50}} className="hidden xl:flex flex-col border-l border-white/[0.06] bg-slate-950/95 dark:bg-slate-950/90 font-mono text-[12px] leading-relaxed">
      <TrendingContent onPoll={onPoll} />
    </aside>
  );
}
