import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FaceFrame } from '../vision/MediaPipeTracker';
import { DEFAULT_SETTINGS } from '../types/settings';
import type { InputContext } from '../types/input';
import { face, rng } from '../test/syntheticFace';

let listener: ((f: FaceFrame | null) => void) | null = null;
vi.mock('../vision/MediaPipeTracker', () => ({
  faceTracker: {
    subscribe: vi.fn((fn: (f: FaceFrame | null) => void) => {
      listener = fn;
      return () => {
        listener = null;
      };
    }),
  },
}));

const { GazeDriver, resetGazeSessionForTests } = await import('../input/drivers/GazeDriver');
const P = await import('./gazePositions');
const { listGazeCalibrations, saveGazeCalibration, deleteGazeCalibration } = await import('../storage/db');
const { getApp, useApp } = await import('./store');
const flow = await import('./gazeCalibrationFlow');
const actions = await import('./actions');
const { MAX_PROFILES } = await import('../vision/gazeProfiles');

const ctx = (): InputContext => ({
  emitPoint: () => {},
  scanStep: () => {},
  scanSelect: () => {},
  getSettings: () => ({ ...DEFAULT_SETTINGS, cameraConsent: true }),
  setStatus: () => {},
  requestPause: () => {},
  requestCalibration: () => {},
});
const at = (f: FaceFrame, t: number): FaceFrame => ({ ...f, timestamp: t });
const flush = () => new Promise((r) => setTimeout(r, 20));

/**
 * A position = how the camera sees the eyes there. Lying in bed, the same
 * screen point shows up as a different eye position, modelled as a shift.
 */
const CHAIR = { x: 0, y: 0 };
const BED = { x: 350, y: 220 };

function calibrateAt(d: InstanceType<typeof GazeDriver>, pos: { x: number; y: number }, target: 'new' | 'active' = 'new') {
  const rand = rng(5);
  d.beginCalibration();
  const targets = [[100, 80], [640, 400], [1180, 80], [1180, 720], [100, 720], [640, 80], [1180, 400], [640, 720], [100, 400]] as const;
  targets.forEach(([x, y], i) => {
    d.beginTarget(i, x, y);
    for (let k = 0; k < 20; k++) listener!(at(face(x + pos.x, y + pos.y, { noise: 0.02, rand }), k));
    d.endTarget();
  });
  return d.finishCalibration(target);
}

/** Start-up check with the user sitting in `pos`; returns the calibration kinds shown. */
async function startUpIn(pos: { x: number; y: number }) {
  const d = new GazeDriver();
  d.start(ctx());
  await d.ready();
  vi.useFakeTimers();
  const kinds: string[] = [];
  const unsub = useApp.subscribe((s) => {
    if (s.calibration && kinds.at(-1) !== s.calibration.kind) kinds.push(s.calibration.kind);
  });
  let t = 0;
  const feed = setInterval(() => {
    const c = getApp().calibration;
    if (c) listener?.(at(face(c.x + pos.x, c.y + pos.y, { noise: 0.02, rand: rng(t) }), (t += 33)));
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

/** Save the current positions and forget them in memory, as on a page reload. */
async function reload() {
  await flush();
  resetGazeSessionForTests();
}

describe('gaze positions', () => {
  beforeEach(async () => {
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
    resetGazeSessionForTests();
    await deleteGazeCalibration();
    getApp().set({ calibration: null, notice: null });
  });
  afterEach(() => vi.useRealTimers());

  it('upgrades a calibration saved before positions existed', async () => {
    const d = new GazeDriver();
    d.start(ctx());
    await d.ready();
    calibrateAt(d, CHAIR);
    await flush();
    // Rewrite it exactly as the previous version stored it: one 'gaze' record, no name.
    const row = (await listGazeCalibrations())[0]!;
    await deleteGazeCalibration(row.id);
    const { name: _n, lastUsedAt: _l, ...old } = row.calibration;
    await saveGazeCalibration('gaze', old);
    d.stop();
    await reload();

    const d2 = new GazeDriver();
    d2.start(ctx());
    await d2.ready();
    expect(P.activePosition()).toMatchObject({ id: 'gaze', name: 'Usual position' });
    expect(getApp().gazeProfiles.map((p) => p.name)).toEqual(['Usual position']);
    d2.stop();
  });

  it('moving between wheelchair and bed needs only the one start-up dot', async () => {
    const d = new GazeDriver();
    d.start(ctx());
    await d.ready();
    expect(calibrateAt(d, CHAIR).name).toBe('Usual position');
    actions.nameGazePosition(P.activePosition()!.id, 'Wheelchair');
    expect(calibrateAt(d, BED).name).toBe('Position 2');
    actions.nameGazePosition(P.activePosition()!.id, 'In bed');
    d.stop();
    await reload();

    // Next morning, in the wheelchair (last used was bed).
    let r = await startUpIn(CHAIR);
    expect(r.kinds).toEqual(['check']);
    expect(P.activePosition()!.name).toBe('Wheelchair');
    expect(getApp().notice).toMatch(/Wheelchair/);
    r.d.stop();
    await reload();

    // Evening, in bed.
    r = await startUpIn(BED);
    expect(r.kinds).toEqual(['check']);
    expect(P.activePosition()!.name).toBe('In bed');
    r.d.stop();
    await reload();
    expect((await listGazeCalibrations()).map((x) => x.calibration.name).sort()).toEqual(['In bed', 'Wheelchair']);
  });

  it('a position that matches nothing saved is calibrated and kept as a new one', async () => {
    const d = new GazeDriver();
    d.start(ctx());
    await d.ready();
    calibrateAt(d, CHAIR);
    d.stop();
    await reload();
    const r = await startUpIn({ x: -400, y: 300 });
    expect(r.kinds).toEqual(['check', 'full']);
    expect(getApp().gazeProfiles.map((p) => p.name).sort()).toEqual(['Position 2', 'Usual position']);
    expect(P.activePosition()!.name).toBe('Position 2');
    r.d.stop();
  });

  it(`keeps at most ${MAX_PROFILES} positions, replacing the one used longest ago`, async () => {
    const d = new GazeDriver();
    d.start(ctx());
    await d.ready();
    const ids: string[] = [];
    for (let i = 0; i < MAX_PROFILES; i++) {
      calibrateAt(d, { x: i * 40, y: 0 });
      ids.push(P.activePosition()!.id);
      await new Promise((r) => setTimeout(r, 2)); // distinct timestamps
    }
    actions.selectGazePosition(ids[0]!); // the first is used again, so the second is now the oldest
    await new Promise((r) => setTimeout(r, 2));
    calibrateAt(d, { x: 500, y: 0 });
    const left = P.allPositions().map((p) => p.id);
    expect(left).toHaveLength(MAX_PROFILES);
    expect(left).toContain(ids[0]);
    expect(left).not.toContain(ids[1]);
    d.stop();
  });

  it('recalibrating keeps the name; forgetting falls back to another position', async () => {
    const d = new GazeDriver();
    d.start(ctx());
    await d.ready();
    calibrateAt(d, CHAIR);
    actions.nameGazePosition(P.activePosition()!.id, 'Recliner');
    calibrateAt(d, BED);
    const bed = P.activePosition()!.id;
    calibrateAt(d, { x: 30, y: 10 }, 'active');
    expect(P.activePosition()).toMatchObject({ id: bed, name: 'Position 2' });
    expect(P.allPositions()).toHaveLength(2);

    actions.forgetGazePosition(bed);
    expect(P.activePosition()!.name).toBe('Recliner');
    actions.forgetGazePosition(P.activePosition()!.id);
    expect(P.activePosition()).toBeNull();
    await flush();
    expect(await listGazeCalibrations()).toEqual([]);
    d.stop();
  });
});
