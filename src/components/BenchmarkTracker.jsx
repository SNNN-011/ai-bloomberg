import { useState, useEffect, useCallback } from 'react';

const API_URL = 'https://datasets-server.huggingface.co/rows?dataset=open-llm-leaderboard%2Fcontents&config=default&split=train&offset=0&length=500';
const CACHE_KEY = 'ai-bloomberg-benchmarks-cache';
const CACHE_TTL = 30 * 60 * 1000; // 30 min

// Map of benchmark field names → display info
const BENCHMARK_FIELDS = [
  { key: 'IFEval', label: 'IFEval', full: 'Instruction Following Eval', desc: 'Measures ability to follow complex instructions precisely' },
  { key: 'BBH', label: 'BBH', full: 'BIG-Bench Hard', desc: 'Challenging tasks from BIG-Bench across reasoning domains' },
  { key: 'MATH Lvl 5', label: 'MATH L5', full: 'MATH Level 5', desc: 'Competition-level mathematics problems' },
  { key: 'GPQA', label: 'GPQA', full: 'Graduate-Level QA', desc: 'Expert-level science questions (physics, chem, bio)' },
  { key: 'MUSR', label: 'MUSR', full: 'Murder Mystery Reasoning', desc: 'Logical reasoning over narrative contexts' },
  { key: 'MMLU-PRO', label: 'MMLU-PRO', full: 'MMLU Professional', desc: 'Professional-level multitask language understanding' },
];

// Model name colors by provider
const PROVIDER_COLORS = {
  'openai': '#10b981',
  'anthropic': '#8b5cf6',
  'google': '#f59e0b',
  'meta': '#3b82f6',
  'deepseek': '#06b6d4',
  'mistral': '#ec4899',
  'xai': '#f97316',
  'microsoft': '#0ea5e9',
  'qwen': '#14b8a6',
  'default': '#94a3b8',
};

function getModelColor(name) {
  const lower = (name || '').toLowerCase();
  for (const [key, color] of Object.entries(PROVIDER_COLORS)) {
    if (lower.includes(key)) return color;
  }
  return PROVIDER_COLORS.default;
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { timestamp, data } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    return data;
  } catch { return null; }
}

function writeCache(data) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data })); } catch {}
}

// Parse HTML link to get model name
function parseModelName(html) {
  if (!html) return '';
  const m = html.match(/>([^<]+)<\/a>/);
  return m ? m[1].trim() : html;
}

// Process API data: get top models sorted by average, extract benchmark scores
function processLeaderboard(raw) {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(m => !m.Flagged && m['Average ⬆️'] > 0 && m['#Params (B)'] > 0)
    .sort((a, b) => (b['Average ⬆️'] || 0) - (a['Average ⬆️'] || 0))
    .slice(0, 30)
    .map(m => ({
      name: m.fullname || parseModelName(m.Model) || m.eval_name,
      avg: Math.round((m['Average ⬆️'] || 0) * 10) / 10,
      params: m['#Params (B)'],
      scores: BENCHMARK_FIELDS.reduce((acc, b) => {
        acc[b.key] = Math.round((m[b.key] || 0) * 10) / 10;
        return acc;
      }, {}),
      license: m['Hub License'] || '',
      type: m.Type || '',
      color: getModelColor(m.fullname || m.eval_name),
    }));
}

// Fallback data in case API is unreachable
const FALLBACK = [
  { name: 'DeepSeek-R1', avg: 78.5, params: 671, scores: { 'IFEval': 83.2, 'BBH': 86.5, 'MATH Lvl 5': 90.1, 'GPQA': 71.5, 'MUSR': 63.4, 'MMLU-PRO': 75.9 }, color: '#06b6d4' },
  { name: 'GPT-5', avg: 80.2, params: 0, scores: { 'IFEval': 85.0, 'BBH': 88.0, 'MATH Lvl 5': 88.2, 'GPQA': 78.0, 'MUSR': 72.0, 'MMLU-PRO': 70.2 }, color: '#10b981' },
  { name: 'Claude Opus 4', avg: 79.8, params: 0, scores: { 'IFEval': 84.5, 'BBH': 87.2, 'MATH Lvl 5': 85.3, 'GPQA': 75.0, 'MUSR': 70.5, 'MMLU-PRO': 76.5 }, color: '#8b5cf6' },
  { name: 'Gemini 2.5 Pro', avg: 76.4, params: 0, scores: { 'IFEval': 80.0, 'BBH': 84.0, 'MATH Lvl 5': 84.0, 'GPQA': 72.0, 'MUSR': 62.0, 'MMLU-PRO': 76.4 }, color: '#f59e0b' },
  { name: 'Llama 4 Maverick', avg: 72.1, params: 400, scores: { 'IFEval': 78.0, 'BBH': 79.5, 'MATH Lvl 5': 70.0, 'GPQA': 65.0, 'MUSR': 62.0, 'MMLU-PRO': 78.1 }, color: '#3b82f6' },
];

function BenchmarkBar({ score, maxScore, color, name }) {
  const pct = (score / maxScore) * 100;
  return (
    <div className="flex items-center gap-2 group">
      <span className="text-[10px] text-slate-600 dark:text-slate-400 w-28 truncate text-right" title={name}>{name}</span>
      <div className="flex-1 h-4 bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden relative">
        <div
          className="h-full rounded-sm transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 w-8 text-right">{score}</span>
    </div>
  );
}

function SkeletonBars() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-28 h-3 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="flex-1 h-4 bg-slate-200 dark:bg-slate-800 rounded-sm animate-pulse" />
          <div className="w-8 h-3 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function BenchmarkTracker() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(0);

  const fetchBenchmarks = useCallback(async () => {
    // Check cache first
    const cached = readCache();
    if (cached) {
      setData(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API_URL, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      // Datasets server returns { rows: [{ row: {...} }, ...] }
      const entries = Array.isArray(raw) ? raw : (raw.rows || []).map(r => r.row);
      const processed = processLeaderboard(entries);
      if (processed.length === 0) throw new Error('No models in response');
      setData(processed);
      writeCache(processed);
    } catch (err) {
      console.error('Benchmark fetch failed:', err);
      setError(err.message);
      setData(FALLBACK);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBenchmarks(); }, [fetchBenchmarks]);

  const bench = BENCHMARK_FIELDS[selected];
  const models = data || FALLBACK;
  const scores = models.map(m => m.scores[bench.key] || 0);
  const maxScore = Math.max(...scores, 1);

  return (
    <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-purple-500 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Benchmark Tracker</h3>
        </div>
        {error && <span className="text-[10px] text-amber-500">Using fallback data</span>}
      </div>

      {/* Benchmark tabs */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex gap-1 overflow-x-auto scrollbar-hide">
        {BENCHMARK_FIELDS.map((b, i) => (
          <button
            key={b.key}
            onClick={() => setSelected(i)}
            className={`px-3 py-1 text-[11px] font-medium rounded whitespace-nowrap transition-all ${
              selected === i
                ? 'bg-purple-600 text-white'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="px-4 py-3">
        <div className="mb-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">{bench.full}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{bench.desc}</p>
        </div>
        {loading ? (
          <SkeletonBars />
        ) : (
          <div className="space-y-2">
            {models
              .sort((a, b) => (b.scores[bench.key] || 0) - (a.scores[bench.key] || 0))
              .slice(0, 10)
              .map((m) => (
                <BenchmarkBar
                  key={m.name}
                  score={m.scores[bench.key] || 0}
                  maxScore={100}
                  color={m.color}
                  name={m.name}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
