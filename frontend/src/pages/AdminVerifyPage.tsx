import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { FormEvent, useCallback, useRef, useState } from 'react';
import { getApiErrorMessage } from '../api/client';
import { ticketsApi } from '../api/tickets.api';
import { QrScannerBox } from '../components/admin/QrScannerBox';
import { useToast } from '../context/ToastContext';
import { VerifyTicketResponse } from '../types/ticket.types';
import { formatEventDateTime } from '../utils/formatters';

function getResultPanelConfig(result: VerifyTicketResponse['result']) {
  switch (result) {
    case 'ALLOWED':
      return {
        containerClass:
          'border-emerald-400/50 bg-emerald-500/15 shadow-[0_0_40px_rgba(16,185,129,0.2)]',
        titleClass: 'text-emerald-200',
        badgeClass: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200',
        heading: 'Entry allowed',
        Icon: CheckCircle2,
        iconClass: 'text-emerald-300',
      };
    case 'ALREADY_USED':
      return {
        containerClass:
          'border-amber-400/50 bg-amber-500/15 shadow-[0_0_40px_rgba(245,158,11,0.2)]',
        titleClass: 'text-amber-200',
        badgeClass: 'border-amber-400/40 bg-amber-500/20 text-amber-200',
        heading: 'Already checked in',
        Icon: AlertTriangle,
        iconClass: 'text-amber-300',
      };
    case 'CANCELLED':
    case 'INVALID':
    case 'NOT_FOUND':
    default:
      return {
        containerClass:
          'border-rose-400/50 bg-rose-500/15 shadow-[0_0_40px_rgba(244,63,94,0.2)]',
        titleClass: 'text-rose-200',
        badgeClass: 'border-rose-400/40 bg-rose-500/20 text-rose-200',
        heading: 'Entry denied',
        Icon: XCircle,
        iconClass: 'text-rose-300',
      };
  }
}

/**
 * Admin-only entry verification console with camera QR scanning and manual token fallback.
 */
export function AdminVerifyPage() {
  const { showToast } = useToast();
  const [manualToken, setManualToken] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyTicketResponse | null>(null);

  // Prevents rapid duplicate QR callback submissions while verifying or displaying a result.
  const lockedRef = useRef(false);

  const verifyToken = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token || lockedRef.current) {
        return;
      }

      lockedRef.current = true;
      setIsVerifying(true);
      setManualError(null);

      try {
        const response = await ticketsApi.verifyTicket(token);
        setVerifyResult(response);
      } catch (err) {
        lockedRef.current = false;
        showToast(getApiErrorMessage(err), 'error');
      } finally {
        setIsVerifying(false);
      }
    },
    [showToast],
  );

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = manualToken.trim();
    if (!trimmed) {
      setManualError('Please enter a ticket token.');
      return;
    }

    // Allow deliberate manual retry if a result panel was already showing.
    lockedRef.current = false;
    await verifyToken(trimmed);
  };

  const handleScanNext = () => {
    lockedRef.current = false;
    setVerifyResult(null);
    setManualToken('');
    setManualError(null);
  };

  const panelConfig = verifyResult ? getResultPanelConfig(verifyResult.result) : null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-200">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Admin Gate Scanner
          </span>
          <h1 className="mt-2 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-3xl font-bold tracking-tight text-transparent">
            Verify Ticket Entry
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Scan a guest&apos;s ticket QR code or paste their token to validate entrance.
          </p>
        </div>
      </div>

      {verifyResult && panelConfig && (
        <section
          data-testid="verify-result-panel"
          data-result={verifyResult.result}
          aria-live="polite"
          className={`mb-8 rounded-3xl border p-6 backdrop-blur-xl transition sm:p-8 ${panelConfig.containerClass}`}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <panelConfig.Icon
                className={`mt-0.5 h-10 w-10 shrink-0 ${panelConfig.iconClass}`}
                aria-hidden="true"
              />
              <div>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${panelConfig.badgeClass}`}
                >
                  {verifyResult.result}
                </span>
                <h2 className={`mt-2 text-2xl font-bold ${panelConfig.titleClass}`}>
                  {panelConfig.heading}
                </h2>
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
                          {verifyResult.tickets} {verifyResult.tickets === 1 ? 'ticket' : 'tickets'}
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
              onClick={handleScanNext}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-slate-950/60 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-400/50 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Scan next</span>
            </button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <QrScannerBox paused={Boolean(verifyResult) || isVerifying} onScan={verifyToken} />

        <form
          onSubmit={handleManualSubmit}
          noValidate
          className="flex flex-col justify-between rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl"
        >
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-violet-400" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-white">Manual Token Fallback</h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              If the camera is unavailable, paste the UUID ticket token shown beneath the attendee&apos;s QR code.
            </p>

            <div className="mt-5">
              <label
                htmlFor="manual-ticket-token"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Manual ticket token
              </label>
              <textarea
                id="manual-ticket-token"
                rows={4}
                value={manualToken}
                onChange={(e) => {
                  setManualToken(e.target.value);
                  if (manualError) setManualError(null);
                }}
                placeholder="e.g. 11111111-2222-4333-8444-555555555555"
                className="w-full rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-3 font-mono text-sm text-white placeholder-slate-500 transition focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/40"
              />
              {manualError && (
                <p role="alert" className="mt-2 text-xs font-medium text-rose-300">
                  {manualError}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-60"
          >
            {isVerifying ? 'Verifying...' : 'Verify'}
          </button>
        </form>
      </div>
    </main>
  );
}
