import { useState, useEffect, useCallback } from 'react';

const HF_API = 'https://huggingface.co/api/models';
const SORT_OPTIONS = [
  { value: 'trendingScore', label: '🔥 Trending' },
  { value: 'downloads', label: '⬇️ Most Downloaded' },
  { value: 'likes', label: '❤️ Most Liked' },
  { value: 'lastModified', label: '🕐 Recently Updated' },
];

const PIPELINE_COLORS = {
  'text-generation': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'text2text-generation': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'text-classification': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'token-classification': 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  'question-answering': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'summarization': 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  'translation': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'image-classification': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'image-to-text': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'text-to-image': 'bg-red-500/20 text-red-400 border-red-500/30',
  'automatic-speech-recognition': 'bg-teal-500/20 text-teal-400 border-teal-500/30',
  'conversational': 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  'fill-mask': 'bg-lime-500/20 text-lime-400 border-lime-500/30',
  'zero-shot-classification': 'bg-sky-500/20 text-sky-400 border-sky-500/30',
};

function formatNumber(n) {
  if (!n && n !== 0) return '-';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toString();
}

function formatTimeAgo(dateStr) {
  if (!dateStr) return '-';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d`;
  return `${Math.floor(days / 30)}mo`;
}

export function HFTrendingModels() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('trending');
  const [search, setSearch] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = `${HF_API}?sort=${sortBy}&limit=50`;
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`HF API ${res.status}: ${errBody.slice(0, 100)}`);
      }
      const data = await res.json();

      const parsed = data.map(m => ({
        id: m.id || m.modelId || '',
        author: m.id?.split('/')[0] || 'Unknown',
        model: m.id?.split('/').pop() || m.id || '',
        pipeline: m.pipeline_tag || m.tags?.find(t => t.includes('generation') || t.includes('classification')) || 'Other',
        downloads: m.downloads || 0,
        likes: m.likes || 0,
        license: m.cardData?.license || m.tags?.find(t => t.startsWith('license:') || ['apache-2.0', 'mit', 'cc-by-4.0', 'gpl-3.0', 'llama', 'other'].includes(t)) || '-',
        lastModified: m.lastModified || m.updatedAt || '',
        size: m.safetensors?.total ? `${(m.safetensors.total / 1e9).toFixed(1)}B` : '-',
        tags: m.tags?.slice(0, 5) || [],
        url: `https://huggingface.co/${m.id}`,
      }));

      setModels(parsed);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('HF fetch failed:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sortBy]);

  useEffect(() => {
    fetchModels();
    const interval = setInterval(fetchModels, 10 * 60 * 1000); // refresh every 10 min
    return () => clearInterval(interval);
  }, [fetchModels]);

  // Filter by search
  const filtered = models.filter(m => {
    if (!search) return true;
    const q = search.toLowerCase();
    return m.id.toLowerCase().includes(q) ||
           m.pipeline.toLowerCase().includes(q) ||
           m.license.toLowerCase().includes(q) ||
           m.tags.some(t => t.toLowerCase().includes(q));
  });

  return (
    <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-yellow-500" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">HuggingFace Models</h3>
          <span className="text-[10px] text-slate-500">Top 50</span>
        </div>
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[10px] text-slate-500">{lastUpdated.toLocaleTimeString()}</span>
          )}
          <button
            onClick={fetchModels}
            disabled={loading}
            className="text-[10px] px-2 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-400 transition-colors disabled:opacity-50"
          >
            {loading ? '...' : '↻'}
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="px-4 py-2 flex items-center gap-2 flex-wrap border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-1">
          {SORT_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`px-2 py-1 text-[10px] rounded border transition-colors ${
                sortBy === opt.value
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                  : 'bg-slate-50 dark:bg-slate-800/50 text-slate-500 border-slate-200 dark:border-slate-700 hover:text-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter models..."
          className="ml-auto text-[11px] px-2 py-1 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-400 outline-none w-40 placeholder-slate-400"
        />
      </div>

      {/* Loading */}
      {loading && models.length === 0 && (
        <div className="flex items-center justify-center py-8">
          <svg className="w-6 h-6 animate-spin text-yellow-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}

      {/* Error */}
      {error && models.length === 0 && (
        <div className="px-4 py-6 text-center">
          <p className="text-xs text-red-400">{error}</p>
          <button onClick={fetchModels} className="mt-2 text-xs text-cyan-500 hover:underline">Retry</button>
        </div>
      )}

      {/* Table */}
      {filtered.length > 0 && (
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10">
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400 w-8">#</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">Model</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">Type</th>
                <th className="px-3 py-2 text-right font-semibold text-slate-500 dark:text-slate-400">⬇️</th>
                <th className="px-3 py-2 text-right font-semibold text-slate-500 dark:text-slate-400">❤️</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">Size</th>
                <th className="px-3 py-2 text-left font-semibold text-slate-500 dark:text-slate-400">License</th>
                <th className="px-3 py-2 text-right font-semibold text-slate-500 dark:text-slate-400">Updated</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((model, i) => (
                <tr
                  key={model.id}
                  className={`border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors ${
                    i === 0 ? 'bg-yellow-50/30 dark:bg-yellow-900/10' : ''
                  }`}
                >
                  <td className="px-3 py-2 text-slate-500 font-mono">{i + 1}</td>
                  <td className="px-3 py-2">
                    <a
                      href={model.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-cyan-400 transition-colors"
                    >
                      <span className="text-slate-400 text-[10px]">{model.author}/</span>
                      <span className="text-slate-200 font-medium">{model.model}</span>
                    </a>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded border ${PIPELINE_COLORS[model.pipeline] || 'bg-slate-500/20 text-slate-400 border-slate-500/30'}`}>
                      {model.pipeline === 'Other' ? '-' : model.pipeline.replace(/-/g, ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-slate-300">{formatNumber(model.downloads)}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-300">{formatNumber(model.likes)}</td>
                  <td className="px-3 py-2 text-slate-400 font-mono">{model.size}</td>
                  <td className="px-3 py-2 text-slate-500 max-w-[100px] truncate">{model.license}</td>
                  <td className="px-3 py-2 text-right text-slate-500">{formatTimeAgo(model.lastModified)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filtered.length === 0 && (
        <div className="px-4 py-8 text-center">
          <p className="text-xs text-slate-500">No models match filter.</p>
        </div>
      )}

      {/* Footer */}
      <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-500">
          {filtered.length} models • {SORT_OPTIONS.find(o => o.value === sortBy)?.label}
        </span>
        <a
          href="https://huggingface.co/models"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-yellow-500 hover:text-yellow-400 transition-colors"
        >
          huggingface.co →
        </a>
      </div>
    </div>
  );
}
