import type { FaceFrame } from './MediaPipeTracker';
import { anglesFromMatrix } from './headPose';

/**
 * Gaze features from one MediaPipe frame (framework-free, unit-tested).
 *
 * Per eye: where the iris sits between the eye corners (horizontal) and above
 * or below the corner line (vertical), both relative to eye width so distance
 * to the camera cancels out. Plus MediaPipe's eyeLook* blendshapes and head
 * yaw/pitch, so a calibrated model can compensate for head movement.
 *
 * All positions are in the raw, unmirrored image (R-20).
 */

/** Face-mesh landmark indices. Eye A is on the image left, eye B on the image right. */
export const EYE_A = { left: 33, right: 133, upper: 159, lower: 145 } as const;
export const EYE_B = { left: 362, right: 263, upper: 386, lower: 374 } as const;
/** Iris ring points (centre excluded) for the two irises; assigned to eyes by distance. */
const IRIS_RINGS = [
  [469, 470, 471, 472],
  [474, 475, 476, 477],
] as const;

/** Below this openness an eye's iris position is not trusted (blink, ptosis). */
export const EYE_OPEN_MIN = 0.35;

export interface EyeFeatures {
  /** 0 = at the image-left corner, 1 = at the image-right corner. */
  h: number;
  /** Signed distance below the corner line, in eye widths (positive = down). */
  v: number;
  /** 0–1, from blendshapes: 1 = fully open. */
  openness: number;
}

export interface GazeFeatures {
  eyeA: EyeFeatures | null;
  eyeB: EyeFeatures | null;
  /** Positive = looking towards the image right (the user's left). */
  lookH: number;
  /** Positive = looking up. */
  lookV: number;
  yaw: number;
  pitch: number;
}

type P = { x: number; y: number };

export function extractGazeFeatures(f: FaceFrame): GazeFeatures | null {
  const lm = f.landmarks;
  if (!lm || lm.length < 478) return null;
  const pose = f.matrix ? anglesFromMatrix(f.matrix) : null;
  const b = f.blendshapes;
  const s = (k: string) => b[k] ?? 0;

  const irisCentres = IRIS_RINGS.map((ring) => centroid(ring.map((i) => lm[i]!)));
  const eyeCentreA = mid(lm[EYE_A.left]!, lm[EYE_A.right]!);
  // Assign irises by distance rather than trusting index order across model versions.
  const [irisA, irisB] =
    dist(irisCentres[0]!, eyeCentreA) <= dist(irisCentres[1]!, eyeCentreA)
      ? [irisCentres[0]!, irisCentres[1]!]
      : [irisCentres[1]!, irisCentres[0]!];

  // Blendshape Left/Right are the *subject's* sides. In the raw image the
  // subject's right eye is on the image left (eye A).
  const openA = 1 - s('eyeBlinkRight');
  const openB = 1 - s('eyeBlinkLeft');

  return {
    eyeA: eyeFeatures(lm[EYE_A.left]!, lm[EYE_A.right]!, irisA, openA),
    eyeB: eyeFeatures(lm[EYE_B.left]!, lm[EYE_B.right]!, irisB, openB),
    lookH: s('eyeLookOutLeft') + s('eyeLookInRight') - s('eyeLookInLeft') - s('eyeLookOutRight'),
    lookV: s('eyeLookUpLeft') + s('eyeLookUpRight') - s('eyeLookDownLeft') - s('eyeLookDownRight'),
    yaw: pose?.yaw ?? 0,
    pitch: pose?.pitch ?? 0,
  };
}

function eyeFeatures(cornerL: P, cornerR: P, iris: P, openness: number): EyeFeatures | null {
  const ax = cornerR.x - cornerL.x;
  const ay = cornerR.y - cornerL.y;
  const w2 = ax * ax + ay * ay;
  if (w2 < 1e-10) return null;
  const dx = iris.x - cornerL.x;
  const dy = iris.y - cornerL.y;
  return {
    h: (dx * ax + dy * ay) / w2,
    // Perpendicular, image-down positive (image y grows downwards).
    v: (ax * dy - ay * dx) / w2,
    openness: clamp01(openness),
  };
}

/** Which eyes can be used this frame. */
export type EyeSet = 'both' | 'a' | 'b';

export function usableEyes(g: GazeFeatures, minOpen = EYE_OPEN_MIN): EyeSet | null {
  const a = !!g.eyeA && g.eyeA.openness >= minOpen;
  const b = !!g.eyeB && g.eyeB.openness >= minOpen;
  return a && b ? 'both' : a ? 'a' : b ? 'b' : null;
}

/** Tracking confidence 0–1: the more open of the two eyes (drooping lids on one side still work). */
export function gazeConfidence(g: GazeFeatures): number {
  return Math.max(g.eyeA?.openness ?? 0, g.eyeB?.openness ?? 0);
}

/** Feature vector for a regression model using the given eyes. */
export function featureVector(g: GazeFeatures, eyes: EyeSet): number[] {
  const v: number[] = [];
  if ((eyes === 'both' || eyes === 'a') && g.eyeA) v.push(g.eyeA.h, g.eyeA.v);
  if ((eyes === 'both' || eyes === 'b') && g.eyeB) v.push(g.eyeB.h, g.eyeB.v);
  v.push(g.lookH, g.lookV, g.yaw, g.pitch);
  return v;
}

function centroid(ps: P[]): P {
  let x = 0;
  let y = 0;
  for (const p of ps) {
    x += p.x;
    y += p.y;
  }
  return { x: x / ps.length, y: y / ps.length };
}
function mid(a: P, b: P): P {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
function dist(a: P, b: P): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}
