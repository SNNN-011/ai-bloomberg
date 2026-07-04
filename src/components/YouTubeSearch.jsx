import { useState, useCallback, useRef, useEffect } from 'react';
import { searchYouTube, SUGGESTED_CHANNELS } from '../utils/youtube';

/**
 * YouTube search panel — embedded inside YouTubePlayer.
 * Props: onSelect(videoId), initialQuery (optional — auto-searches on mount)
 */
export default function YouTubeSearch({ onSelect, initialQuery }) {
  const [query, setQuery] = useState(initialQuery || '');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const initialSearchDone = useRef(false);

  const doSearch = useCallback(async (searchQuery) => {
    const q = searchQuery.trim();
    if (!q) return;

    // Cancel any in-flight search
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const items = await searchYouTube(q, 20, abortRef.current?.signal);
      setResults(items);
      if (items.length === 0) setError('No videos found. Try a different search.');
    } catch (err) {
      if (err.name === 'AbortError') return; // intentional abort, don't update UI
      setError(err.message || 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-focus search input (skip if initialQuery — already has text)
  useEffect(() => {
    if (!initialQuery) inputRef.current?.focus();
  }, [initialQuery]);

  // Auto-search on mount if initialQuery provided
  useEffect(() => {
    if (initialQuery && !initialSearchDone.current) {
      initialSearchDone.current = true;
      doSearch(initialQuery);
    }
  }, [initialQuery, doSearch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    doSearch(query);
  };

  const handleChipClick = (channel) => {
    setQuery(channel.query);
    doSearch(channel.query);
  };

  const handleSelect = (videoId) => {
    onSelect(videoId);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search input */}
      <form onSubmit={handleSubmit} className="flex gap-1.5 px-3 pt-2 pb-1.5">
        <div className="relative flex-1">
          <svg
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos..."
            className="w-full text-[11px] bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-md pl-8 pr-2.5 py-1.5 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-cyan-500/50 transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={!query.trim() || loading}
          className="px-2.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-[11px] font-medium rounded-md transition-colors shrink-0"
        >
          {loading ? (
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            'Search'
          )}
        </button>
      </form>

      {/* Content area */}
      <div className="flex-1 overflow-y-auto px-3 pb-2 min-h-0 scrollbar-thin">
        {!hasSearched ? (
          /* Suggested channels — shown before first search */
          <div className="space-y-2 pt-1">
            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Suggested Channels
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_CHANNELS.map((ch) => (
                <button
                  key={ch.name}
                  onClick={() => handleChipClick(ch)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 rounded-full hover:bg-cyan-50 dark:hover:bg-cyan-900/20 hover:text-cyan-600 dark:hover:text-cyan-400 border border-slate-200/60 dark:border-slate-700/60 transition-colors"
                >
                  <span>{ch.icon}</span>
                  <span>{ch.name}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 pt-1">
              Click a channel or search for any topic
            </p>
          </div>
        ) : loading ? (
          /* Loading spinner */
          <div className="flex flex-col items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mb-2" />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Searching...</p>
          </div>
        ) : error ? (
          /* Error state */
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <svg className="w-6 h-6 text-slate-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">{error}</p>
            <button
              onClick={() => doSearch(query)}
              className="text-[10px] text-cyan-500 hover:text-cyan-400 font-medium"
            >
              Try again
            </button>
          </div>
        ) : results.length > 0 ? (
          /* Results list */
          <div className="space-y-1 pt-1">
            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              {results.length} results
            </p>
            {results.map((video) => (
              <button
                key={video.videoId}
                onClick={() => handleSelect(video.videoId)}
                className="w-full flex gap-2 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors text-left group"
              >
                {/* Thumbnail */}
                <div className="relative w-24 h-14 rounded-md overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0">
                  <img
                    src={video.thumbnail}
                    alt=""
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      e.target.src = `https://i.ytimg.com/vi/${video.videoId}/default.jpg`;
                    }}
                  />
                  {video.duration ? (
                    <span className="absolute bottom-0.5 right-0.5 px-1 py-0.5 text-[9px] font-medium bg-black/80 text-white rounded">
                      {video.duration}
                    </span>
                  ) : video.durationSeconds === 0 && !video.duration ? (
                    <span className="absolute bottom-0.5 right-0.5 px-1 py-0.5 text-[9px] font-medium bg-black/60 text-white/70 rounded">
                      ?
                    </span>
                  ) : null}
                  {/* Play overlay on hover */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-6 h-6 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight line-clamp-2 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                    {video.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {video.channel && (
                      <span className="text-[9px] text-slate-500 dark:text-slate-400 truncate max-w-[80px]">
                        {video.channel}
                      </span>
                    )}
                    {video.verified && (
                      <svg className="w-2.5 h-2.5 text-slate-400 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                      </svg>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {video.views && (
                      <span className="text-[9px] text-slate-400 dark:text-slate-500">
                        {video.views} views
                      </span>
                    )}
                    {video.publishedText && (
                      <span className="text-[9px] text-slate-400 dark:text-slate-500">
                        {video.publishedText}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Back button at bottom when searching */}
      {hasSearched && (
        <div className="px-3 py-1.5 border-t border-slate-200/60 dark:border-white/[0.06]">
          <button
            onClick={() => { setHasSearched(false); setResults([]); setError(null); }}
            className="text-[10px] text-slate-500 hover:text-cyan-500 dark:text-slate-400 dark:hover:text-cyan-400 font-medium transition-colors"
          >
            ← Back to suggestions
          </button>
        </div>
      )}
    </div>
  );
}
