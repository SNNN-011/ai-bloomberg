import { useState } from 'react';

// Benchmark data — scores normalized 0-100
const BENCHMARKS = [
  {
    name: 'MMLU',
    fullName: 'Massive Multitask Language Understanding',
    desc: '57 subjects across STEM, humanities, social sciences',
    models: [
      { name: 'DeepSeek-R1', score: 90.8, color: '#06b6d4' },
      { name: 'GPT-5', score: 92.8, color: '#10b981' },
      { name: 'Claude Opus 4', score: 91.5, color: '#8b5cf6' },
      { name: 'Gemini 2.5 Pro', score: 90.8, color: '#f59e0b' },
      { name: 'o3', score: 91.2, color: '#10b981' },
      { name: 'Llama 4 Maverick', score: 88.5, color: '#3b82f6' },
    ],
  },
  {
    name: 'HumanEval',
    fullName: 'Code Generation Benchmark',
    desc: '164 hand-written Python programming problems',
    models: [
      { name: 'o3', score: 96.7, color: '#10b981' },
      { name: 'DeepSeek-R1', score: 92.0, color: '#06b6d4' },
      { name: 'GPT-5', score: 95.3, color: '#10b981' },
      { name: 'Claude Opus 4', score: 93.7, color: '#8b5cf6' },
      { name: 'o4-mini', score: 93.0, color: '#10b981' },
      { name: 'Claude 3.5 Sonnet', score: 92.0, color: '#8b5cf6' },
    ],
  },
  {
    name: 'MATH',
    fullName: 'Mathematics Problem Solving',
    desc: 'Competition-level math across 7 subjects',
    models: [
      { name: 'DeepSeek-R1', score: 97.3, color: '#06b6d4' },
      { name: 'o3', score: 96.4, color: '#10b981' },
      { name: 'o4-mini', score: 93.4, color: '#10b981' },
      { name: 'GPT-5', score: 88.2, color: '#10b981' },
      { name: 'Claude Opus 4', score: 85.3, color: '#8b5cf6' },
      { name: 'Gemini 2.5 Pro', score: 84.0, color: '#f59e0b' },
    ],
  },
  {
    name: 'GPQA',
    fullName: 'Graduate-Level Google-Proof Q&A',
    desc: 'Expert-level science questions (physics, chem, bio)',
    models: [
      { name: 'o3', score: 87.7, color: '#10b981' },
      { name: 'DeepSeek-R1', score: 71.5, color: '#06b6d4' },
      { name: 'GPT-5', score: 78.0, color: '#10b981' },
      { name: 'Claude Opus 4', score: 75.0, color: '#8b5cf6' },
      { name: 'Gemini 2.5 Pro', score: 72.0, color: '#f59e0b' },
      { name: 'Llama 4 Maverick', score: 65.0, color: '#3b82f6' },
    ],
  },
  {
    name: 'SWE-bench',
    fullName: 'Software Engineering Benchmark',
    desc: 'Real-world GitHub issues resolved autonomously',
    models: [
      { name: 'Claude Opus 4', score: 72.5, color: '#8b5cf6' },
      { name: 'GPT-5', score: 69.0, color: '#10b981' },
      { name: 'o3', score: 71.7, color: '#10b981' },
      { name: 'Gemini 2.5 Pro', score: 63.8, color: '#f59e0b' },
      { name: 'DeepSeek-R1', score: 58.0, color: '#06b6d4' },
      { name: 'Claude 3.5 Sonnet', score: 49.0, color: '#8b5cf6' },
    ],
  },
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

export function BenchmarkTracker() {
  const [selected, setSelected] = useState(0);
  const bench = BENCHMARKS[selected];
  const maxScore = Math.max(...bench.models.map(m => m.score));

  return (
    <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
        <svg className="w-4 h-4 text-purple-500 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Benchmark Tracker</h3>
      </div>

      {/* Benchmark tabs */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex gap-1 overflow-x-auto scrollbar-hide">
        {BENCHMARKS.map((b, i) => (
          <button
            key={b.name}
            onClick={() => setSelected(i)}
            className={`px-3 py-1 text-[11px] font-medium rounded whitespace-nowrap transition-all ${
              selected === i
                ? 'bg-purple-600 text-white'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="px-4 py-3">
        <div className="mb-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">{bench.fullName}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{bench.desc}</p>
        </div>
        <div className="space-y-2">
          {bench.models
            .sort((a, b) => b.score - a.score)
            .map((m) => (
              <BenchmarkBar key={m.name} score={m.score} maxScore={100} color={m.color} name={m.name} />
            ))}
        </div>
      </div>
    </div>
  );
}
