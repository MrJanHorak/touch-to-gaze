import { describe, expect, it } from 'vitest';
import { anglesFromMatrix, CentreCalibrator, mapHeadToScreen } from './headPose';

/** Column-major 4×4 for a rotation of `yaw` about y, then `pitch` about x (degrees). */
function matrix(yawDeg: number, pitchDeg: number): number[] {
  const y = (yawDeg * Math.PI) / 180;
  const p = (pitchDeg * Math.PI) / 180;
  // Forward vector of R = Ry(yaw)·Rx(-pitch) applied to +z.
  const f = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const m = new Array(16).fill(0);
  m[0] = 1; m[5] = 1; m[15] = 1;
  m[8] = f[0]; m[9] = f[1]; m[10] = f[2];
  m[14] = -50; // translation (cm), ignored
  return m;
}

const screen = { rangeDeg: 15, invertX: false, width: 1000, height: 600 };

describe('head pose', () => {
  it('reads yaw and pitch from the forward column', () => {
    const a = anglesFromMatrix(matrix(10, -5))!;
    expect(a.yaw).toBeCloseTo(10, 5);
    expect(a.pitch).toBeCloseTo(-5, 5);
  });

  it('rejects short or degenerate matrices', () => {
    expect(anglesFromMatrix([1, 2, 3])).toBeNull();
    expect(anglesFromMatrix(new Array(16).fill(0))).toBeNull();
  });

  it('puts the calibrated centre at the middle of the screen', () => {
    const c = { yaw: 4, pitch: -2 };
    expect(mapHeadToScreen(c, c, screen)).toEqual({ x: 500, y: 300 });
  });

  it('turning to the user\'s left (nose to image right) moves the pointer left', () => {
    const p = mapHeadToScreen({ yaw: 7.5, pitch: 0 }, { yaw: 0, pitch: 0 }, screen);
    expect(p.x).toBeCloseTo(250);
    const flipped = mapHeadToScreen({ yaw: 7.5, pitch: 0 }, { yaw: 0, pitch: 0 }, { ...screen, invertX: true });
    expect(flipped.x).toBeCloseTo(750);
  });

  it('looking up moves the pointer up, at the same px per degree as horizontal', () => {
    const p = mapHeadToScreen({ yaw: 0, pitch: 3 }, { yaw: 0, pitch: 0 }, screen);
    expect(300 - p.y).toBeCloseTo((3 / 15) * 500);
  });

  it('a smaller range needs less head movement to reach the edge', () => {
    const wide = mapHeadToScreen({ yaw: -6, pitch: 0 }, { yaw: 0, pitch: 0 }, screen);
    const small = mapHeadToScreen({ yaw: -6, pitch: 0 }, { yaw: 0, pitch: 0 }, { ...screen, rangeDeg: 6 });
    expect(small.x).toBeGreaterThan(wide.x);
    expect(small.x).toBe(999);
  });

  it('clamps to the viewport', () => {
    expect(mapHeadToScreen({ yaw: -90, pitch: 90 }, { yaw: 0, pitch: 0 }, screen)).toEqual({ x: 999, y: 0 });
  });

  it('auto-centres only after a steady run of frames', () => {
    const cal = new CentreCalibrator(5, 2);
    for (let i = 0; i < 4; i++) expect(cal.push({ yaw: 1, pitch: 0 })).toBeNull();
    expect(cal.push({ yaw: 9, pitch: 0 })).toBeNull(); // head moving: not steady
    cal.reset();
    let centre = null;
    for (const yaw of [2, 2.5, 3, 2.5, 2]) centre = cal.push({ yaw, pitch: 1 });
    expect(centre!.yaw).toBeCloseTo(2.4);
    expect(centre!.pitch).toBeCloseTo(1);
  });
});
