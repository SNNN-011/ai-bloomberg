/**
 * LoadingSkeleton — shimmer-animated placeholder for content loading states.
 * Replaces spinners with realistic content-shaped placeholders.
 */

export function NewsCardSkeleton() {
  return (
    <article className="bg-white/70 dark:bg-slate-900/30 border border-slate-200/60 dark:border-white/[0.06] rounded-xl p-4 animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
        <div className="h-4 w-4 bg-slate-200 dark:bg-slate-800 rounded" />
      </div>
      <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded mb-2" />
      <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
      <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded mb-1" />
      <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
      <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
        <div className="h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
        <div className="h-3 w-3 bg-slate-200 dark:bg-slate-800 rounded-full ml-auto" />
      </div>
    </article>
  );
}

export function NewsGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-2">
      {Array.from({ length: count }, (_, i) => (
        <NewsCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TickerSkeleton() {
  return (
    <div className="bg-white/50 dark:bg-slate-900/40 border-b border-slate-200/40 dark:border-slate-800/30 overflow-hidden whitespace-nowrap animate-pulse">
      <div className="inline-flex gap-6 px-5 py-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="inline-flex items-center gap-2">
            <div className="h-3 w-8 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-12 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-10 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SidebarSkeleton() {
  return (
    <div className="space-y-3 p-3 animate-pulse">
      <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2.5">
          <div className="w-12 h-5 bg-slate-200 dark:bg-slate-800 rounded shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="h-3 w-12 bg-slate-200 dark:bg-slate-800 rounded mb-1" />
            <div className="h-2 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="h-3 w-10 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <section className="mb-4 sm:mb-5 animate-pulse">
      <div className="hidden md:grid md:grid-cols-5 gap-3">
        <div className="col-span-3 rounded-xl bg-slate-200/50 dark:bg-slate-800/30 min-h-[220px]" />
        <div className="col-span-2 flex flex-col gap-3">
          <div className="rounded-xl bg-slate-200/50 dark:bg-slate-800/30 min-h-[100px] flex-1" />
          <div className="rounded-xl bg-slate-200/50 dark:bg-slate-800/30 min-h-[100px] flex-1" />
        </div>
      </div>
      <div className="md:hidden flex flex-col gap-2.5">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="rounded-xl bg-slate-200/50 dark:bg-slate-800/30 min-h-[120px]" />
        ))}
      </div>
    </section>
  );
}

/**
 * LazyFallback — shown while lazy-loaded components are loading.
 * Uses a more engaging animation than a simple spinner.
 */
export function LazyFallback() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="flex gap-1.5">
        <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}
