import type { InputMode } from '../types/input';

/*
 * Target sizing from tracker accuracy (see docs/reasearch.md, "Optical limits").
 * error radius = viewing distance × tan(angular error); usable target ≈ 2 × radius.
 */

export function errorRadiusCm(errorDeg: number, distanceCm: number): number {
  return distanceCm * Math.tan((errorDeg * Math.PI) / 180);
}

export function minTargetCm(errorDeg: number, distanceCm: number): number {
  return 2 * errorRadiusCm(errorDeg, distanceCm);
}

/** Typical angular error per input mode (degrees). Touch is expressed as an equivalent. */
export const MODE_ERROR_DEG: Record<InputMode, number> = {
  touch: 0.9, // ~1 cm fingertip target at 60 cm
  switch: 0, // scanning: no pointing error
  head: 1.5,
  'webcam-gaze': 3.5,
  'precision-dwell': 0.9,
};

export function minTargetPx(mode: InputMode, distanceCm: number, pxPerCm: number, overrideDeg?: number): number {
  const deg = overrideDeg ?? MODE_ERROR_DEG[mode];
  return minTargetCm(deg, distanceCm) * pxPerCm;
}

/** Modes whose precision is too coarse for single-dwell QWERTY. */
export function requiresCoarseKeyboard(mode: InputMode): boolean {
  return mode === 'webcam-gaze';
}

/** Pointer modes select by dwelling. */
export function usesDwell(mode: InputMode): boolean {
  return mode === 'head' || mode === 'webcam-gaze' || mode === 'precision-dwell';
}
