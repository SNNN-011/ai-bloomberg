import { useState, memo } from 'react';

export const AlertPanel = memo(function AlertPanel({ alerts = [], triggered = [], addAlert, removeAlert, toggleAlert, clearTriggered }) {
  const [newKeyword, setNewKeyword] = useState('');
  const [showPanel, setShowPanel] = useState(false);

  const handleAdd = () => {
    if (newKeyword.trim()) {
      addAlert(newKeyword.trim());
      setNewKeyword('');
    }
  };

  return (
    <div className="glass-card bg-white/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-white/[0.06] rounded-xl overflow-hidden glass-highlight">
      {/* Header */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        aria-expanded={showPanel}
        aria-label={`Alerts: ${alerts.length} active, ${triggered.length} triggered`}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <svg className="w-4 h-4 text-amber-500 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {triggered.length > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full text-[8px] text-white flex items-center justify-center font-bold">
                {triggered.length > 9 ? '9+' : triggered.length}
              </span>
            )}
          </div>
          <span className="typo-subhead text-sm text-slate-700 dark:text-slate-300">Alerts</span>
          <span className="text-[10px] text-slate-500">{alerts.length} active</span>
        </div>
        <svg className={`w-4 h-4 text-slate-400 transition-transform ${showPanel ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {showPanel && (
        <div className="px-4 pb-4 border-t border-slate-100/60 dark:border-white/[0.04]">
          {/* Add alert input */}
          <div className="flex gap-2 mt-3 mb-3">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder="Alert keyword..."
              aria-label="Alert keyword"
              className="flex-1 text-xs bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-1.5 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-cyan-500/50"
            />
            <button
              onClick={handleAdd}
              disabled={!newKeyword.trim()}
              aria-label="Add alert keyword"
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-medium rounded-md transition-colors"
            >
              + Add
            </button>
          </div>

          {/* Triggered notifications */}
          {triggered.length > 0 && (
            <div className="mb-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold text-red-500 uppercase tracking-wider">Triggered ({triggered.length})</span>
                <button onClick={clearTriggered} aria-label="Clear all triggered alerts" className="text-[10px] text-slate-500 hover:text-red-500 transition-colors">Clear</button>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {triggered.slice(0, 5).map((t, i) => (
                  <div key={t.triggerKey || t.id || t.title || i} className="flex items-start gap-2 p-2 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30 rounded-md">
                    <span className="text-[10px] text-red-500 font-bold shrink-0">⚡</span>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate">{t.title}</p>
                      <p className="text-[9px] text-red-400">matched: &quot;{t.alertKeyword}&quot;</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Alert list */}
          {alerts.length === 0 ? (
            <p className="text-[11px] text-slate-500 text-center py-3">No alerts. Add keywords to track.</p>
          ) : (
            <div className="space-y-1.5">
              {alerts.map(alert => (
                <div key={alert.id} className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 group">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      onClick={() => toggleAlert(alert.id)}
                      aria-label={`${alert.active ? 'Disable' : 'Enable'} alert: ${alert.label || alert.keyword}`}
                      aria-pressed={alert.active}
                      className={`w-2 h-2 rounded-full shrink-0 transition-colors ${alert.active ? 'bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`}
                    />
                    <span className="text-xs text-slate-700 dark:text-slate-300 truncate">{alert.label || alert.keyword}</span>
                  </div>
                  <button
                    onClick={() => removeAlert(alert.id)}
                    aria-label={`Remove alert: ${alert.label || alert.keyword}`}
                    className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
