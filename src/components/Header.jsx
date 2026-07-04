import { memo, useState, useEffect, useRef, useCallback } from 'react';

export const Header = memo(function Header({ theme, toggleTheme, onMenuToggle, onTrendingToggle, triggeredCount = 0, onAlertToggle, ytEnabled = true, onYtToggle, autoRefresh = true, onToggleAutoRefresh, refreshCountdown }) {
  const [time, setTime] = useState(new Date());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Close settings dropdown on click outside
  const handleClickOutside = useCallback((e) => {
    if (settingsRef.current && !settingsRef.current.contains(e.target)) {
      setSettingsOpen(false);
    }
  }, []);
  useEffect(() => {
    if (!settingsOpen) return;
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [settingsOpen, handleClickOutside]);

  // Close on Escape
  useEffect(() => {
    if (!settingsOpen) return;
    const handleEsc = (e) => { if (e.key === 'Escape') setSettingsOpen(false); };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [settingsOpen]);

  const timeString = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateString = time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <header className="glass glass-highlight bg-white/80 dark:bg-slate-950/70 border-b border-slate-200/50 dark:border-slate-800/40 transition-colors">
      <div className="border-b border-slate-200/50 dark:border-slate-800/30">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 sm:gap-4 text-slate-500 dark:text-slate-400">
            <span className="hidden sm:inline typo-caption">{dateString}</span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">|</span>
            <span className="typo-data-sm">{timeString}</span>
            <span className="text-slate-400 dark:text-slate-500">EST</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Auto-refresh countdown badge */}
            {autoRefresh && typeof refreshCountdown === 'number' && refreshCountdown > 0 && (
              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 tabular-nums hidden sm:inline" title="Next refresh in">
                {Math.floor(refreshCountdown / 60)}:{String(refreshCountdown % 60).padStart(2, '0')}
              </span>
            )}
            {!autoRefresh && (
              <span className="text-[10px] text-amber-500 dark:text-amber-400 hidden sm:inline" title="Auto-refresh is off">
                PAUSED
              </span>
            )}
            {/* Settings dropdown */}
            <div className="relative" ref={settingsRef}>
              <button
                onClick={() => setSettingsOpen(prev => !prev)}
                className={`p-1.5 rounded-lg transition-colors ${settingsOpen ? 'text-cyan-500 bg-slate-100 dark:bg-slate-800' : 'text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                aria-label="Settings"
                aria-expanded={settingsOpen}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.573-1.066z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
              {settingsOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 py-1.5 overflow-hidden">
                  <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
                    Settings
                  </div>
                  {/* YouTube Player Toggle */}
                  <button
                    onClick={() => { onYtToggle?.(); setSettingsOpen(false); }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <svg className="w-4 h-4 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                      </svg>
                      <span className="text-left">YouTube Player</span>
                    </div>
                    {/* Toggle switch */}
                    <div className={`relative w-9 h-5 rounded-full transition-colors ${ytEnabled ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${ytEnabled ? 'left-[18px]' : 'left-0.5'}`} />
                    </div>
                  </button>
                  <div className="border-t border-slate-100 dark:border-slate-800 mx-3 my-1" />
                  <div className="px-3 py-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                    {ytEnabled ? 'Player is visible — click to disable' : 'Player is hidden — click to enable'}
                  </div>
                  <div className="border-t border-slate-100 dark:border-slate-800 mx-3 my-1" />
                  {/* Auto-refresh Toggle */}
                  <button
                    onClick={() => { onToggleAutoRefresh?.(); setSettingsOpen(false); }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <svg className="w-4 h-4 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span className="text-left">Auto-refresh</span>
                    </div>
                    <div className={`relative w-9 h-5 rounded-full transition-colors ${autoRefresh ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${autoRefresh ? 'left-[18px]' : 'left-0.5'}`} />
                    </div>
                  </button>
                  <div className="px-3 py-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                    {autoRefresh ? `ON — refreshes every ${Math.round((refreshCountdown || 0) / 60) || 10}min` : 'OFF — manual refresh only (press r)'}
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={toggleTheme}
              className="text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
            <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors hidden sm:inline">Subscribe</a>
            <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors hidden sm:inline">Sign In</a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile hamburger — left sidebar */}
            <button
              onClick={onMenuToggle}
              className="lg:hidden p-1.5 -ml-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              aria-label="Open sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm sm:text-lg">AI</span>
            </div>
            <div>
              <h1 className="text-lg sm:text-xl typo-headline text-slate-900 dark:text-slate-100">AI BLOOMBERG</h1>
              <p className="text-[9px] sm:text-[10px] typo-label text-slate-500">Artificial Intelligence Intelligence</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right hidden md:block">
              <p className="text-xs text-slate-500">Powered by Real-time Web Search</p>
            </div>
            {/* Mobile trending toggle — right sidebar */}
            <button
              onClick={onTrendingToggle}
              className="xl:hidden p-1.5 text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              aria-label="Open trending"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </button>
            {/* Notification bell */}
            <button
              onClick={onAlertToggle}
              className="relative p-1.5 text-slate-500 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              aria-label="Alerts"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {triggeredCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-[8px] text-white flex items-center justify-center font-bold animate-pulse">
                  {triggeredCount > 9 ? '9+' : triggeredCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
});
