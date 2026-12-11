import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Polished dark neon 404 fallback page for unmatched routes.
 */
export function NotFoundPage() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center shadow-[0_8px_36px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15 text-cyan-300 shadow-[0_0_24px_rgba(139,92,246,0.3)]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold tracking-widest text-cyan-300 uppercase">Error 404</p>
        <h1 className="mt-1.5 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-slate-950"
        >
          Back to events
        </Link>
      </section>
    </main>
  );
}
