import { ReactNode } from 'react';

interface AuthCardLayoutProps {
  title: string;
  subtitle: string;
  apiError: string | null;
  footer: ReactNode;
  children: ReactNode;
}

/**
 * Shared centered glassmorphism card layout for authentication screens.
 */
export function AuthCardLayout({
  title,
  subtitle,
  apiError,
  footer,
  children,
}: AuthCardLayoutProps) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_8px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl">
        <div className="mb-6 text-center">
          <span className="inline-block rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold tracking-wider text-violet-300 uppercase">
            EventPass Access
          </span>
          <h1 className="mt-3 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-2xl font-bold tracking-tight text-transparent">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200"
          >
            {apiError}
          </div>
        )}

        {children}

        <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>
      </section>
    </main>
  );
}
