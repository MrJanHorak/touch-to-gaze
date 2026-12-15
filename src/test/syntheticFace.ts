import type { FaceFrame } from '../vision/MediaPipeTracker';
import { EYE_A, EYE_B } from '../vision/gazeFeatures';

/** Deterministic PRNG so tests never flake. */
export function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export const W = 1280;
export const H = 800;

/**
 * A synthetic face looking at screen point (sx, sy). Iris offset inside each
 * eye is a linear function of the gaze point, like a real eye over small angles.
 */
export function face(sx: number, sy: number, opts: { openA?: number; openB?: number; noise?: number; rand?: () => number; swapIris?: boolean } = {}): FaceFrame {
  const rand = opts.rand ?? rng(7);
  const n = () => (rand() - 0.5) * (opts.noise ?? 0);
  const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const gx = sx / W - 0.5; // -0.5..0.5
  const gy = sy / H - 0.5;
  const eyes = [
    { idx: EYE_A, cx: 0.42, ring: 469 },
    { idx: EYE_B, cx: 0.58, ring: 474 },
  ];
  for (const e of eyes) {
    const w = 0.06;
    lm[e.idx.left] = { x: e.cx - w / 2, y: 0.45, z: 0 };
    lm[e.idx.right] = { x: e.cx + w / 2, y: 0.45, z: 0 };
    const ix = e.cx + gx * w * 0.5 + n() * w;
    const iy = 0.45 + gy * w * 0.3 + n() * w;
    const ring = opts.swapIris ? (e.ring === 469 ? 474 : 469) : e.ring;
    const r = 0.006;
    [
      [r, 0],
      [0, r],
      [-r, 0],
      [0, -r],
    ].forEach(([dx, dy], k) => (lm[ring + k] = { x: ix + dx!, y: iy + dy!, z: 0 }));
  }
  return {
    timestamp: 0,
    matrix: null,
    landmarks: lm,
    blendshapes: {
      eyeBlinkRight: 1 - (opts.openA ?? 0.9),
      eyeBlinkLeft: 1 - (opts.openB ?? 0.9),
      eyeLookOutLeft: Math.max(0, gx) + n(),
      eyeLookInRight: Math.max(0, gx) + n(),
      eyeLookInLeft: Math.max(0, -gx) + n(),
      eyeLookOutRight: Math.max(0, -gx) + n(),
      eyeLookUpLeft: Math.max(0, -gy) + n(),
      eyeLookUpRight: Math.max(0, -gy) + n(),
      eyeLookDownLeft: Math.max(0, gy) + n(),
      eyeLookDownRight: Math.max(0, gy) + n(),
    },
  };
}

