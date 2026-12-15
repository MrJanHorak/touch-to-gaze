import { getApp } from './store';
import { input } from '../input/InputManager';
import { GazeDriver, MIN_SAMPLES_PER_TARGET } from '../input/drivers/GazeDriver';
import { calibrationTargets } from '../vision/gazeCalibration';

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
export async function runGazeCalibration(): Promise<void> {
  const driver = GazeDriver.active;
  if (running || !driver) {
    if (!driver) getApp().set({ notice: 'Choose Webcam gaze and allow the camera first' });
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
        set({ calibration: { index: i, total: targets.length, x, y, collecting: false, eyesMissing } });
        await sleep(SETTLE_MS);
        if (token.cancelled || GazeDriver.active !== driver) return;
        set({ calibration: { index: i, total: targets.length, x, y, collecting: true, eyesMissing } });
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
    const r = driver.finishCalibration();
    if (r.ok) {
      const s = getApp().settings;
      const cm = r.errorPx !== null ? r.errorPx / s.pxPerCm : null;
      set({
        gazeAccuracyPx: r.errorPx,
        notice: cm !== null ? `Gaze calibrated: about ${cm.toFixed(1)} cm off on average` : 'Gaze calibrated',
      });
    } else {
      set({ notice: 'Calibration needs a clearer view of your eyes. Try more light on your face, then calibrate again.' });
    }
  } finally {
    if (token.cancelled || GazeDriver.active !== driver) driver.cancelCalibration();
    input.registry.popScope('calibration');
    getApp().set({ calibration: null });
    if (running === token) running = null;
  }
}

export function cancelGazeCalibration(): void {
  if (running) running.cancelled = true;
}

/** Calibration error expressed as visual angle, for comparing with the 3.5° webcam budget. */
export function accuracyDegrees(errorPx: number, pxPerCm: number, distanceCm: number): number {
  const cm = errorPx / pxPerCm;
  return (Math.atan(cm / distanceCm) * 180) / Math.PI;
}
