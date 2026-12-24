import { t } from '../i18n';
import { getApp } from './store';
import { input } from '../input/InputManager';
import { GazeDriver, MIN_SAMPLES_PER_TARGET } from '../input/drivers/GazeDriver';
import { calibrationTargets } from '../vision/gazeCalibration';
import { pickProfile } from '../vision/gazeProfiles';
import { activePosition } from './gazePositions';

/** Time to move the eyes to a new dot before sampling starts. */
export const SETTLE_MS = 900;
/** Sampling time per dot (~30 frames at 30 fps). */
export const COLLECT_MS = 1200;

/** Stop early when the camera cannot see the eyes for this many dots in a row. */
export const MAX_FAILED_TARGETS_IN_A_ROW = 2;

let running: { cancelled: boolean } | null = null;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Gaze calibration: one dot at a time, centre first. The user only looks; no
 * selection is needed. Runs in its own target scope so nothing underneath can
 * fire. A dot that gets too few usable frames (blink, droop) is shown once more.
 */
export async function runGazeCalibration(target: 'new' | 'active' | 'auto' = 'auto'): Promise<void> {
  const into = target === 'auto' ? (activePosition() ? 'active' : 'new') : target;
  const driver = GazeDriver.active;
  if (running || !driver) {
    if (!driver) getApp().set({ notice: t('Choose Webcam gaze and allow the camera first') });
    return;
  }
  const token = { cancelled: false };
  running = token;
  const { settings, set } = getApp();
  const targets = calibrationTargets(settings.gazeCalibrationPoints);
  input.registry.pushScope('calibration');
  driver.beginCalibration();

  try {
    let failedInARow = 0;
    let eyesMissing = false;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]!;
      const x = Math.round(t.x * window.innerWidth);
      const y = Math.round(t.y * window.innerHeight);
      let ok = false;
      for (let attempt = 0; attempt < 2 && !ok; attempt++) {
        set({ calibration: { kind: 'full', index: i, total: targets.length, x, y, collecting: false, eyesMissing } });
        await sleep(SETTLE_MS);
        if (token.cancelled || GazeDriver.active !== driver) return;
        set({ calibration: { kind: 'full', index: i, total: targets.length, x, y, collecting: true, eyesMissing } });
        driver.beginTarget(i, x, y);
        await sleep(COLLECT_MS);
        if (token.cancelled || GazeDriver.active !== driver) return;
        ok = driver.endTarget() >= MIN_SAMPLES_PER_TARGET;
        eyesMissing = !ok;
      }
      failedInARow = ok ? 0 : failedInARow + 1;
      // Don't keep a tired user staring at dots the camera can't use.
      if (failedInARow >= MAX_FAILED_TARGETS_IN_A_ROW) break;
    }
    const r = driver.finishCalibration(into);
    if (r.ok) {
      const s = getApp().settings;
      const cm = r.errorPx !== null ? r.errorPx / s.pxPerCm : null;
      const where = r.name ? t(' for “{0}”', r.name) : '';
      set({
        notice: cm !== null ? t('Gaze calibrated{0}: about {1} cm off on average', where, cm.toFixed(1)) : t('Gaze calibrated{0}', where),
      });
    } else {
      set({ notice: t('Calibration needs a clearer view of your eyes. Try more light on your face, then calibrate again.') });
    }
  } finally {
    if (token.cancelled || GazeDriver.active !== driver) driver.cancelCalibration();
    input.registry.popScope('calibration');
    getApp().set({ calibration: null });
    if (running === token) running = null;
  }
}

/** Sampling time for the one-dot start-up check. */
export const CHECK_COLLECT_MS = 1500;
/** The check passes if the saved model is off by less than this many times its calibration error… */
export const CHECK_TOLERANCE_FACTOR = 2.5;
/** …or less than this many cm, whichever is larger. */
export const CHECK_MIN_TOLERANCE_CM = 3;

/**
 * Start-up check: one dot in the middle, ~2.5 s. Every saved position
 * (wheelchair, bed, …) is tried on the same frames; the one that fits best is
 * used, with its small offset as drift correction. If none fits, this is a new
 * position and the full calibration runs straight away (D-014).
 */
export async function runQuickCheck(): Promise<void> {
  const driver = GazeDriver.active;
  if (running || !driver) return;
  const token = { cancelled: false };
  running = token;
  const { set } = getApp();
  const x = Math.round(window.innerWidth / 2);
  const y = Math.round(window.innerHeight / 2);
  input.registry.pushScope('calibration');
  driver.beginCalibration();
  let recalibrate = false;
  try {
    set({ calibration: { kind: 'check', index: 0, total: 1, x, y, collecting: false, eyesMissing: false } });
    await sleep(SETTLE_MS);
    if (token.cancelled || GazeDriver.active !== driver) return;
    set({ calibration: { kind: 'check', index: 0, total: 1, x, y, collecting: true, eyesMissing: false } });
    driver.beginTarget(0, x, y);
    await sleep(CHECK_COLLECT_MS);
    if (token.cancelled || GazeDriver.active !== driver) return;
    driver.endTarget();
    const candidates = driver.finishCheck(x, y);
    if (!candidates) {
      driver.skipCheck();
      set({ notice: t('Couldn’t see your eyes for the check. Using your saved calibration.') });
      return;
    }
    const pxPerCm = getApp().settings.pxPerCm;
    const before = activePosition()?.id;
    const match = pickProfile(candidates, (errorPx) => Math.max(CHECK_TOLERANCE_FACTOR * (errorPx ?? 0), CHECK_MIN_TOLERANCE_CM * pxPerCm));
    if (match) {
      driver.acceptCheck(match.id, match.offset);
      const now = activePosition();
      // Only worth saying when there is more than one position to choose from.
      if (now && now.id !== before) set({ notice: t('Using your “{0}” calibration', now.name) });
    } else {
      recalibrate = true;
      set({ notice: t('This looks like a new position. Let’s calibrate it.') });
    }
  } finally {
    if (token.cancelled || GazeDriver.active !== driver) {
      driver.cancelCalibration();
      // Cancelled check: keep the saved calibration rather than leaving gaze unusable.
      if (GazeDriver.active === driver) driver.skipCheck();
    }
    input.registry.popScope('calibration');
    getApp().set({ calibration: null });
    if (running === token) running = null;
  }
  if (recalibrate) await runGazeCalibration('new');
}

export function cancelGazeCalibration(): void {
  if (running) running.cancelled = true;
}

/** Calibration error expressed as visual angle, for comparing with the 3.5° webcam budget. */
export function accuracyDegrees(errorPx: number, pxPerCm: number, distanceCm: number): number {
  const cm = errorPx / pxPerCm;
  return (Math.atan(cm / distanceCm) * 180) / Math.PI;
}
