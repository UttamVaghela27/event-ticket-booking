import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import { Camera, CameraOff, Loader2, PauseCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface QrScannerBoxProps {
  paused: boolean;
  onScan: (decodedText: string) => void;
}

interface CameraOption {
  id: string;
  label: string;
}

const QR_READER_ELEMENT_ID = 'qr-reader';
const SCAN_CONFIG = { fps: 10, qrbox: { width: 220, height: 220 } };

const CAMERA_ERROR_RULES: ReadonlyArray<{
  names: readonly string[];
  pattern: RegExp;
  message: string;
}> = [
  {
    names: ['NotAllowedError', 'PermissionDeniedError'],
    pattern: /permission|denied/i,
    message: 'Camera permission was denied. Allow camera access or use the manual token input.',
  },
  {
    names: ['NotFoundError', 'DevicesNotFoundError'],
    pattern: /not found|no camera/i,
    message: 'No camera was found on this device. Use the manual token input below.',
  },
  {
    names: ['NotReadableError', 'TrackStartError', 'AbortError'],
    pattern: /in use|could not start video source|abort/i,
    message:
      'Camera appears to be in use by another app or tab. Close it and retry, or paste the token manually.',
  },
];

function mapCameraErrorMessage(err: unknown): string {
  const errName = err instanceof Error ? err.name : '';
  const errMessage = err instanceof Error ? err.message : String(err ?? '');

  const matched = CAMERA_ERROR_RULES.find(
    (rule) => rule.names.includes(errName) || rule.pattern.test(errMessage),
  );

  return (
    matched?.message ??
    'Unable to start camera scanner. Try again or paste the ticket token manually.'
  );
}

function formatErrorDetail(err: unknown): string {
  if (err instanceof Error) {
    return `${err.name || 'Error'}: ${err.message || 'Unknown error'}`;
  }
  return String(err ?? 'Unknown camera error');
}

function isOverconstrainedError(err: unknown): boolean {
  const errName = err instanceof Error ? err.name : '';
  const errMessage = err instanceof Error ? err.message : String(err ?? '');
  return errName === 'OverconstrainedError' || /overconstrained/i.test(errMessage);
}

function pickPreferredCameraId(cameras: CameraOption[]): string {
  const rear = cameras.find((cam) => /back|rear|environment/i.test(cam.label));
  return (rear ?? cameras[0])?.id ?? '';
}

/**
 * Camera QR scanner component wrapping html5-qrcode.
 * Keeps #qr-reader mounted and visibly sized so html5-qrcode can measure and render <video>.
 */
export function QrScannerBox({ paused, onScan }: QrScannerBoxProps) {
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startPromiseRef = useRef<Promise<unknown> | null>(null);
  const startingRef = useRef(false);
  const isScanningRef = useRef(false);
  const mountedRef = useRef(false);
  const pausedRef = useRef(paused);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const getOrCreateScanner = useCallback((): Html5Qrcode => {
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode(QR_READER_ELEMENT_ID);
    }
    return scannerRef.current;
  }, []);

  const stopScanner = useCallback(async () => {
    const pendingStart = startPromiseRef.current;
    if (pendingStart) {
      try {
        await pendingStart;
      } catch {
        // Ignore failed start during stop or unmount cleanup.
      }
    }

    const scanner = scannerRef.current;
    if (scanner) {
      try {
        const state = scanner.getState?.();
        if (
          state === Html5QrcodeScannerState.SCANNING ||
          state === Html5QrcodeScannerState.PAUSED
        ) {
          await scanner.stop();
          scanner.clear();
        }
      } catch {
        // Ignore benign stop/clear DOM or stream interruption errors.
      }
    }

    startingRef.current = false;
    isScanningRef.current = false;
    if (mountedRef.current) {
      setIsStarting(false);
      setIsScanning(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    let cancelled = false;
    if (window.isSecureContext && typeof Html5Qrcode.getCameras === 'function') {
      void Html5Qrcode.getCameras()
        .then((devices) => {
          if (cancelled || !Array.isArray(devices) || devices.length === 0) {
            return;
          }
          const options = devices.map((device, idx) => ({
            id: device.id,
            label: device.label || `Camera ${idx + 1}`,
          }));
          setCameras(options);
          setSelectedCameraId((prev) => prev || pickPreferredCameraId(options));
        })
        .catch(() => {
          // Camera enumeration before permission prompt may fail; facingMode fallback still works.
        });
    }

    return () => {
      cancelled = true;
      mountedRef.current = false;
      void stopScanner();
    };
  }, [stopScanner]);

  useEffect(() => {
    const prevPaused = pausedRef.current;
    pausedRef.current = paused;

    const scanner = scannerRef.current;
    if (!scanner || !isScanningRef.current || prevPaused === paused) {
      return;
    }

    try {
      const state = scanner.getState?.();
      if (paused && state === Html5QrcodeScannerState.SCANNING) {
        scanner.pause(true);
      } else if (!paused && state === Html5QrcodeScannerState.PAUSED) {
        scanner.resume();
      }
    } catch {
      // Ignore state transition errors when underlying camera stream is already stopped.
    }
  }, [paused]);

  const startWithTarget = useCallback(
    async (scanner: Html5Qrcode, target: string | MediaTrackConstraints) => {
      const startPromise = scanner.start(
        target,
        SCAN_CONFIG,
        (decodedText) => {
          if (!pausedRef.current) {
            onScanRef.current(decodedText);
          }
        },
        () => {
          // Per-frame decode misses are expected until a QR code is visible.
        },
      );

      startPromiseRef.current = startPromise;
      await startPromise;
    },
    [],
  );

  const handleStart = async () => {
    if (startingRef.current || isScanningRef.current) {
      return;
    }

    setErrorMessage(null);
    setErrorDetail(null);

    if (!window.isSecureContext) {
      const msg = 'Camera scanning requires HTTPS or localhost. Use the manual token input instead.';
      setErrorMessage(msg);
      setErrorDetail('SecurityError: Camera requires HTTPS or localhost');
      return;
    }

    startingRef.current = true;
    setIsStarting(true);

    const scanner = getOrCreateScanner();
    const initialTarget: string | MediaTrackConstraints = selectedCameraId
      ? selectedCameraId
      : { facingMode: 'environment' };

    try {
      try {
        await startWithTarget(scanner, initialTarget);
      } catch (firstErr) {
        console.error('QR scanner start failed:', firstErr);

        if (isOverconstrainedError(firstErr) && typeof Html5Qrcode.getCameras === 'function') {
          const detected = await Html5Qrcode.getCameras().catch(() => []);
          const fallbackId = cameras[0]?.id ?? detected[0]?.id;
          if (!fallbackId) {
            throw firstErr;
          }
          await startWithTarget(scanner, fallbackId);
        } else {
          throw firstErr;
        }
      }

      if (!mountedRef.current) {
        return;
      }

      isScanningRef.current = true;
      setIsScanning(true);
    } catch (err) {
      console.error('QR scanner failed to start:', err);
      isScanningRef.current = false;
      if (mountedRef.current) {
        setIsScanning(false);
        setErrorMessage(mapCameraErrorMessage(err));
        setErrorDetail(formatErrorDetail(err));
      }
    } finally {
      startPromiseRef.current = null;
      startingRef.current = false;
      if (mountedRef.current) {
        setIsStarting(false);
      }
    }
  };

  const statusText = errorDetail
    ? errorDetail
    : isStarting
      ? 'Camera starting...'
      : isScanning
        ? 'Camera active'
        : 'Camera idle';

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Camera QR Scanner</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Prefers rear camera. Hold the attendee&apos;s QR code inside the frame.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isScanning && (
            <button
              type="button"
              disabled={isStarting}
              onClick={() => void handleStart()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.35)] transition hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isStarting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isStarting ? 'Starting camera...' : 'Start scanner'}</span>
            </button>
          )}

          {(isScanning || isStarting) && (
            <button
              type="button"
              onClick={() => void stopScanner()}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/25 focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              <CameraOff className="h-4 w-4" aria-hidden="true" />
              <span>Stop scanner</span>
            </button>
          )}
        </div>
      </div>

      {cameras.length > 0 && (
        <div className="mt-4">
          <label
            htmlFor="qr-camera-select"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-300 uppercase"
          >
            Camera
          </label>
          <select
            id="qr-camera-select"
            aria-label="Select camera"
            disabled={isScanning || isStarting}
            value={selectedCameraId}
            onChange={(e) => setSelectedCameraId(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/40 disabled:opacity-60"
          >
            {cameras.map((cam) => (
              <option key={cam.id} value={cam.id}>
                {cam.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-sm text-amber-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="relative mt-4 min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#05060c]">
        {/* html5-qrcode owns #qr-reader exclusively: always mounted and non-hidden so video gets real layout dimensions. */}
        <div id={QR_READER_ELEMENT_ID} className="min-h-[280px] w-full" />

        {!isScanning && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#05060c] px-4 py-12 text-center">
            <Camera className="h-10 w-10 text-slate-600" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-400">
              {isStarting
                ? 'Initializing camera stream...'
                : 'Camera is stopped. Click "Start scanner" to scan QR tickets.'}
            </p>
          </div>
        )}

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

      <p
        data-testid="camera-status"
        className={`mt-2.5 text-xs font-medium ${
          errorDetail
            ? 'text-rose-300'
            : isScanning
              ? 'text-emerald-300'
              : 'text-slate-400'
        }`}
      >
        {statusText}
      </p>
    </div>
  );
}
