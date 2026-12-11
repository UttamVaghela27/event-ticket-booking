import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, PauseCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export interface QrScannerBoxProps {
  paused: boolean;
  onScan: (decodedText: string) => void;
}

function mapCameraErrorMessage(err: unknown): string {
  const errName = err instanceof Error ? err.name : '';
  const errMessage = err instanceof Error ? err.message : String(err ?? '');

  if (
    errName === 'NotAllowedError' ||
    errName === 'PermissionDeniedError' ||
    /permission/i.test(errMessage)
  ) {
    return 'Camera permission was denied. Allow camera access or use the manual token input.';
  }

  if (
    errName === 'NotFoundError' ||
    errName === 'DevicesNotFoundError' ||
    /not found|no camera/i.test(errMessage)
  ) {
    return 'No camera was found on this device. Use the manual token input below.';
  }

  return 'Unable to start camera scanner. Try again or paste the ticket token manually.';
}

/**
 * Camera QR scanner component wrapping html5-qrcode.
 * Prefers the rear camera, handles pause/resume cleanly, and tears down on unmount.
 */
export function QrScannerBox({ paused, onScan }: QrScannerBoxProps) {
  const rawId = useId();
  const elementId = `qr-scanner-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isScanningRef = useRef(false);
  const pausedRef = useRef(paused);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    const prevPaused = pausedRef.current;
    pausedRef.current = paused;

    const scanner = scannerRef.current;
    if (!scanner || !isScanningRef.current || prevPaused === paused) {
      return;
    }

    try {
      if (paused) {
        scanner.pause(true);
      } else {
        scanner.resume();
      }
    } catch {
      // Ignore state transition errors when underlying camera stream is already stopped.
    }
  }, [paused]);

  const stopScanner = async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    const wasScanning = isScanningRef.current;
    isScanningRef.current = false;
    setIsScanning(false);

    if (scanner && wasScanning) {
      try {
        await scanner.stop();
      } catch {
        // Ignore stop error if stream already closed.
      }
      try {
        scanner.clear();
      } catch {
        // Ignore clear error in non-DOM test environments.
      }
    }
  };

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, []);

  const handleStart = async () => {
    setErrorMessage(null);

    if (!window.isSecureContext) {
      setErrorMessage(
        'Camera scanning requires HTTPS or localhost. Use the manual token input instead.',
      );
      return;
    }

    setIsStarting(true);
    try {
      const scanner = new Html5Qrcode(elementId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          if (!pausedRef.current) {
            onScanRef.current(decodedText);
          }
        },
        () => {
          // Per-frame scan misses are expected until a QR code enters focus.
        },
      );

      isScanningRef.current = true;
      setIsScanning(true);
    } catch (err) {
      scannerRef.current = null;
      isScanningRef.current = false;
      setIsScanning(false);
      setErrorMessage(mapCameraErrorMessage(err));
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Camera QR Scanner</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Prefers rear camera. Hold the attendee&apos;s QR code inside the frame.
          </p>
        </div>

        {isScanning ? (
          <button
            type="button"
            onClick={() => void stopScanner()}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            <span>Stop scanner</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isStarting}
            onClick={() => void handleStart()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-60"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{isStarting ? 'Starting...' : 'Start scanner'}</span>
          </button>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-sm text-amber-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="relative mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#05060c]">
        <div
          id={elementId}
          className={`min-h-[240px] w-full ${isScanning ? 'block' : 'flex items-center justify-center'}`}
        >
          {!isScanning && (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <Camera className="h-10 w-10 text-slate-600" aria-hidden="true" />
              <p className="mt-3 text-sm text-slate-400">
                Camera is stopped. Click &ldquo;Start scanner&rdquo; to scan QR tickets.
              </p>
            </div>
          )}
        </div>

        {isScanning && paused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <PauseCircle className="h-10 w-10 text-cyan-300" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-white">Scanner paused</p>
            <p className="mt-1 text-xs text-slate-400">
              Review the verification result and click &ldquo;Scan next&rdquo;.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
