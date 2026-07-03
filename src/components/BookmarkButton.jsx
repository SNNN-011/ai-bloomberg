export function BookmarkButton({ isBookmarked, onToggle, size = 'sm' }) {
  const sizeClass = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className={`p-1.5 -m-1 sm:p-0 sm:m-0 text-slate-400 hover:text-cyan-500 transition-colors ${isBookmarked ? 'text-cyan-500' : ''}`}
      aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
    >
      <svg className={sizeClass} fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
}
