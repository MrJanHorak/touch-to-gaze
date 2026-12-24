import { msg, t } from '../i18n';
import { useEffect, useRef } from 'react';
import { useApp, type CameraState } from '../state/store';

const MESSAGES: Record<CameraState, string> = {
  off: '',
  starting: msg('Starting camera…'),
  on: msg('Camera on · stays on this device'),
  'no-face': msg('Camera on · can’t see your face'),
  denied: msg('Camera blocked. Allow it in the browser’s site settings.'),
  unavailable: msg('No camera found'),
  error: msg('Camera could not start'),
};

/**
 * Always visible while the camera is in use (docs/PRIVACY.md rule 1): a small
 * mirrored preview so people can see what the camera sees, plus plain status.
 * Mirroring is CSS-only; the tracker always reads the raw frame (R-20).
 */
export function CameraIndicator() {
  const camera = useApp((s) => s.camera);
  const stream = useApp((s) => s.cameraStream);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.srcObject = stream;
    if (stream) void v.play().catch(() => {});
  }, [stream]);

  if (camera === 'off') return null;
  const live = camera === 'on' || camera === 'no-face';
  return (
    <div data-rest className="flex flex-col gap-1 rounded-xl bg-panel p-1.5" role="status" aria-live="polite">
      {live && (
        <video
          ref={ref}
          muted
          playsInline
          aria-hidden
          className="pointer-events-none aspect-[4/3] w-full rounded-lg object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
      )}
      <p className="flex items-center gap-1.5 text-xs leading-tight text-text">
        <span
          aria-hidden
          className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${live ? (camera === 'on' ? 'bg-accent' : 'bg-scan') : 'bg-muted'}`}
        />
        {t(MESSAGES[camera])}
      </p>
    </div>
  );
}
