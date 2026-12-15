import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FaceFrame } from '../../vision/MediaPipeTracker';
import { DEFAULT_SETTINGS, type Settings } from '../../types/settings';
import type { InputContext, ScreenPoint } from '../../types/input';
import { face, rng } from '../../test/syntheticFace';

let listener: ((f: FaceFrame | null) => void) | null = null;
vi.mock('../../vision/MediaPipeTracker', () => ({
  faceTracker: {
    subscribe: vi.fn((fn: (f: FaceFrame | null) => void) => {
      listener = fn;
      return () => {
        listener = null;
      };
    }),
  },
}));

const { GazeDriver, clearGazeCalibration, hasGazeCalibration, GAZE_HOLD_MS } = await import('./GazeDriver');
const { faceTracker } = await import('../../vision/MediaPipeTracker');
const { getApp } = await import('../../state/store');
const { input } = await import('../InputManager');
const { runGazeCalibration, cancelGazeCalibration, SETTLE_MS, COLLECT_MS, MAX_FAILED_TARGETS_IN_A_ROW } = await import('../../state/gazeCalibrationFlow');

function ctx(settings: Partial<Settings> = {}) {
  const points: (ScreenPoint | null)[] = [];
  const calls = { pause: 0, calibrate: 0, status: '' };
  const c: InputContext = {
    emitPoint: (p) => points.push(p),
    scanStep: () => {},
    scanSelect: () => {},
    getSettings: () => ({ ...DEFAULT_SETTINGS, cameraConsent: true, ...settings }),
    setStatus: (s) => (calls.status = s),
    requestPause: () => calls.pause++,
    requestCalibration: () => calls.calibrate++,
  };
  return { c, points, calls };
}

/** Stamp a synthetic face frame with a time. */
const at = (f: FaceFrame, t: number): FaceFrame => ({ ...f, timestamp: t });

/** Calibrate through the driver API directly, looking exactly at each target. */
function calibrateDirect(d: InstanceType<typeof GazeDriver>, frames = 20) {
  const rand = rng(3);
  d.beginCalibration();
  const targets = [[100, 80], [640, 400], [1180, 80], [1180, 720], [100, 720], [640, 80], [1180, 400], [640, 720], [100, 400]] as const;
  targets.forEach(([x, y], i) => {
    d.beginTarget(i, x, y);
    for (let k = 0; k < frames; k++) listener!(at(face(x, y, { noise: 0.02, rand }), k));
    d.endTarget();
  });
  return d.finishCalibration();
}

describe('GazeDriver', () => {
  beforeEach(() => {
    clearGazeCalibration();
    vi.mocked(faceTracker.subscribe).mockClear();
    listener = null;
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
  });

  it('never starts the camera without consent', () => {
    const d = new GazeDriver();
    const { c, points } = ctx({ cameraConsent: false });
    d.start(c);
    expect(faceTracker.subscribe).not.toHaveBeenCalled();
    expect(points).toEqual([null]);
    expect(d.status).toMatch(/Allow camera/);
  });

  it('asks for calibration once, when a face is first seen', () => {
    const d = new GazeDriver();
    const { c, calls, points } = ctx();
    d.start(c);
    listener!(null);
    expect(calls.calibrate).toBe(0);
    listener!(at(face(640, 400), 1));
    listener!(at(face(640, 400), 2));
    expect(calls.calibrate).toBe(1);
    expect(points.every((p) => p === null)).toBe(true);
  });

  it('after calibration, points follow the eyes', () => {
    const d = new GazeDriver();
    const { c, points } = ctx();
    d.start(c);
    const r = calibrateDirect(d);
    expect(r.ok).toBe(true);
    expect(r.points).toBe(9);
    expect(r.errorPx).toBeLessThan(60);
    expect(hasGazeCalibration()).toBe(true);
    for (let t = 0; t < 60; t++) listener!(at(face(1000, 200), 1000 + t * 33));
    const p = points.at(-1)!;
    expect(Math.hypot(p.x - 1000, p.y - 200)).toBeLessThan(80);
  });

  it('holds the last point through a blink, then lets go', () => {
    const d = new GazeDriver();
    const { c, points } = ctx();
    d.start(c);
    calibrateDirect(d);
    for (let t = 0; t < 30; t++) listener!(at(face(300, 300), t * 33));
    const last = points.at(-1)!;
    const closed = (t: number) => at(face(300, 300, { openA: 0.05, openB: 0.05 }), t);
    listener!(closed(29 * 33 + 100));
    expect(points.at(-1)).toMatchObject({ x: last.x, y: last.y });
    listener!(closed(29 * 33 + GAZE_HOLD_MS + 50));
    expect(points.at(-1)).toBeNull();
  });

  it('keeps tracking with one drooping eyelid', () => {
    const d = new GazeDriver();
    const { c, points } = ctx();
    d.start(c);
    calibrateDirect(d);
    for (let t = 0; t < 60; t++) listener!(at(face(1000, 600, { openA: 0.15 }), t * 33));
    const p = points.at(-1)!;
    expect(p).not.toBeNull();
    expect(Math.hypot(p.x - 1000, p.y - 600)).toBeLessThan(120);
  });

  it('pauses the app after the set time without usable gaze, once', () => {
    const d = new GazeDriver();
    const { c, calls } = ctx({ gazeAutoPauseSec: 10 });
    d.start(c);
    calibrateDirect(d);
    listener!(at(face(640, 400), 0));
    // Eyes closed from t = 1 s (frames carry the camera clock).
    const closed = (t: number) => at(face(640, 400, { openA: 0, openB: 0 }), t);
    listener!(closed(1000));
    listener!(closed(10_500));
    expect(calls.pause).toBe(0);
    listener!(closed(11_100));
    listener!(closed(12_000));
    expect(calls.pause).toBe(1);
    expect(calls.status).toMatch(/eyes/);
  });

  it('fails calibration honestly when the eyes are never visible', () => {
    const d = new GazeDriver();
    const { c } = ctx();
    d.start(c);
    d.beginCalibration();
    for (let i = 0; i < 9; i++) {
      d.beginTarget(i, i * 100, 100);
      for (let k = 0; k < 20; k++) listener!(at(face(i * 100, 100, { openA: 0, openB: 0 }), k));
      expect(d.endTarget()).toBe(0);
    }
    expect(d.finishCalibration()).toMatchObject({ ok: false, points: 0 });
    expect(hasGazeCalibration()).toBe(false);
  });
});

describe('calibration flow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearGazeCalibration();
    getApp().set({ calibration: null, gazeAccuracyPx: null, notice: null });
  });
  afterEach(() => vi.useRealTimers());

  it('shows each dot, samples while the user looks at it, and reports accuracy', async () => {
    const d = new GazeDriver();
    const { c } = ctx();
    d.start(c);
    const rand = rng(11);
    // A user who looks exactly where the dot is, at ~30 fps.
    let t = 0;
    const feed = setInterval(() => {
      const cal = getApp().calibration;
      if (cal) listener?.(at(face(cal.x, cal.y, { noise: 0.02, rand }), (t += 33)));
    }, 33);
    const seen: number[] = [];
    const unsub = (await import('../../state/store')).useApp.subscribe((s) => {
      if (s.calibration && seen.at(-1) !== s.calibration.index) seen.push(s.calibration.index);
    });
    const done = runGazeCalibration();
    expect(input.registry.activeScope()).toBe('calibration');
    await vi.advanceTimersByTimeAsync(9 * (SETTLE_MS + COLLECT_MS) + 100);
    await done;
    clearInterval(feed);
    unsub();
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(getApp().calibration).toBeNull();
    expect(input.registry.activeScope()).toBe('main');
    expect(hasGazeCalibration()).toBe(true);
    expect(getApp().gazeAccuracyPx).not.toBeNull();
    expect(getApp().notice).toMatch(/cm off on average/);
    d.stop();
  });

  it('can be cancelled, leaving no partial calibration behind', async () => {
    const d = new GazeDriver();
    const { c } = ctx();
    d.start(c);
    const done = runGazeCalibration();
    await vi.advanceTimersByTimeAsync(SETTLE_MS + 100);
    cancelGazeCalibration();
    await vi.advanceTimersByTimeAsync(COLLECT_MS + 100);
    await done;
    expect(getApp().calibration).toBeNull();
    expect(input.registry.activeScope()).toBe('main');
    expect(hasGazeCalibration()).toBe(false);
    d.stop();
  });

  it('stops early and explains when the camera cannot see the eyes', async () => {
    const d = new GazeDriver();
    const { c } = ctx();
    d.start(c);
    const done = runGazeCalibration();
    // No frames at all: every dot fails, each shown twice.
    await vi.advanceTimersByTimeAsync(MAX_FAILED_TARGETS_IN_A_ROW * 2 * (SETTLE_MS + COLLECT_MS) + 100);
    await done;
    expect(getApp().calibration).toBeNull();
    expect(hasGazeCalibration()).toBe(false);
    expect(getApp().notice).toMatch(/clearer view of your eyes/);
    d.stop();
  });
});
