import { useState, useCallback } from 'react';

function getShareUrl(news) {
  if (news?.url) return news.url;
  return window.location.href;
}

export function ShareButton({ news, size = 'sm' }) {
  const [copied, setCopied] = useState(false);
  const iconClass = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const handleShare = useCallback(async (e) => {
    e.stopPropagation();
    const url = getShareUrl(news);
    const title = news?.title || 'AI Bloomberg';

    // Web Share API (mobile-native share sheet)
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        // User cancelled or API failed — fall through to clipboard
        if (err.name === 'AbortError') return;
      }
    }

    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback for older browsers
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [news]);

  return (
    <div className="relative">
      <button
        onClick={handleShare}
        className={`p-1.5 -m-1 sm:p-0 sm:m-0 text-slate-400 hover:text-cyan-500 transition-colors ${copied ? 'text-cyan-500' : ''}`}
        aria-label={copied ? 'Link copied' : 'Share article'}
      >
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
      </button>

      {/* Toast */}
      {copied && (
        <span
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-slate-800 dark:bg-slate-700 rounded-md shadow-lg whitespace-nowrap animate-fadeIn pointer-events-none"
          role="status"
          aria-live="polite"
        >
          Copied!
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-800 dark:border-t-slate-700" />
        </span>
      )}
    </div>
  );
}
