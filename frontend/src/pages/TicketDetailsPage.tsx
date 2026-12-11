import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  MapPin,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { Link, useParams } from 'react-router-dom';
import { bookingsApi } from '../api/bookings.api';
import { getApiErrorMessage } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { BookingWithEvent } from '../types/booking.types';
import { canCancelBooking } from '../utils/bookingValidation';
import {
  formatCurrency,
  formatEventDateTime,
  getCategoryBadgeClass,
} from '../utils/formatters';

interface TicketDetailsPageProps {
  now?: Date;
}

/**
 * Ticket-style details view displaying event metadata, scannable QR code, download, and cancellation.
 */
export function TicketDetailsPage({ now = new Date() }: TicketDetailsPageProps) {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const [booking, setBooking] = useState<BookingWithEvent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchBooking = useCallback(async () => {
    const numericId = Number(id);
    if (!id || !Number.isInteger(numericId) || numericId <= 0) {
      setErrorMessage('Invalid ticket ID');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await bookingsApi.getBookingById(numericId);
      setBooking(data);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Unable to load ticket'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchBooking();
  }, [fetchBooking]);

  async function handleConfirmCancel() {
    if (!booking) return;
    setIsCancelling(true);
    try {
      await bookingsApi.cancelBooking(booking.id);
      showToast(`Booking cancelled for ${booking.event.name}.`, 'success');
      setCancelModalOpen(false);
      await fetchBooking();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Unable to cancel booking'), 'error');
      setCancelModalOpen(false);
    } finally {
      setIsCancelling(false);
    }
  }

  function handleDownloadQr() {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas || !booking) return;

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `ticket-${booking.event.eventCode}-${booking.id}.png`;
    link.click();
  }

  const isConfirmed = booking?.status === 'CONFIRMED';
  const cancellable = booking ? canCancelBooking(booking, now) : false;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/my-bookings"
        className="mb-6 inline-flex items-center gap-2 rounded-xl px-2 py-1 text-sm font-medium text-slate-300 transition hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to My Bookings</span>
      </Link>

      {isLoading ? (
        <div
          aria-label="Loading ticket details"
          className="h-80 animate-pulse rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl"
        />
      ) : errorMessage || !booking ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-12 text-center backdrop-blur-xl"
        >
          <AlertCircle className="h-10 w-10 text-rose-400" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-white">Unable to load ticket</h1>
          <p className="mt-1 text-sm text-rose-200">{errorMessage ?? 'Ticket not found'}</p>
          <button
            type="button"
            onClick={() => void fetchBooking()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </section>
      ) : (
        <article className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-violet-950/70 shadow-[0_16px_56px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          {/* Top Ticket Details Section */}
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {booking.event.category && (
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(booking.event.category)}`}
                    >
                      {booking.event.category}
                    </span>
                  )}
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {booking.event.eventCode}
                  </span>
                  <span className="font-mono text-xs text-slate-400">#{booking.id}</span>
                </div>
                <h1 className="mt-2 bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
                  {booking.event.name}
                </h1>
              </div>

              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                  isConfirmed
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {isConfirmed ? 'Confirmed' : 'Cancelled'}
              </span>
            </div>

            <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <MapPin className="h-4 w-4 text-violet-400" aria-hidden="true" />
                  <span>Venue</span>
                </dt>
                <dd className="mt-1 font-semibold text-white">{booking.event.venue}</dd>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Calendar className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                  <span>Event date &amp; time</span>
                </dt>
                <dd className="mt-1 font-semibold text-white">
                  {formatEventDateTime(booking.event.dateTime)}
                </dd>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Ticket className="h-4 w-4 text-fuchsia-400" aria-hidden="true" />
                  <span>Tickets &amp; total paid</span>
                </dt>
                <dd className="mt-1 font-semibold text-white">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                  <span className="text-cyan-300">{formatCurrency(booking.totalPrice)}</span>
                </dd>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="text-xs font-medium text-slate-400">Booked at</dt>
                <dd className="mt-1 font-semibold text-slate-200">
                  {formatEventDateTime(booking.bookedAt)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Perforated Divider */}
          <div className="relative flex items-center">
            <div className="-ml-3 h-6 w-6 rounded-full border border-white/15 bg-[#07080f]" />
            <div className="w-full border-t-2 border-dashed border-white/15" />
            <div className="-mr-3 h-6 w-6 rounded-full border border-white/15 bg-[#07080f]" />
          </div>

          {/* Bottom QR Stub */}
          <div className="flex flex-col items-center justify-between gap-6 p-6 sm:flex-row sm:p-8">
            {isConfirmed && booking.ticketToken ? (
              <>
                <div className="flex flex-col items-center sm:items-start">
                  <div
                    ref={qrWrapperRef}
                    data-testid="qr-container"
                    className={`rounded-2xl bg-white p-3 shadow-[0_0_28px_rgba(6,182,212,0.25)] transition ${
                      booking.checkedInAt ? 'opacity-40' : ''
                    }`}
                  >
                    <QRCodeCanvas value={booking.ticketToken} size={176} includeMargin />
                  </div>
                </div>

                <div className="flex flex-1 flex-col items-center text-center sm:items-start sm:text-left">
                  <p className="text-base font-semibold text-white">Show this QR at the entrance</p>
                  <p className="mt-1 font-mono text-xs break-all text-slate-400">
                    Token: {booking.ticketToken}
                  </p>

                  {booking.checkedInAt && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Checked in at {formatEventDateTime(booking.checkedInAt)}</span>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_18px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download QR</span>
                    </button>

                    {cancellable && (
                      <button
                        type="button"
                        onClick={() => setCancelModalOpen(true)}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 focus:outline-none focus:ring-2 focus:ring-rose-400"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full py-4 text-center">
                <span className="inline-flex rounded-full border border-rose-500/40 bg-rose-500/15 px-4 py-1.5 text-sm font-semibold text-rose-300">
                  Cancelled
                </span>
                <p className="mt-2 text-sm text-slate-400">
                  This reservation has been cancelled and is no longer valid for entry.
                </p>
              </div>
            )}
          </div>
        </article>
      )}

      <ConfirmDialog
        isOpen={cancelModalOpen}
        title="Cancel booking?"
        description={
          booking
            ? `Are you sure you want to cancel your ${booking.tickets} ${
                booking.tickets === 1 ? 'ticket' : 'tickets'
              } for ${booking.event.name}? Your seats will be released.`
            : ''
        }
        confirmLabel="Confirm cancel"
        cancelLabel="Keep booking"
        isSubmitting={isCancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelModalOpen(false)}
      />
    </main>
  );
}
