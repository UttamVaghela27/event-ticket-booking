/**
 * Animated loading placeholder cards while upcoming events are fetched.
 */
export function EventSkeletonGrid() {
  return (
    <div
      aria-label="Loading events"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="h-5 w-20 rounded-full bg-slate-200" />
            <div className="h-4 w-16 rounded bg-slate-100" />
          </div>
          <div className="h-6 w-3/4 rounded bg-slate-200" />
          <div className="mt-4 space-y-2.5">
            <div className="h-4 w-2/3 rounded bg-slate-100" />
            <div className="h-4 w-1/2 rounded bg-slate-100" />
            <div className="h-4 w-1/3 rounded bg-slate-100" />
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
            <div className="h-6 w-16 rounded bg-slate-200" />
            <div className="h-9 w-20 rounded-xl bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
