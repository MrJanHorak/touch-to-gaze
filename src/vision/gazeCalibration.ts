import { featureVector, usableEyes, type EyeSet, type GazeFeatures } from './gazeFeatures';

/**
 * Calibration for webcam gaze: the user looks at a few known points, and a
 * ridge regression maps gaze features → screen pixels. Framework-free and
 * unit-tested. Calibration data lives in memory only (docs/PRIVACY.md rule 1).
 */

/** Normalised screen positions, centre first so a tired user gets the most useful point early. */
export function calibrationTargets(count: 5 | 9 = 9): { x: number; y: number }[] {
  const lo = 0.1;
  const hi = 0.9;
  const five = [
    { x: 0.5, y: 0.5 },
    { x: lo, y: lo },
    { x: hi, y: lo },
    { x: hi, y: hi },
    { x: lo, y: hi },
  ];
  if (count === 5) return five;
  return [...five, { x: 0.5, y: lo }, { x: hi, y: 0.5 }, { x: 0.5, y: hi }, { x: lo, y: 0.5 }];
}

export interface CalibrationSample {
  /** Index of the target this sample was collected for. */
  point: number;
  /** Target position in CSS px. */
  x: number;
  y: number;
  features: GazeFeatures;
}

/** Ridge regression on standardised features, one output. */
export class LinearModel {
  constructor(
    private mean: number[],
    private std: number[],
    private wx: number[],
    private wy: number[],
  ) {}

  predict(f: number[]): { x: number; y: number } {
    let x = this.wx[0]!;
    let y = this.wy[0]!;
    for (let i = 0; i < f.length; i++) {
      const z = (f[i]! - this.mean[i]!) / this.std[i]!;
      x += this.wx[i + 1]! * z;
      y += this.wy[i + 1]! * z;
    }
    return { x, y };
  }
}

export function fitLinear(rows: number[][], xs: number[], ys: number[], lambda = 1): LinearModel | null {
  const n = rows.length;
  const d = rows[0]?.length ?? 0;
  if (n < d + 2 || d === 0) return null;
  const mean = new Array<number>(d).fill(0);
  const std = new Array<number>(d).fill(0);
  for (const r of rows) for (let j = 0; j < d; j++) mean[j]! += r[j]! / n;
  for (const r of rows) for (let j = 0; j < d; j++) std[j]! += (r[j]! - mean[j]!) ** 2 / n;
  for (let j = 0; j < d; j++) std[j] = Math.sqrt(std[j]!) || 1;

  // Design matrix with a bias column; the bias is not regularised.
  const k = d + 1;
  const A: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const bx = new Array<number>(k).fill(0);
  const by = new Array<number>(k).fill(0);
  for (let i = 0; i < n; i++) {
    const z = [1, ...rows[i]!.map((v, j) => (v - mean[j]!) / std[j]!)];
    for (let a = 0; a < k; a++) {
      bx[a]! += z[a]! * xs[i]!;
      by[a]! += z[a]! * ys[i]!;
      for (let b = 0; b < k; b++) A[a]![b]! += z[a]! * z[b]!;
    }
  }
  for (let a = 1; a < k; a++) A[a]![a]! += lambda;
  const wx = solve(A, bx);
  const wy = solve(A, by);
  return wx && wy ? new LinearModel(mean, std, wx, wy) : null;
}

/** Three models, so one drooping or closed eye does not stop gaze (ptosis). */
export class GazeModel {
  constructor(private models: Partial<Record<EyeSet, LinearModel>>) {}

  predict(g: GazeFeatures): { x: number; y: number } | null {
    const eyes = usableEyes(g);
    if (!eyes) return null;
    // Fall back to a single-eye model if the two-eye one could not be fitted.
    const order: EyeSet[] = eyes === 'both' ? ['both', 'a', 'b'] : [eyes];
    for (const e of order) {
      const m = this.models[e];
      if (m) return m.predict(featureVector(g, e));
    }
    return null;
  }

  has(e: EyeSet): boolean {
    return !!this.models[e];
  }
}

export function fitGazeModel(samples: CalibrationSample[], lambda = 1): GazeModel | null {
  const models: Partial<Record<EyeSet, LinearModel>> = {};
  for (const eyes of ['both', 'a', 'b'] as const) {
    // A sample counts for a model if every eye that model needs was open.
    const usable = samples.filter((s) => {
      const u = usableEyes(s.features);
      return u === 'both' || u === eyes;
    });
    const m = fitLinear(
      usable.map((s) => featureVector(s.features, eyes)),
      usable.map((s) => s.x),
      usable.map((s) => s.y),
      lambda,
    );
    if (m) models[eyes] = m;
  }
  return Object.keys(models).length ? new GazeModel(models) : null;
}

/**
 * Honest accuracy estimate: for each target, fit without it and measure how
 * far the prediction (median of its samples) lands from it. Returns the mean
 * error in px, or null if there are too few points.
 */
export function leaveOnePointOutError(samples: CalibrationSample[], lambda = 1): number | null {
  const points = [...new Set(samples.map((s) => s.point))];
  if (points.length < 4) return null;
  const errors: number[] = [];
  for (const p of points) {
    const model = fitGazeModel(
      samples.filter((s) => s.point !== p),
      lambda,
    );
    const held = samples.filter((s) => s.point === p);
    if (!model || !held.length) continue;
    const preds = held.map((s) => model.predict(s.features)).filter((v): v is { x: number; y: number } => !!v);
    if (!preds.length) continue;
    const mx = median(preds.map((q) => q.x));
    const my = median(preds.map((q) => q.y));
    errors.push(Math.hypot(mx - held[0]!.x, my - held[0]!.y));
  }
  return errors.length ? errors.reduce((a, b) => a + b, 0) / errors.length : null;
}

/** Gaussian elimination with partial pivoting. Returns null if singular. */
export function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[piv]![c]!)) piv = r;
    if (Math.abs(M[piv]![c]!) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv]!, M[c]!];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r]![c]! / M[c]![c]!;
      for (let k = c; k <= n; k++) M[r]![k]! -= f * M[c]![k]!;
    }
  }
  return M.map((row, i) => row[n]! / row[i]!);
}

function median(v: number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
