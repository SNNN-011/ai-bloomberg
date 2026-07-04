import { useEffect, useState, useCallback, useRef } from 'react';
import { formatStars } from '../utils/formatters';
import { fetchViaReadableProxy } from '../utils/fetch';

/**
 * Simple markdown-to-paragraphs renderer.
 * Handles headers, bold, italic, links, inline code, code blocks, lists.
 * No external deps — keeps bundle small.
 */
function renderMarkdown(md) {
  if (!md) return null;
  const lines = md.split('\n');
  const elements = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block (fenced)
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      elements.push(
        <pre key={key++} className="my-2 px-3 py-2 bg-slate-800/60 rounded-lg text-[11px] text-slate-300 overflow-x-auto font-mono border border-white/[0.04]">
          {lang && <span className="text-[9px] text-slate-500 uppercase block mb-1">{lang}</span>}
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Headers
    const headerMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headerMatch) {
      const level = headerMatch[1].length;
      const Tag = `h${Math.min(level + 1, 6)}`; // h2–h6 (h1 reserved for repo name)
      const sizeClass = level <= 2 ? 'text-base' : level <= 4 ? 'text-sm' : 'text-xs';
      elements.push(
        <Tag key={key++} className={`${sizeClass} font-semibold text-slate-200 mt-4 mb-1.5`}>
          {parseInline(headerMatch[2])}
        </Tag>,
      );
      i++;
      continue;
    }

    // Unordered list item
    const listMatch = line.match(/^(\s*)[-*+]\s+(.+)/);
    if (listMatch) {
      const listItems = [];
      while (i < lines.length) {
        const lm = lines[i].match(/^(\s*)[-*+]\s+(.+)/);
        if (!lm) break;
        listItems.push(lm[2]);
        i++;
      }
      elements.push(
        <ul key={key++} className="my-1.5 ml-3 space-y-0.5 list-disc list-inside text-[13px] text-slate-300">
          {listItems.map((item, idx) => (
            <li key={idx}>{parseInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list item
    const olMatch = line.match(/^\s*\d+\.\s+(.+)/);
    if (olMatch) {
      const listItems = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*\d+\.\s+(.+)/);
        if (!m) break;
        listItems.push(m[1]);
        i++;
      }
      elements.push(
        <ol key={key++} className="my-1.5 ml-3 space-y-0.5 list-decimal list-inside text-[13px] text-slate-300">
          {listItems.map((item, idx) => (
            <li key={idx}>{parseInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}\s*$/.test(line.trim())) {
      elements.push(<hr key={key++} className="my-3 border-white/[0.06]" />);
      i++;
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-special lines)
    const paraLines = [];
    while (i < lines.length && lines[i].trim() && !lines[i].match(/^(#{1,6}\s|[-*+]\s|\d+\.\s|```|^[-*_]{3,}\s*$)/)) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      elements.push(
        <p key={key++} className="my-1.5 text-[13px] text-slate-300 leading-relaxed">
          {parseInline(paraLines.join(' '))}
        </p>,
      );
    }
  }

  return elements;
}

/** Parse inline markdown: bold, italic, links, inline code, images */
function parseInline(text) {
  if (!text) return text;
  // Split on inline patterns and preserve them
  const parts = [];
  let remaining = text;
  let k = 0;

  // Safe URL check: block javascript: and data: protocols
  const isSafeUrl = (url) => {
    if (!url) return false;
    const lower = url.trim().toLowerCase();
    return !lower.startsWith('javascript:') && !lower.startsWith('data:') && !lower.startsWith('vbscript:');
  };

  while (remaining.length > 0) {
    // Inline code
    let m = remaining.match(/^`([^`]+)`/);
    if (m) {
      parts.push(
        <code key={k++} className="px-1 py-0.5 bg-slate-800/60 rounded text-[11px] text-cyan-300 font-mono">{m[1]}</code>,
      );
      remaining = remaining.slice(m[0].length);
      continue;
    }

    // Image: ![alt](url) — show as small link
    m = remaining.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
    if (m) {
      if (isSafeUrl(m[2])) {
        parts.push(
          <a key={k++} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline text-[11px]">[image: {m[1] || 'link'}]</a>,
        );
      }
      remaining = remaining.slice(m[0].length);
      continue;
    }

    // Link: [text](url)
    m = remaining.match(/^\[([^\]]+)\]\(([^)]+)\)/);
    if (m) {
      if (isSafeUrl(m[2])) {
        parts.push(
          <a key={k++} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">{m[1]}</a>,
        );
      } else {
        parts.push(m[1]); // render text only for unsafe URLs
      }
      remaining = remaining.slice(m[0].length);
      continue;
    }

    // Bold: **text**
    m = remaining.match(/^\*\*([^*]+)\*\*/);
    if (m) {
      parts.push(<strong key={k++} className="font-semibold text-slate-200">{m[1]}</strong>);
      remaining = remaining.slice(m[0].length);
      continue;
    }

    // Italic: *text*
    m = remaining.match(/^\*([^*]+)\*/);
    if (m) {
      parts.push(<em key={k++}>{m[1]}</em>);
      remaining = remaining.slice(m[0].length);
      continue;
    }

    // Regular text — consume up to next special markdown char
    const specialChars = '`![*';
    let textEnd = 0;
    while (textEnd < remaining.length && !specialChars.includes(remaining[textEnd])) {
      textEnd++;
    }
    if (textEnd > 0) {
      parts.push(remaining.slice(0, textEnd));
      remaining = remaining.slice(textEnd);
    } else {
      // Single special char that didn't match — push it and advance
      parts.push(remaining[0]);
      remaining = remaining.slice(1);
    }
  }

  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : parts;
}

/**
 * Fetch repo README content via readable proxy (r.jina.ai + CORS fallback).
 * Tries main branch first, then master.
 */
async function fetchReadme(owner, name) {
  const branches = ['main', 'master'];
  for (const branch of branches) {
    try {
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${name}/${branch}/README.md`;
      const text = await fetchViaReadableProxy(rawUrl, 15000);
      if (text && text.trim().length > 20 && !text.includes('404: Not Found') && !text.includes('not found on this server')) {
        return text.trim();
      }
    } catch {
      // try next branch
    }
  }

  // Final fallback: fetch the repo page itself
  try {
    const text = await fetchViaReadableProxy(`https://github.com/${owner}/${name}`, 15000);
    // Extract a useful portion — the page includes repo description + README
    return text.slice(0, 8000).trim();
  } catch {
    return '';
  }
}



export function RepoSummaryModal({ repo, onClose }) {
  const [readme, setReadme] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const contentRef = useRef(null);
  const fetchedRef = useRef(null);

  const fetchContent = useCallback(async () => {
    if (!repo?.owner || !repo?.name) return;
    const cacheKey = `${repo.owner}/${repo.name}`;
    if (fetchedRef.current === cacheKey) return;
    fetchedRef.current = cacheKey;

    setLoading(true);
    setError('');
    try {
      const content = await fetchReadme(repo.owner, repo.name);
      if (content) {
        setReadme(content);
      } else {
        setError('Could not load README');
      }
    } catch (e) {
      setError(e.message || 'Failed to fetch README');
    } finally {
      setLoading(false);
    }
  }, [repo?.owner, repo?.name]);

  useEffect(() => {
    if (!repo) {
      setReadme('');
      setError('');
      fetchedRef.current = null;
      return undefined;
    }
    fetchContent();

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [repo, onClose, fetchContent]);

  if (!repo) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="repo-modal-title"
    >
      <div
        className="glass-card bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-white/[0.08] rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl glass-highlight"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 sticky top-0 z-10 glass bg-white/80 dark:bg-slate-900/85 border-b border-slate-200/60 dark:border-white/[0.06] px-6 py-4 rounded-t-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 id="repo-modal-title" className="typo-headline text-lg text-slate-900 dark:text-slate-100 leading-tight truncate">
                {repo.fullName}
              </h2>
              {repo.description && (
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{repo.description}</p>
              )}
              <div className="flex items-center gap-3 mt-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  {formatStars(repo.stars)}
                </span>
                {repo.starsToday > 0 && (
                  <span className="text-emerald-400">+{repo.starsToday} today</span>
                )}
                {repo.language && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">
                    <LanguageDot language={repo.language} />
                    {repo.language}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={contentRef} className="flex-1 overflow-y-auto modern-scroll px-6 py-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
              <span className="text-xs text-slate-500">Loading README...</span>
            </div>
          )}

          {error && !loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <svg className="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs text-slate-500">{error}</span>
              <button
                onClick={() => { fetchedRef.current = null; fetchContent(); }}
                className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && readme && (
            <div className="prose-sm max-w-none">
              {renderMarkdown(readme)}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/[0.06] px-6 py-3 flex items-center justify-between">
          <span className="text-[10px] text-slate-600">README via r.jina.ai</span>
          <a
            href={repo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium rounded-lg transition-colors"
          >
            View on GitHub
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}

/** Small colored dot for programming language */
function LanguageDot({ language }) {
  const colors = {
    JavaScript: '#f1e05a',
    TypeScript: '#3178c6',
    Python: '#3572A5',
    Rust: '#dea584',
    Go: '#00ADD8',
    Java: '#b07219',
    'C++': '#f34b7d',
    C: '#555555',
    'C#': '#178600',
    Ruby: '#701516',
    PHP: '#4F5D95',
    Swift: '#F05138',
    Kotlin: '#A97BFF',
    Dart: '#00B4AB',
    Vue: '#41b883',
    Shell: '#89e051',
    Lua: '#000080',
    Zig: '#ec915c',
    Scala: '#c22d40',
    Haskell: '#5e5086',
  };
  const color = colors[language] || '#8b949e';
  return (
    <span
      className="w-2 h-2 rounded-full inline-block"
      style={{ backgroundColor: color }}
    />
  );
}
