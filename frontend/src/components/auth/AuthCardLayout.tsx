import { ReactNode } from 'react';

interface AuthCardLayoutProps {
  title: string;
  subtitle: string;
  apiError: string | null;
  footer: ReactNode;
  children: ReactNode;
}

/**
 * Shared centered card layout for authentication screens (Login and Register).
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
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            {apiError}
          </div>
        )}

        {children}

        <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>
      </section>
    </main>
  );
}
