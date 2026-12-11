import { AlertTriangle, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { VerifyTicketResponse } from '../../types/ticket.types';
import { formatEventDateTime } from '../../utils/formatters';

interface VerifyResultBannerProps {
  verifyResult: VerifyTicketResponse;
  onScanNext: () => void;
}

const RESULT_PANEL_STYLES = {
  ALLOWED: {
    containerClass:
      'border-emerald-400/50 bg-emerald-500/15 shadow-[0_0_40px_rgba(16,185,129,0.2)]',
    titleClass: 'text-emerald-200',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200',
    heading: 'Entry allowed',
    Icon: CheckCircle2,
    iconClass: 'text-emerald-300',
  },
  ALREADY_USED: {
    containerClass:
      'border-amber-400/50 bg-amber-500/15 shadow-[0_0_40px_rgba(245,158,11,0.2)]',
    titleClass: 'text-amber-200',
    badgeClass: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
    heading: 'Already checked in',
    Icon: AlertTriangle,
    iconClass: 'text-amber-300',
  },
  DENIED: {
    containerClass:
      'border-rose-400/50 bg-rose-500/15 shadow-[0_0_40px_rgba(244,63,94,0.2)]',
    titleClass: 'text-rose-200',
    badgeClass: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
    heading: 'Entry denied',
    Icon: XCircle,
    iconClass: 'text-rose-300',
  },
} as const;

function getResultStyle(result: VerifyTicketResponse['result']) {
  if (result === 'ALLOWED') return RESULT_PANEL_STYLES.ALLOWED;
  if (result === 'ALREADY_USED') return RESULT_PANEL_STYLES.ALREADY_USED;
  return RESULT_PANEL_STYLES.DENIED;
}

/**
 * Full-width status banner displaying the gate verification decision and guest details.
 */
export function VerifyResultBanner({ verifyResult, onScanNext }: VerifyResultBannerProps) {
  const { containerClass, titleClass, badgeClass, heading, Icon, iconClass } =
    getResultStyle(verifyResult.result);

  return (
    <section
      data-testid="verify-result-panel"
      data-result={verifyResult.result}
      aria-live="polite"
      className={`mb-8 rounded-3xl border p-6 backdrop-blur-xl transition sm:p-8 ${containerClass}`}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <Icon className={`mt-0.5 h-10 w-10 shrink-0 ${iconClass}`} aria-hidden="true" />
          <div>
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}
            >
              {verifyResult.result}
            </span>
            <h2 className={`mt-2 text-2xl font-bold ${titleClass}`}>{heading}</h2>
            <p className="mt-1 text-sm text-slate-200">{verifyResult.message}</p>

            {(verifyResult.eventName || verifyResult.attendeeName) && (
              <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
                {verifyResult.eventName && (
                  <div>
                    <dt className="text-xs text-slate-400">Event</dt>
                    <dd className="font-semibold text-white">{verifyResult.eventName}</dd>
                  </div>
                )}
                {verifyResult.attendeeName && (
                  <div>
                    <dt className="text-xs text-slate-400">Attendee</dt>
                    <dd className="font-semibold text-white">{verifyResult.attendeeName}</dd>
                  </div>
                )}
                {typeof verifyResult.tickets === 'number' && (
                  <div>
                    <dt className="text-xs text-slate-400">Party size</dt>
                    <dd className="font-semibold text-white">
                      {verifyResult.tickets}{' '}
                      {verifyResult.tickets === 1 ? 'ticket' : 'tickets'}
                    </dd>
                  </div>
                )}
              </dl>
            )}

            {verifyResult.checkedInAt && (
              <p className="mt-3 text-xs font-medium text-slate-300">
                Checked in at {formatEventDateTime(verifyResult.checkedInAt)}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onScanNext}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-slate-950/60 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-400/50 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Scan next</span>
        </button>
      </div>
    </section>
  );
}
