import { describe, expect, it } from 'vitest';
import { face, H, rng, W } from '../test/syntheticFace';
import { extractGazeFeatures, gazeConfidence, usableEyes } from './gazeFeatures';
import { calibrationTargets, fitGazeModel, fitLinear, leaveOnePointOutError, solve, type CalibrationSample } from './gazeCalibration';

function calibrate(opts: { noise?: number; openA?: number; perPoint?: number } = {}): CalibrationSample[] {
  const rand = rng(42);
  const out: CalibrationSample[] = [];
  calibrationTargets(9).forEach((t, point) => {
    const x = t.x * W;
    const y = t.y * H;
    for (let i = 0; i < (opts.perPoint ?? 20); i++) {
      out.push({ point, x, y, features: extractGazeFeatures(face(x, y, { noise: opts.noise ?? 0.02, rand, openA: opts.openA }))! });
    }
  });
  return out;
}

describe('gaze features', () => {
  it('places the iris between the eye corners', () => {
    const centre = extractGazeFeatures(face(W / 2, H / 2))!;
    expect(centre.eyeA!.h).toBeCloseTo(0.5);
    expect(centre.eyeA!.v).toBeCloseTo(0);
    const right = extractGazeFeatures(face(W, H / 2))!;
    expect(right.eyeA!.h).toBeGreaterThan(0.6);
    expect(right.lookH).toBeGreaterThan(0);
    const down = extractGazeFeatures(face(W / 2, H))!;
    expect(down.eyeB!.v).toBeGreaterThan(0);
    expect(down.lookV).toBeLessThan(0);
  });

  it('assigns irises to eyes by position, not landmark order', () => {
    const a = extractGazeFeatures(face(W * 0.8, H / 2))!;
    const b = extractGazeFeatures(face(W * 0.8, H / 2, { swapIris: true }))!;
    expect(b.eyeA!.h).toBeCloseTo(a.eyeA!.h);
    expect(b.eyeB!.h).toBeCloseTo(a.eyeB!.h);
  });

  it('uses whichever eyes are open; confidence is the more open eye', () => {
    expect(usableEyes(extractGazeFeatures(face(0, 0))!)).toBe('both');
    const droop = extractGazeFeatures(face(0, 0, { openA: 0.2 }))!;
    expect(usableEyes(droop)).toBe('b');
    expect(gazeConfidence(droop)).toBeCloseTo(0.9);
    expect(usableEyes(extractGazeFeatures(face(0, 0, { openA: 0.1, openB: 0.1 }))!)).toBeNull();
  });

  it('returns null without the iris landmarks', () => {
    expect(extractGazeFeatures({ timestamp: 0, matrix: null, landmarks: [], blendshapes: {} })).toBeNull();
  });
});

describe('gaze calibration', () => {
  it('solves a linear system', () => {
    expect(solve([[2, 1], [1, 3]], [3, 5])!.map((v) => +v.toFixed(6))).toEqual([0.8, 1.4]);
    expect(solve([[1, 2], [2, 4]], [1, 2])).toBeNull();
  });

  it('refuses to fit with too few samples', () => {
    expect(fitLinear([[1, 2]], [1], [1])).toBeNull();
  });

  it('learns the mapping from 9 points and predicts unseen points', () => {
    const model = fitGazeModel(calibrate())!;
    const rand = rng(99);
    let worst = 0;
    for (const [x, y] of [[300, 200], [900, 600], [640, 120], [1100, 400]] as const) {
      const p = model.predict(extractGazeFeatures(face(x, y, { noise: 0.02, rand }))!)!;
      worst = Math.max(worst, Math.hypot(p.x - x, p.y - y));
    }
    expect(worst).toBeLessThan(120); // ~3 cm on a typical laptop, the webcam-gaze budget
  });

  it('keeps working with one drooping eyelid (ptosis)', () => {
    const model = fitGazeModel(calibrate())!;
    expect(model.has('a') && model.has('b')).toBe(true);
    const p = model.predict(extractGazeFeatures(face(1000, 600, { openA: 0.15 }))!)!;
    expect(Math.hypot(p.x - 1000, p.y - 600)).toBeLessThan(150);
    expect(model.predict(extractGazeFeatures(face(1000, 600, { openA: 0.1, openB: 0.1 }))!)).toBeNull();
  });

  it('can be calibrated by someone whose eyelid droops throughout', () => {
    const model = fitGazeModel(calibrate({ openA: 0.2 }))!;
    expect(model.has('both')).toBe(false);
    expect(model.has('b')).toBe(true);
  });

  it('reports a held-out accuracy estimate that grows with noise', () => {
    const clean = leaveOnePointOutError(calibrate({ noise: 0.01 }))!;
    const noisy = leaveOnePointOutError(calibrate({ noise: 0.08 }))!;
    expect(clean).toBeLessThan(noisy);
    expect(leaveOnePointOutError(calibrate().filter((s) => s.point < 3))).toBeNull();
  });

  it('orders targets centre first', () => {
    expect(calibrationTargets(9)[0]).toEqual({ x: 0.5, y: 0.5 });
    expect(calibrationTargets(9)).toHaveLength(9);
    expect(calibrationTargets(5)).toHaveLength(5);
  });
});
