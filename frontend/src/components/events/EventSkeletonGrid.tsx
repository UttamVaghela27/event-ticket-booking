/**
 * Animated neon-tinted loading placeholder cards while upcoming events are fetched.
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
          className="animate-pulse rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="h-5 w-20 rounded-full bg-white/10" />
            <div className="h-4 w-16 rounded bg-white/10" />
          </div>
          <div className="h-6 w-3/4 rounded bg-white/15" />
          <div className="mt-4 space-y-2.5">
            <div className="h-4 w-2/3 rounded bg-white/10" />
            <div className="h-4 w-1/2 rounded bg-white/10" />
            <div className="h-4 w-1/3 rounded bg-white/10" />
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            <div className="h-6 w-16 rounded bg-white/15" />
            <div className="h-9 w-20 rounded-xl bg-white/15" />
          </div>
        </div>
      ))}
    </div>
  );
}
