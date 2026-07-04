import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchWithTimeout } from '../utils/fetch';

const ARENA_PAGES = {
  Agent: 'https://arena.ai/leaderboard/agent',
  Text: 'https://arena.ai/leaderboard/text',
  WebDev: 'https://arena.ai/leaderboard/code/webdev',
  Vision: 'https://arena.ai/leaderboard/vision',
  Document: 'https://arena.ai/leaderboard/document',
  'Text-to-Image': 'https://arena.ai/leaderboard/text-to-image',
  Search: 'https://arena.ai/leaderboard/search',
};

// Parse markdown table rows from arena.ai page
function parseArenaTable(markdown) {
  const entries = [];
  // Match table rows: | rank | spread | model-info | score | votes | price | context |
  const rowRegex = /\|\s*(\d+)\s*\|\s*\d+\s*\|\s*(.*?)\|\s*(\d+[±+][\d/-]+[^|]*)\s*\|/g;
  let m;

  while ((m = rowRegex.exec(markdown)) !== null) {
    const rank = parseInt(m[1]);
    const modelBlock = m[2].trim();
    const score = m[3].trim();

    // Extract company + model from modelBlock
    // Format: "Company\n[model-name](url)\nCompany · License"
    // or: "[model-name](url)\nCompany · License"
    let company = '';
    let model = '';

    const lines = modelBlock.split(/<br>|\n/).map(s => s.trim()).filter(Boolean);

    if (lines.length >= 2) {
      // Check if first line is company name (not a link)
      const linkMatch = lines.find(l => /\[.*?\]\(.*?\)/.test(l));
      if (linkMatch) {
        const nameMatch = linkMatch.match(/\[(.*?)\]/);
        model = nameMatch ? nameMatch[1] : linkMatch;
      }

      // Find company from "Company · License" pattern
      const companyLine = lines.find(l => l.includes('·'));
      if (companyLine) {
        company = companyLine.split('·')[0].trim();
      }

      // If first line is company name (like "Anthropic")
      if (!company && lines[0] && !lines[0].startsWith('[') && !lines[0].includes('http')) {
        company = lines[0];
      }
    } else if (lines.length === 1) {
      const nameMatch = lines[0].match(/\[(.*?)\]/);
      model = nameMatch ? nameMatch[1] : lines[0];
      const companyMatch = lines[0].match(/^(?:Anthropic|Meta|Google|OpenAI|Mistral|xAI|DeepSeek|ByteDance|Alibaba|Qwen|Cohere|Microsoft|Nvidia|Baidu|Z\.ai|Moonshot|Xiaomi|MiniMax|Amazon|Tencent|StepFun|Meituan|Ant Group|Arcee AI|Prime Intellect|Inception AI|LMSYS|Stability|01\.?AI)/i);
      if (companyMatch) company = companyMatch[0];
    }

    if (!model) model = `model-${rank}`;

    entries.push({ rank, company: company || 'Unknown', model, score });
  }

  return entries;
}

// Fetch a single category page and parse
async function fetchCategory(category) {
  const url = ARENA_PAGES[category];
  if (!url) return [];

  const proxyUrl = `https://r.jina.ai/${url}`;
  const res = await fetchWithTimeout(proxyUrl, {}, 25000);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const text = await res.text();

  const entries = parseArenaTable(text);
  return entries.slice(0, 50);
}

export function useArenaLeaderboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const mountedRef = useRef(true);

  useEffect(() => () => { mountedRef.current = false; }, []);

  const fetchArena = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch all categories in parallel
      const categories = Object.keys(ARENA_PAGES);
      const results = await Promise.allSettled(
        categories.map(async (cat) => {
          const entries = await fetchCategory(cat);
          return { cat, entries };
        })
      );

      if (!mountedRef.current) return;

      const parsed = {};
      let anySuccess = false;

      for (const r of results) {
        if (r.status === 'fulfilled' && r.value.entries.length > 0) {
          parsed[r.value.cat] = r.value.entries;
          anySuccess = true;
        }
      }

      if (!anySuccess) {
        throw new Error('All category fetches failed');
      }

      setData(parsed);
      setLastUpdated(new Date());
    } catch (err) {
      if (!mountedRef.current) return;
      console.error('Arena fetch failed:', err);
      setError(err.message);
      setData(getFallbackData());
      setLastUpdated(new Date());
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArena();
  }, [fetchArena]);

  return { data, loading, error, lastUpdated, refetch: fetchArena };
}

// Fallback: top 50 Text models from arena.ai (2026-07-02)
function getFallbackData() {
  return {
    Agent: [
      { rank: 1, company: 'Anthropic', model: 'Claude Fable 5 (High)', score: '13.34%±1.55%' },
      { rank: 2, company: 'Anthropic', model: 'Claude Opus 4.8 (Thinking)', score: '9.37%±1.29%' },
      { rank: 3, company: 'OpenAI', model: 'GPT 5.5 (xHigh)', score: '8.21%±1.02%' },
      { rank: 4, company: 'Anthropic', model: 'Claude Opus 4.7', score: '8.16%±1.28%' },
      { rank: 5, company: 'Anthropic', model: 'Claude Opus 4.7 (Thinking)', score: '8.07%±1.23%' },
      { rank: 6, company: 'OpenAI', model: 'GPT 5.5 (High)', score: '7.13%±0.78%' },
      { rank: 7, company: 'GLM', model: 'GLM 5.2 (Max)', score: '6.93%±1.40%' },
      { rank: 8, company: 'OpenAI', model: 'GPT 5.4 (High)', score: '6.65%±0.79%' },
      { rank: 9, company: 'Anthropic', model: 'Claude Opus 4.6', score: '6.47%±1.21%' },
      { rank: 10, company: 'OpenAI', model: 'GPT 5.5', score: '6.22%±0.77%' },
    ],
    Text: [
      { rank: 1, company: 'Anthropic', model: 'claude-fable-5', score: '1508±9' },
      { rank: 2, company: 'Anthropic', model: 'claude-opus-4-6-thinking', score: '1503±4' },
      { rank: 3, company: 'Anthropic', model: 'claude-opus-4-7-thinking', score: '1502±4' },
      { rank: 4, company: 'Anthropic', model: 'claude-opus-4-6', score: '1499±4' },
      { rank: 5, company: 'Anthropic', model: 'claude-opus-4-7', score: '1494±4' },
      { rank: 6, company: 'Meta', model: 'muse-spark', score: '1487±6' },
      { rank: 7, company: 'Google', model: 'gemini-3.1-pro-preview', score: '1486±4' },
      { rank: 8, company: 'Google', model: 'gemini-3-pro', score: '1486±4' },
      { rank: 9, company: 'Anthropic', model: 'claude-opus-4-8-thinking', score: '1484±6' },
      { rank: 10, company: 'OpenAI', model: 'gpt-5.5-high', score: '1481±5' },
      { rank: 11, company: 'Anthropic', model: 'claude-opus-4-8', score: '1479±6' },
      { rank: 12, company: 'OpenAI', model: 'gpt-5.4-high', score: '1478±4' },
      { rank: 13, company: 'Google', model: 'gemini-3.5-flash', score: '1476±7' },
      { rank: 14, company: 'OpenAI', model: 'gpt-5.2-chat-latest', score: '1476±4' },
      { rank: 15, company: 'xAI', model: 'grok-4.20-beta', score: '1476±4' },
      { rank: 16, company: 'Alibaba', model: 'qwen3.7-max-preview', score: '1475±10' },
      { rank: 17, company: 'OpenAI', model: 'gpt-5.5', score: '1475±5' },
      { rank: 18, company: 'xAI', model: 'grok-4.20-beta1', score: '1474±5' },
      { rank: 19, company: 'Z.ai', model: 'glm-5.1', score: '1473±5' },
      { rank: 20, company: 'Google', model: 'gemini-3-flash', score: '1473±4' },
      { rank: 21, company: 'Anthropic', model: 'claude-opus-4-5-thinking-32k', score: '1473±4' },
      { rank: 22, company: 'OpenAI', model: 'gpt-5.5-instant', score: '1473±5' },
      { rank: 23, company: 'Anthropic', model: 'claude-sonnet-4-6', score: '1472±4' },
      { rank: 24, company: 'xAI', model: 'grok-4.20-multi-agent', score: '1471±4' },
      { rank: 25, company: 'Z.ai', model: 'glm-5.2 (max)', score: '1470±7' },
      { rank: 26, company: 'Anthropic', model: 'claude-opus-4-5', score: '1469±3' },
      { rank: 27, company: 'Baidu', model: 'ernie-5.1', score: '1468±5' },
      { rank: 28, company: 'OpenAI', model: 'gpt-5.4', score: '1467±4' },
      { rank: 29, company: 'Xiaomi', model: 'mimo-v2.5-pro', score: '1466±5' },
      { rank: 30, company: 'xAI', model: 'grok-4.1-thinking', score: '1466±3' },
      { rank: 31, company: 'Alibaba', model: 'qwen3.5-max-preview', score: '1465±5' },
      { rank: 32, company: 'Alibaba', model: 'qwen3.7-plus', score: '1464±6' },
      { rank: 33, company: 'Moonshot', model: 'kimi-k2.6', score: '1461±5' },
      { rank: 34, company: 'Alibaba', model: 'qwen3.6-max-preview', score: '1460±8' },
      { rank: 35, company: 'Google', model: 'gemini-3-flash (thinking)', score: '1460±3' },
      { rank: 36, company: 'xAI', model: 'grok-4.1', score: '1459±3' },
      { rank: 37, company: 'Z.ai', model: 'glm-5', score: '1458±4' },
      { rank: 38, company: 'DeepSeek', model: 'deepseek-v4-pro-thinking', score: '1457±5' },
      { rank: 39, company: 'DeepSeek', model: 'deepseek-v4-pro', score: '1457±5' },
      { rank: 40, company: 'Anthropic', model: 'claude-sonnet-4-5-thinking-32k', score: '1455±3' },
      { rank: 41, company: 'ByteDance', model: 'dola-seed-2.0-pro', score: '1455±4' },
      { rank: 42, company: 'Anthropic', model: 'claude-sonnet-4-5', score: '1455±3' },
      { rank: 43, company: 'OpenAI', model: 'gpt-5.1-high', score: '1455±4' },
      { rank: 44, company: 'Google', model: 'gemma-4-31b', score: '1451±8' },
      { rank: 45, company: 'Moonshot', model: 'kimi-k2.5-thinking', score: '1450±4' },
      { rank: 46, company: 'Anthropic', model: 'claude-opus-4-1-thinking-16k', score: '1449±3' },
      { rank: 47, company: 'Baidu', model: 'ernie-5.0-preview', score: '1449±7' },
      { rank: 48, company: 'OpenAI', model: 'gpt-5.4-mini-high', score: '1449±4' },
      { rank: 49, company: 'OpenAI', model: 'gpt-5.3-chat-latest', score: '1449±4' },
      { rank: 50, company: 'Xiaomi', model: 'mimo-v2-pro', score: '1449±5' },
    ],
    WebDev: [
      { rank: 1, company: 'Anthropic', model: 'claude-fable-5', score: '1654+16/-16' },
      { rank: 2, company: 'Z.ai', model: 'glm-5.2 (max)', score: '1593+15/-15' },
      { rank: 3, company: 'Anthropic', model: 'claude-opus-4-8-thinking', score: '1565+12/-12' },
      { rank: 4, company: 'Anthropic', model: 'claude-opus-4-7-thinking', score: '1563+8/-8' },
      { rank: 5, company: 'Anthropic', model: 'claude-opus-4-7', score: '1557+8/-8' },
      { rank: 6, company: 'Anthropic', model: 'claude-opus-4-8', score: '1542+11/-11' },
      { rank: 7, company: 'Anthropic', model: 'claude-opus-4-6-thinking', score: '1542+7/-7' },
      { rank: 8, company: 'ByteDance', model: 'seed-2.1-pro-preview', score: '1539+15/-15' },
      { rank: 9, company: 'Anthropic', model: 'claude-opus-4-6', score: '1538+7/-7' },
      { rank: 10, company: 'Qwen', model: 'qwen3.7-max', score: '1530+11/-11' },
    ],
    Vision: [
      { rank: 1, company: 'Anthropic', model: 'claude-fable-5', score: '1311±14' },
      { rank: 2, company: 'Anthropic', model: 'claude-opus-4-7-thinking', score: '1308±7' },
      { rank: 3, company: 'Anthropic', model: 'claude-opus-4-6-thinking', score: '1299±7' },
      { rank: 4, company: 'Anthropic', model: 'claude-opus-4-7', score: '1298±7' },
      { rank: 5, company: 'Anthropic', model: 'claude-opus-4-6', score: '1297±7' },
      { rank: 6, company: 'Meta', model: 'muse-spark', score: '1294±10' },
      { rank: 7, company: 'Anthropic', model: 'claude-opus-4-8-thinking', score: '1290±9' },
      { rank: 8, company: 'Google', model: 'gemini-3-pro', score: '1289±8' },
      { rank: 9, company: 'OpenAI', model: 'gpt-5.5', score: '1285±8' },
      { rank: 10, company: 'OpenAI', model: 'gpt-5.4-high', score: '1283±7' },
    ],
  };
}
