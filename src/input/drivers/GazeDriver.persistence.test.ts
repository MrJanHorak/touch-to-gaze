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

const G = await import('./GazeDriver');
const { GazeDriver, clearGazeCalibration, hasGazeCalibration, resetGazeSessionForTests, MAX_BIAS_FRACTION } = G;
const { listGazeCalibrations, saveGazeCalibration, deleteGazeCalibration } = await import('../../storage/db');
const positions = await import('../../state/gazePositions');
const onlySaved = async () => {
  const rows = await listGazeCalibrations();
  expect(rows).toHaveLength(1);
  return rows[0]!.calibration;
};
const { getApp, useApp } = await import('../../state/store');
const flow = await import('../../state/gazeCalibrationFlow');

function ctx(settings: Partial<Settings> = {}) {
  const points: (ScreenPoint | null)[] = [];
  const asked: ('full' | 'check')[] = [];
  const c: InputContext = {
    emitPoint: (p) => points.push(p),
    scanStep: () => {},
    scanSelect: () => {},
    getSettings: () => ({ ...DEFAULT_SETTINGS, cameraConsent: true, ...settings }),
    setStatus: () => {},
    requestPause: () => {},
    requestCalibration: (k) => asked.push(k),
  };
  return { c, points, asked };
}

const at = (f: FaceFrame, t: number): FaceFrame => ({ ...f, timestamp: t });
const flush = () => new Promise((r) => setTimeout(r, 20));
const screen = (w: number, h: number) => {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: h, configurable: true });
};

function calibrateDirect(d: InstanceType<typeof GazeDriver>) {
  const rand = rng(3);
  d.beginCalibration();
  const targets = [[100, 80], [640, 400], [1180, 80], [1180, 720], [100, 720], [640, 80], [1180, 400], [640, 720], [100, 400]] as const;
  targets.forEach(([x, y], i) => {
    d.beginTarget(i, x, y);
    for (let k = 0; k < 20; k++) listener!(at(face(x, y, { noise: 0.02, rand }), k));
    d.endTarget();
  });
  return d.finishCalibration();
}

/** Calibrate, save, then forget everything in memory as if the page reloaded. */
async function calibrateAndReload() {
  const d = new GazeDriver();
  d.start(ctx().c);
  await d.ready();
  expect(calibrateDirect(d).ok).toBe(true);
  d.stop();
  await flush();
  resetGazeSessionForTests();
}

function look(x: number, y: number, frames = 60, t0 = 1000) {
  for (let i = 0; i < frames; i++) listener!(at(face(x, y), t0 + i * 33));
}

describe('saved gaze calibration', () => {
  beforeEach(async () => {
    screen(1280, 800);
    resetGazeSessionForTests();
    await deleteGazeCalibration();
  });

  it('is saved as numbers only and survives a reload', async () => {
    await calibrateAndReload();
    const saved = await onlySaved();
    expect(saved).toMatchObject({ version: 1, screen: { w: 1280, h: 800 }, points: 9, bias: { x: 0, y: 0 }, name: 'Usual position' });
    expect(JSON.stringify(saved)).not.toMatch(/landmarks|blendshapes|features/);

    const d = new GazeDriver();
    const { c, asked } = ctx();
    d.start(c);
    await d.ready();
    expect(hasGazeCalibration()).toBe(true);
    listener!(at(face(640, 400), 1));
    expect(asked).toEqual(['check']); // one dot, not nine
  });

  it('ignores a damaged save and calibrates afresh', async () => {
    await saveGazeCalibration('gaze', { version: 1, createdAt: 1, updatedAt: 1, screen: { w: 1280, h: 800 }, errorPx: 10, bias: { x: 0, y: 0 }, points: 9, model: { models: { both: { mean: [1], std: [], wx: [], wy: [] } } } });
    const d = new GazeDriver();
    const { c, asked } = ctx();
    d.start(c);
    await d.ready();
    expect(hasGazeCalibration()).toBe(false);
    listener!(at(face(640, 400), 1));
    expect(asked).toEqual(['full']);
  });

  it('is deleted when camera consent ends', async () => {
    await calibrateAndReload();
    clearGazeCalibration();
    await flush();
    expect(await listGazeCalibrations()).toEqual([]);
  });

  it('scales to a different window size', async () => {
    await calibrateAndReload();
    screen(640, 400);
    const d = new GazeDriver();
    const { c, points } = ctx();
    d.start(c);
    await d.ready();
    d.acceptCheck(positions.activePosition()!.id, { x: 0, y: 0 });
    look(1000, 600); // the same eye position that meant (1000, 600) on the big window
    const p = points.at(-1)!;
    expect(Math.hypot(p.x - 500, p.y - 300)).toBeLessThan(50);
  });
});

describe('drift correction from selections', () => {
  beforeEach(async () => {
    screen(1280, 800);
    resetGazeSessionForTests();
    await deleteGazeCalibration();
  });

  it('nudges the pointer towards the tiles the user selects, within a cap', async () => {
    const d = new GazeDriver();
    const { c, points } = ctx();
    d.start(c);
    await d.ready();
    calibrateDirect(d);
    // The user is really looking 60 px right of where the model thinks.
    const tile = { left: 600, top: 340, width: 200, height: 120 }; // centre (700, 400)
    look(640, 400);
    const before = points.at(-1)!.x;
    for (let k = 0; k < 15; k++) {
      look(640, 400, 15, 5000 + k * 1000);
      d.noteSelection(tile);
    }
    look(640, 400, 60, 30000);
    const after = points.at(-1)!.x;
    expect(after - before).toBeGreaterThan(30);
    expect(after - before).toBeLessThanOrEqual(MAX_BIAS_FRACTION * 800 + 1);
    // Wildly wrong selections can't push past the cap.
    for (let k = 0; k < 100; k++) {
      look(640, 400, 15, 40000 + k * 1000);
      d.noteSelection({ left: 1200, top: 0, width: 80, height: 80 });
    }
    look(640, 400, 60, 200000);
    expect(points.at(-1)!.x - before).toBeLessThanOrEqual(MAX_BIAS_FRACTION * 800 + 60 + 5);
  });
});

describe('start-up check', () => {
  beforeEach(async () => {
    screen(1280, 800);
    resetGazeSessionForTests();
    await deleteGazeCalibration();
    getApp().set({ calibration: null, notice: null });
  });
  afterEach(() => vi.useRealTimers());

  /** Run the check while a user looks at (dot + shift). */
  async function check(shift: { x: number; y: number } | 'eyes-closed') {
    await calibrateAndReload();
    const d = new GazeDriver();
    d.start(ctx().c);
    await d.ready();
    vi.useFakeTimers();
    const kinds: string[] = [];
    const unsub = useApp.subscribe((s) => {
      if (s.calibration && kinds.at(-1) !== s.calibration.kind) kinds.push(s.calibration.kind);
    });
    let t = 0;
    const feed = setInterval(() => {
      const cal = getApp().calibration;
      if (!cal) return;
      const f =
        shift === 'eyes-closed'
          ? face(cal.x, cal.y, { openA: 0, openB: 0 })
          : face(cal.x + (cal.kind === 'check' ? shift.x : 0), cal.y + (cal.kind === 'check' ? shift.y : 0), { noise: 0.02, rand: rng(t) });
      listener?.(at(f, (t += 33)));
    }, 33);
    const done = flow.runQuickCheck();
    await vi.advanceTimersByTimeAsync(flow.SETTLE_MS + flow.CHECK_COLLECT_MS + 50);
    await vi.advanceTimersByTimeAsync(9 * (flow.SETTLE_MS + flow.COLLECT_MS) + 100);
    await done;
    clearInterval(feed);
    unsub();
    vi.useRealTimers();
    return { d, kinds };
  }

  it('small shift: corrects itself and carries on, no dots', async () => {
    const { d, kinds } = await check({ x: 40, y: -20 });
    expect(kinds).toEqual(['check']);
    expect(getApp().calibration).toBeNull();
    d.stop();
    await flush();
    // The eyes read 40 px right and 20 px up of the dot, so the correction is the opposite.
    const saved = await onlySaved();
    expect(saved.bias.x).toBeLessThan(-25);
    expect(saved.bias.y).toBeGreaterThan(8);
  });

  it('big change (moved from chair to bed): runs the full calibration by itself', async () => {
    const { d, kinds } = await check({ x: 400, y: 250 });
    expect(kinds).toEqual(['check', 'full']);
    expect(hasGazeCalibration()).toBe(true);
    d.stop();
  });

  it('eyes not visible: keeps the saved calibration and says so', async () => {
    const { d, kinds } = await check('eyes-closed');
    expect(kinds).toEqual(['check']);
    expect(hasGazeCalibration()).toBe(true);
    expect(getApp().notice).toMatch(/saved calibration/);
    d.stop();
  });
});
