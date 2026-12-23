import { describe, expect, it } from 'vitest';
import { OneEuroFilter, OneEuroPoint, STEADINESS, insideWithMargin, stickyMargin } from './smoothing';

/** Deterministic wobble: ±amp px at ~7 Hz, like a small tremor. */
const wobble = (i: number, amp: number) => amp * Math.sin(i * 0.75);

describe('One Euro filter (head pointer smoothing)', () => {
  it('holds steady on a key despite a small tremor', () => {
    const f = new OneEuroPoint(STEADINESS.medium.minCutoff, STEADINESS.medium.beta);
    let maxDev = 0;
    for (let i = 0; i < 120; i++) {
      const p = f.push(500 + wobble(i, 12), 300 + wobble(i + 3, 12), i * 33);
      if (i > 30) maxDev = Math.max(maxDev, Math.abs(p.x - 500), Math.abs(p.y - 300));
    }
    expect(maxDev).toBeLessThan(4); // a ±12 px wobble becomes < 4 px
  });

  it('follows a deliberate move quickly', () => {
    const f = new OneEuroFilter(STEADINESS.medium.minCutoff, STEADINESS.medium.beta);
    f.filter(0, 0);
    let x = 0;
    for (let i = 1; i <= 15; i++) x = f.filter(600, i * 33); // jump of 600 px, held for 0.5 s
    expect(x).toBeGreaterThan(540);
  });

  it('"strong" is steadier than "light"', () => {
    const run = (lvl: keyof typeof STEADINESS) => {
      const f = new OneEuroFilter(STEADINESS[lvl].minCutoff, STEADINESS[lvl].beta);
      let dev = 0;
      for (let i = 0; i < 120; i++) {
        const v = f.filter(wobble(i, 10), i * 33);
        if (i > 30) dev = Math.max(dev, Math.abs(v));
      }
      return dev;
    };
    expect(run('strong')).toBeLessThan(run('light'));
  });
});

describe('sticky targets', () => {
  it('keeps the tile under dwell when the pointer wobbles just past its edge', () => {
    const r = { left: 100, top: 100, right: 160, bottom: 160 };
    const m = stickyMargin(60, 60);
    expect(m).toBe(15);
    expect(insideWithMargin(r, 170, 130, m)).toBe(true);
    expect(insideWithMargin(r, 180, 130, m)).toBe(false);
  });

  it('margin is bounded for tiny and huge tiles', () => {
    expect(stickyMargin(10, 10)).toBe(6);
    expect(stickyMargin(800, 600)).toBe(40);
  });
});
