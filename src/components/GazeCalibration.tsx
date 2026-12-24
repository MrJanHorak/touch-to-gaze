import { t } from '../i18n';
import { useEffect } from 'react';
import { useApp } from '../state/store';
import { cancelGazeCalibration } from '../state/gazeCalibrationFlow';
import { Tile } from './Tile';

/**
 * Full-screen calibration: one dot at a time. The user only has to look; the
 * dot shrinks while it is being sampled so they know to hold still. Cancel is
 * for a caregiver (tap, click or Escape); it sits away from every dot.
 */
export function GazeCalibration() {
  const c = useApp((s) => s.calibration);

  useEffect(() => {
    if (!c) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelGazeCalibration();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [c]);

  if (!c) return null;
  const textTop = c.y > window.innerHeight * 0.4 && c.y < window.innerHeight * 0.6;
  return (
    <div className="fixed inset-0 z-50 bg-ink" role="dialog" aria-modal="true" aria-label={t('Gaze calibration')}>
      <p
        className="pointer-events-none absolute left-1/2 w-[60vw] -translate-x-1/2 text-center text-2xl text-text"
        style={{ top: textTop ? '28%' : '45%' }}
        aria-live="polite"
      >
        {c.kind === 'check' ? t('Quick check: look at the dot') : t('Look at the dot until it moves')}
        {c.eyesMissing && <span className="mt-2 block text-lg text-scan">{t('Can’t see your eyes. Face the screen, with light on your face.')}</span>}
        {c.total > 1 && (
          <span className="mt-2 block text-lg text-muted">
            {t('{0} of {1}', c.index + 1, c.total)}
          </span>
        )}
      </p>
      <div
        aria-hidden
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: c.x, top: c.y }}
      >
        <span
          className="calib-ring block rounded-full border-4 border-accent"
          style={{ width: c.collecting ? 28 : 72, height: c.collecting ? 28 : 72 }}
        />
        <span className="absolute left-1/2 top-1/2 block h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-text" />
      </div>
      {/* Bottom edge, between the bottom-left and bottom-centre dots. */}
      <div className="absolute bottom-[3vh] left-[30vw] h-14 w-40">
      <Tile
        id="calib-cancel"
        label={t('Cancel calibration')}
        scope="calibration"
        group="calib"
        groupOrder={1}
        preview={t('cancel')}
        onActivate={cancelGazeCalibration}
        className="h-full w-full text-lg"
      >
        {t('Cancel')}
      </Tile>
      </div>
    </div>
  );
}
