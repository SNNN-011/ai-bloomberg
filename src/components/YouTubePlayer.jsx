import { memo, useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react';

const YouTubeSearch = lazy(() => import('./YouTubeSearch'));
const YouTubePresets = lazy(() => import('./YouTubePresets'));

function formatTime(seconds) {
  if (!seconds || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ── Mini Player (minimized state) ──────────────────────────────────────────
function MiniPlayer({ onExpand, onClose, playing, videoTitle }) {
  return (
    <div className="glass-panel bg-white/80 dark:bg-slate-900/70 border border-slate-200/60 dark:border-white/[0.08] rounded-2xl shadow-2xl p-3 flex items-center gap-3 cursor-pointer select-none"
      onClick={onExpand}
    >
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg shrink-0">
        {playing ? (
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        ) : (
          <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate max-w-[140px]">
          {videoTitle || 'YouTube Player'}
        </p>
        <p className="text-[10px] text-slate-500 dark:text-slate-400">
          {playing ? 'Playing' : 'Paused'} — click to expand
        </p>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        aria-label="Close player"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ── Progress Bar ──────────────────────────────────────────────────────────
function ProgressBar({ currentTime, duration, onSeek }) {
  const barRef = useRef(null);
  const fraction = duration > 0 ? currentTime / duration : 0;

  const handleClick = (e) => {
    if (!barRef.current || !duration) return;
    const rect = barRef.current.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(frac);
  };

  return (
    <div
      ref={barRef}
      onClick={handleClick}
      className="relative h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full cursor-pointer group"
    >
      <div
        className="absolute left-0 top-0 h-full bg-gradient-to-r from-red-500 to-red-400 rounded-full transition-all"
        style={{ width: `${fraction * 100}%` }}
      />
      <div
        className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white dark:bg-slate-200 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ left: `calc(${fraction * 100}% - 6px)` }}
      />
    </div>
  );
}

// ── Main YouTube Player ──────────────────────────────────────────────────
export const YouTubePlayer = memo(function YouTubePlayer({
  enabled, minimized, videoId, inputUrl, playing, volume, currentTime, duration,
  apiReady, playerError, containerRef, videoTitle,
  setInputUrl, loadVideo, togglePlay, seekTo, changeVolume,
  toggleMute, close, setMinimized,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [searchMode, setSearchMode] = useState(false);
  const [presetQuery, setPresetQuery] = useState(null);
  const panelRef = useRef(null);

  // BUG 8: Drag handlers — support both mouse and touch
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('button, input, a')) return;
    setIsDragging(true);
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setDragStart({ x: clientX - position.x, y: clientY - position.y });
  }, [position]);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e) => {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      setPosition({ x: clientX - dragStart.x, y: clientY - dragStart.y });
    };
    const handleUp = () => setIsDragging(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDragging, dragStart]);

  // Reset position when switching between minimized/expanded
  useEffect(() => {
    setPosition({ x: 0, y: 0 });
  }, [minimized]);

  // BUG 10: Rename callback param from videoId to selectedVideoId
  const handleSearchSelect = useCallback((selectedVideoId) => {
    setSearchMode(false);
    setPresetQuery(null);
    loadVideo(selectedVideoId);
  }, [loadVideo]);

  // Preset handlers
  const handlePresetVideo = useCallback((presetVideoId) => {
    loadVideo(presetVideoId);
  }, [loadVideo]);

  const handlePresetSearch = useCallback((query) => {
    setPresetQuery(query);
    setSearchMode(true);
  }, []);

  if (!enabled) return null;

  const handleSubmitUrl = (e) => {
    e.preventDefault();
    if (inputUrl.trim()) loadVideo(inputUrl.trim());
  };

  // BUG 3: When no video loaded — show input area (always rendered, not conditional on minimize)
  if (!videoId) {
    return (
      <div
        className="fixed bottom-4 right-4 z-[60]"
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      >
        <div
          ref={panelRef}
          // BUG 9: Responsive sizing
          className="glass-panel bg-white/80 dark:bg-slate-900/70 border border-slate-200/60 dark:border-white/[0.08] rounded-2xl shadow-2xl w-[min(340px,calc(100vw-32px))] overflow-hidden"
          onMouseDown={handleMouseDown}
          onTouchStart={handleMouseDown}
        >
          {/* Header bar (draggable) */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200/60 dark:border-white/[0.06] cursor-move">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
                <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </div>
              <span className="typo-subhead text-xs text-slate-700 dark:text-slate-200">YouTube Player</span>
            </div>
            <button
              onClick={close}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close player"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content: search mode or URL input */}
          {searchMode ? (
            <div className="h-[320px]">
              <Suspense fallback={
                <div className="flex items-center justify-center h-full">
                  <div className="w-5 h-5 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
                </div>
              }>
                <YouTubeSearch onSelect={handleSearchSelect} onClose={() => { setSearchMode(false); setPresetQuery(null); }} initialQuery={presetQuery} />
              </Suspense>
            </div>
          ) : (
            <form onSubmit={handleSubmitUrl} className="p-3 space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="Paste YouTube URL..."
                  className="flex-1 text-xs bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-cyan-500/50 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!inputUrl.trim() || !apiReady}
                  className="px-3 py-2 bg-red-500 hover:bg-red-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Play
                </button>
              </div>

              {/* Search button */}
              <button
                type="button"
                onClick={() => setSearchMode(true)}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/30 border border-slate-200/60 dark:border-slate-700/60 rounded-lg hover:bg-cyan-50 dark:hover:bg-cyan-900/20 hover:text-cyan-600 dark:hover:text-cyan-400 hover:border-cyan-300/50 dark:hover:border-cyan-700/50 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search YouTube
              </button>

              {/* Preset channels */}
              <div className="pt-1 border-t border-slate-200/60 dark:border-white/[0.04]">
                <p className="text-[9px] uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 font-semibold">Quick Picks</p>
                <YouTubePresets onSelect={handlePresetVideo} onSearch={handlePresetSearch} />
              </div>

              {playerError && (
                <p className="text-[11px] text-red-500 dark:text-red-400">{playerError}</p>
              )}
              {!apiReady && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Loading YouTube API...
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  // BUG 3: Minimized state — render mini player but KEEP the container div mounted (hidden via CSS)
  if (minimized) {
    return (
      <div
        className="fixed bottom-4 right-4 z-[60]"
        style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      >
        <MiniPlayer
          onExpand={() => setMinimized(false)}
          onClose={close}
          playing={playing}
          videoTitle={videoTitle}
        />
        {/* BUG 3: Keep the player container mounted but hidden to avoid iframe orphaning */}
        <div style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', opacity: 0, pointerEvents: 'none' }}>
          <div ref={containerRef} />
        </div>
      </div>
    );
  }

  // Full player
  return (
    <div
      className="fixed bottom-4 right-4 z-[60]"
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
    >
      <div
        ref={panelRef}
        // BUG 9: Responsive sizing
        className="glass-panel bg-white/80 dark:bg-slate-900/70 border border-slate-200/60 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden w-[min(360px,calc(100vw-32px))] select-none"
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
      >
        {/* Drag handle / header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200/60 dark:border-white/[0.06] cursor-move">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </div>
            <span className="typo-caption text-[11px] text-slate-600 dark:text-slate-300 truncate max-w-[160px]">
              {videoTitle || 'YouTube Player'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMinimized(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Minimize"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
            <button
              onClick={close}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              aria-label="Close player"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Search mode overlay */}
        {searchMode ? (
          <div className="h-[380px]">
            <Suspense fallback={
              <div className="flex items-center justify-center h-full">
                <div className="w-5 h-5 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
              </div>
            }>
              <YouTubeSearch onSelect={handleSearchSelect} onClose={() => setSearchMode(false)} />
            </Suspense>
          </div>
        ) : (
        <>
        {/* Video container — iframe goes here */}
        <div className="relative w-full" style={{ aspectRatio: '16/9' }}>
          <div ref={containerRef} className="absolute inset-0" />
          {playerError && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-100 dark:bg-slate-800">
              <div className="text-center px-4">
                <svg className="w-8 h-8 text-red-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-xs text-red-500">{playerError}</p>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="px-3 py-2.5 space-y-2">
          {/* Progress */}
          <ProgressBar currentTime={currentTime} duration={duration} onSeek={seekTo} />

          {/* Time + controls row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* Play/Pause */}
              <button
                onClick={togglePlay}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </button>

              {/* Volume */}
              <div className="flex items-center gap-1 group/vol">
                <button
                  onClick={toggleMute}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label={volume > 0 ? 'Mute' : 'Unmute'}
                >
                  {volume === 0 ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    </svg>
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => changeVolume(parseInt(e.target.value, 10))}
                  className="w-16 h-1 appearance-none bg-slate-200 dark:bg-slate-700 rounded-full cursor-pointer accent-red-500 opacity-0 group-hover/vol:opacity-100 transition-opacity"
                  aria-label="Volume"
                />
              </div>
            </div>

            {/* Time display */}
            <span className="typo-data-sm text-[10px] text-slate-500 dark:text-slate-400">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* URL input for changing video */}
          <form onSubmit={handleSubmitUrl} className="flex gap-1.5">
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="New YouTube URL..."
              className="flex-1 text-[11px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-cyan-500/50 transition-colors"
            />
            <button
              type="submit"
              disabled={!inputUrl.trim()}
              className="px-2.5 py-1.5 bg-red-500 hover:bg-red-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-[11px] font-medium rounded-md transition-colors"
            >
              Load
            </button>
            <button
              type="button"
              onClick={() => setSearchMode(true)}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              aria-label="Search YouTube"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </form>
        </div>
        </>
        )}
      </div>
    </div>
  );
});
