import { AlertCircle, RefreshCw } from 'lucide-react';

interface AdminErrorCardProps {
  title: string;
  message: string;
  onRetry: () => void;
}

/**
 * Shared rose-tinted glassmorphic error panel with retry action for admin pages.
 */
export function AdminErrorCard({ title, message, onRetry }: AdminErrorCardProps) {
  return (
    <section
      role="alert"
      className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-8 text-center backdrop-blur-xl"
    >
      <AlertCircle className="mx-auto h-10 w-10 text-rose-300" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-semibold text-white">{title}</h2>
      <p className="mt-1 text-sm text-rose-200">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>Try again</span>
      </button>
    </section>
  );
}
