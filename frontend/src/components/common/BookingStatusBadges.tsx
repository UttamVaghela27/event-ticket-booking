import { CheckCircle2, Clock } from 'lucide-react';
import { formatEventDateTime } from '../../utils/formatters';

export function BookingStatusBadge({ status }: { status: 'CONFIRMED' | 'CANCELLED' }) {
  const isConfirmed = status === 'CONFIRMED';
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        isConfirmed
          ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
          : 'border-rose-400/35 bg-rose-500/15 text-rose-300'
      }`}
    >
      {isConfirmed ? 'Confirmed' : 'Cancelled'}
    </span>
  );
}

export function CheckInBadge({
  checkedInAt,
  status = 'CONFIRMED',
  showTime = false,
}: {
  checkedInAt: string | null;
  status?: 'CONFIRMED' | 'CANCELLED';
  showTime?: boolean;
}) {
  if (status === 'CANCELLED') {
    return <span className="text-xs text-slate-500">—</span>;
  }

  if (checkedInAt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-200">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>{showTime ? `Checked in (${formatEventDateTime(checkedInAt)})` : 'Checked in'}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-slate-400">
      <Clock className="h-3 w-3" aria-hidden="true" />
      <span>Not checked in</span>
    </span>
  );
}

