import { useState, useCallback, useRef, useEffect } from 'react';
import {
  PRESET_CATEGORIES,
  YOUTUBE_PRESETS,
  loadCustomPresets,
  saveCustomPreset,
  removeCustomPreset,
} from '../lib/youtubePresets';

/**
 * YouTube Presets panel — shows curated stream presets organized by category.
 * Props: onSelect(videoId), onSearch(query)
 */
export default function YouTubePresets({ onSelect, onSearch }) {
  const [activeCategory, setActiveCategory] = useState(PRESET_CATEGORIES[0]?.id || '');
  const [customPresets, setCustomPresets] = useState(() => loadCustomPresets());
  const [showAddForm, setShowAddForm] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const urlInputRef = useRef(null);

  // Category icons map
  const CATEGORY_ICONS = { 'ai-news': '🤖', 'web3': '🔗', 'coding': '💻', 'crypto': '📈' };

  // Filter presets for active category
  const categoryPresets = YOUTUBE_PRESETS.filter(p => p.category === activeCategory);

  // Lazy-load custom presets from localStorage on mount
  useEffect(() => {
    setCustomPresets(loadCustomPresets());
  }, []);

  // Auto-focus URL input when form opens
  useEffect(() => {
    if (showAddForm && urlInputRef.current) {
      urlInputRef.current.focus();
    }
  }, [showAddForm]);

  const handlePresetClick = useCallback((preset) => {
    if (preset.videoId) {
      // Direct video playback
      onSelect(preset.videoId);
    } else if (preset.searchQuery) {
      // Trigger YouTube search
      onSearch(preset.searchQuery);
    } else if (preset.url) {
      // Custom URL — let the player's loadVideo handle it
      onSelect(preset.url);
    }
  }, [onSelect, onSearch]);

  const handleAddCustom = useCallback((e) => {
    e.preventDefault();
    const url = customUrl.trim();
    if (!url) return;
    saveCustomPreset(url, customLabel.trim());
    setCustomPresets(loadCustomPresets());
    setCustomUrl('');
    setCustomLabel('');
    setShowAddForm(false);
    // Immediately load the custom URL
    onSelect(url);
  }, [customUrl, customLabel, onSelect]);

  const handleRemoveCustom = useCallback((e, id) => {
    e.stopPropagation();
    const updated = removeCustomPreset(id);
    setCustomPresets(updated);
  }, []);

  return (
    <div className="flex flex-col gap-2">
      {/* Category tabs */}
      <div className="flex gap-1 overflow-x-auto scrollbar-none -mx-0.5 px-0.5">
        {PRESET_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-full border transition-all whitespace-nowrap shrink-0 ${
              activeCategory === cat.id
                ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-600 dark:text-cyan-400'
                : 'bg-slate-100 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/40'
            }`}
          >
            <span>{CATEGORY_ICONS[cat.id] || '📺'}</span>
            <span>{cat.label}</span>
          </button>
        ))}
        {/* Custom tab */}
        {customPresets.length > 0 && (
          <button
            onClick={() => setActiveCategory('custom')}
            className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium rounded-full border transition-all whitespace-nowrap shrink-0 ${
              activeCategory === 'custom'
                ? 'bg-purple-500/15 border-purple-500/30 text-purple-600 dark:text-purple-400'
                : 'bg-slate-100 dark:bg-slate-800/40 border-slate-200/60 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/40'
            }`}
          >
            <span>⭐</span>
            <span>Custom</span>
          </button>
        )}
      </div>

      {/* Preset chips for active category */}
      {activeCategory === 'custom' ? (
        <div className="flex flex-wrap gap-1.5">
          {customPresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetClick(preset)}
              className="group inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-medium
                bg-purple-50 dark:bg-purple-900/15 text-purple-700 dark:text-purple-300
                border border-purple-200/60 dark:border-purple-700/40 rounded-lg
                hover:bg-purple-100 dark:hover:bg-purple-900/25 hover:border-purple-300/60 dark:hover:border-purple-600/50
                transition-all"
            >
              <span>🔗</span>
              <span className="max-w-[120px] truncate">{preset.label}</span>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => handleRemoveCustom(e, preset.id)}
                onKeyDown={(e) => e.key === 'Enter' && handleRemoveCustom(e, preset.id)}
                className="ml-0.5 w-3.5 h-3.5 flex items-center justify-center rounded-full text-purple-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                aria-label="Remove custom preset"
              >
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      ) : categoryPresets.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {categoryPresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => handlePresetClick(preset)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-medium
                bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300
                border border-slate-200/60 dark:border-slate-700/50 rounded-lg
                hover:bg-cyan-50 dark:hover:bg-cyan-900/15 hover:text-cyan-700 dark:hover:text-cyan-300
                hover:border-cyan-300/50 dark:hover:border-cyan-600/40
                transition-all"
              title={preset.description}
            >
              <span>{preset.label}</span>
              {preset.searchQuery && (
                <svg className="w-2.5 h-2.5 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              )}
            </button>
          ))}
        </div>
      ) : null}

      {/* Add custom URL */}
      <div className="pt-0.5">
        {showAddForm ? (
          <form onSubmit={handleAddCustom} className="flex flex-col gap-1.5 p-2 bg-slate-50 dark:bg-slate-800/30 border border-slate-200/60 dark:border-slate-700/50 rounded-lg">
            <input
              ref={urlInputRef}
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Paste YouTube URL..."
              className="w-full text-[10px] bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-cyan-500/50 transition-colors"
            />
            <input
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="Label (optional)"
              className="w-full text-[10px] bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-cyan-500/50 transition-colors"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={!customUrl.trim()}
                className="flex-1 px-2.5 py-1 bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-[10px] font-medium rounded-md transition-colors"
              >
                Add & Play
              </button>
              <button
                type="button"
                onClick={() => { setShowAddForm(false); setCustomUrl(''); setCustomLabel(''); }}
                className="px-2.5 py-1 text-[10px] text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-medium
              text-slate-400 dark:text-slate-500 hover:text-cyan-600 dark:hover:text-cyan-400
              border border-dashed border-slate-300/60 dark:border-slate-600/40 rounded-lg
              hover:border-cyan-300/60 dark:hover:border-cyan-600/40
              transition-all"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add custom stream
          </button>
        )}
      </div>
    </div>
  );
}
