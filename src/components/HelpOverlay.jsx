import { memo } from 'react';

const SHORTCUTS = [
  { keys: 'j / ↓', desc: 'Next article' },
  { keys: 'k / ↑', desc: 'Previous article' },
  { keys: 'Enter', desc: 'Open article' },
  { keys: 'Esc', desc: 'Close / deselect' },
  { keys: '/', desc: 'Focus search' },
  { keys: 'r', desc: 'Refresh feed' },
  { keys: 'g', desc: 'Scroll to top' },
  { keys: '?', desc: 'Toggle this help' },
];

export const HelpOverlay = memo(function HelpOverlay({ onClose }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <div
        className="bg-slate-900 border border-slate-700/50 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-100">Keyboard Shortcuts</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors p-1"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="space-y-2">
          {SHORTCUTS.map(({ keys, desc }) => (
            <div key={keys} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-slate-300">{desc}</span>
              <kbd className="px-2 py-0.5 text-xs font-mono bg-slate-800 border border-slate-700/50 rounded text-cyan-400">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500 text-center">Press <kbd className="px-1 py-0.5 text-[10px] font-mono bg-slate-800 border border-slate-700/50 rounded text-cyan-400">?</kbd> or <kbd className="px-1 py-0.5 text-[10px] font-mono bg-slate-800 border border-slate-700/50 rounded text-cyan-400">Esc</kbd> to close</p>
      </div>
    </div>
  );
});
