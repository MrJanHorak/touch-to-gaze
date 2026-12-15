import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FaceFrame } from '../../vision/MediaPipeTracker';
import { DEFAULT_SETTINGS, type Settings } from '../../types/settings';
import type { InputContext, ScreenPoint } from '../../types/input';

let listener: ((f: FaceFrame | null) => void) | null = null;
const unsubscribe = vi.fn(() => {
  listener = null;
});
vi.mock('../../vision/MediaPipeTracker', () => ({
  faceTracker: {
    subscribe: vi.fn((fn: (f: FaceFrame | null) => void) => {
      listener = fn;
      return unsubscribe;
    }),
  },
}));

const { HeadPoseDriver } = await import('./HeadPoseDriver');
const { faceTracker } = await import('../../vision/MediaPipeTracker');

function ctx(settings: Partial<Settings>) {
  const points: (ScreenPoint | null)[] = [];
  const c: InputContext = {
    emitPoint: (p) => points.push(p),
    scanStep: () => {},
    scanSelect: () => {},
    getSettings: () => ({ ...DEFAULT_SETTINGS, ...settings }),
    setStatus: () => {},
    requestPause: () => {},
    requestCalibration: () => {},
  };
  return { c, points };
}

/** Frame whose face points `yaw` degrees towards image-right. */
function frame(yawDeg: number, t: number): FaceFrame {
  const y = (yawDeg * Math.PI) / 180;
  const m = new Array(16).fill(0);
  m[8] = Math.sin(y);
  m[10] = Math.cos(y);
  return { timestamp: t, matrix: m, landmarks: [], blendshapes: {} };
}

describe('HeadPoseDriver', () => {
  beforeEach(() => {
    vi.mocked(faceTracker.subscribe).mockClear();
    unsubscribe.mockClear();
    listener = null;
  });

  it('never starts the camera without consent', () => {
    const d = new HeadPoseDriver();
    const { c, points } = ctx({ cameraConsent: false });
    d.start(c);
    expect(faceTracker.subscribe).not.toHaveBeenCalled();
    expect(points).toEqual([null]);
    expect(d.status).toMatch(/Allow camera/);
  });

  it('centres on a steady second, then follows the head; stopping releases the camera', () => {
    const d = new HeadPoseDriver();
    const { c, points } = ctx({ cameraConsent: true, headRangeDeg: 10 });
    d.start(c);
    expect(faceTracker.subscribe).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 15; i++) listener!(frame(0, i));
    expect(points.every((p) => p === null)).toBe(true); // no pointer while centring
    listener!(frame(0, 100));
    const centre = points.at(-1)!;
    expect(centre.x).toBeCloseTo(window.innerWidth / 2);
    for (let i = 0; i < 40; i++) listener!(frame(5, 200 + i)); // user turns to their left
    expect(points.at(-1)!.x).toBeLessThan(centre.x);
    listener!(null);
    expect(points.at(-1)).toBeNull(); // face lost → no point, dwell grace takes over
    d.stop();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
