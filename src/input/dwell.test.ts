import { describe, expect, it } from 'vitest';
import { DwellController } from './dwell';

const make = () => new DwellController({ dwellMs: 500, graceMs: 250 });

describe('DwellController', () => {
  it('fires once after the dwell time', () => {
    const d = make();
    expect(d.update('a', 0).fired).toBeNull();
    expect(d.update('a', 250).progress).toBeCloseTo(0.5);
    expect(d.update('a', 500).fired).toBe('a');
  });

  it('does not re-fire while the user keeps looking (Midas touch)', () => {
    const d = make();
    d.update('a', 0);
    d.update('a', 500);
    expect(d.update('a', 1200).fired).toBeNull();
    expect(d.update('a', 2000).progress).toBe(0);
    // Leave and come back: fires again.
    d.update(null, 2100);
    d.update(null, 2500);
    d.update('a', 2600);
    expect(d.update('a', 3100).fired).toBe('a');
  });

  it('holds progress through a brief dropout (blink / ptosis) without counting it', () => {
    const d = make();
    d.update('a', 0);
    d.update('a', 200);
    const held = d.update(null, 350);
    expect(held.targetId).toBe('a');
    expect(held.progress).toBeCloseTo(0.4);
    // 200 ms gap is paused, not counted
    expect(d.update('a', 400).progress).toBeCloseTo(0.4);
    expect(d.update('a', 700).fired).toBe('a');
  });

  it('restarts after a long absence', () => {
    const d = make();
    d.update('a', 0);
    d.update('a', 300);
    d.update(null, 400);
    expect(d.update(null, 600).targetId).toBeNull();
    expect(d.update('a', 700).progress).toBe(0);
  });

  it('restarts when moving to a different target', () => {
    const d = make();
    d.update('a', 0);
    d.update('a', 400);
    expect(d.update('b', 450).progress).toBe(0);
    expect(d.update('b', 950).fired).toBe('b');
  });

  it('supports per-target durations (long wake hold)', () => {
    const d = make();
    d.durationFor = (id) => (id === 'wake' ? 1500 : 500);
    d.update('wake', 0);
    expect(d.update('wake', 600).fired).toBeNull();
    expect(d.update('wake', 1500).fired).toBe('wake');
  });

  it('lock() blocks dwell on a clicked target until exit', () => {
    const d = make();
    d.lock('a');
    d.update('a', 0);
    expect(d.update('a', 900).fired).toBeNull();
  });
});
