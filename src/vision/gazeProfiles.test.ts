import { describe, expect, it } from 'vitest';
import { newProfileName, pickProfile, profileToReplace } from './gazeProfiles';

const tol = (e: number | null) => Math.max(2.5 * (e ?? 0), 100);

describe('gaze positions', () => {
  it('picks the saved position whose prediction lands closest to the dot', () => {
    const c = [
      { id: 'chair', offset: { x: 80, y: 0 }, errorPx: 40 },
      { id: 'bed', offset: { x: 10, y: -15 }, errorPx: 40 },
    ];
    expect(pickProfile(c, tol)?.id).toBe('bed');
  });

  it('judges each position by its own accuracy', () => {
    // 'rough' is further off in px but was a rougher calibration to begin with.
    const c = [
      { id: 'tight', offset: { x: 95, y: 0 }, errorPx: 20 }, // 95 / 100
      { id: 'rough', offset: { x: 120, y: 0 }, errorPx: 80 }, // 120 / 200
    ];
    expect(pickProfile(c, tol)?.id).toBe('rough');
  });

  it('returns nothing when no saved position fits (new position)', () => {
    expect(pickProfile([{ id: 'chair', offset: { x: 400, y: 300 }, errorPx: 40 }], tol)).toBeNull();
    expect(pickProfile([], tol)).toBeNull();
  });

  it('names new positions plainly', () => {
    expect(newProfileName([])).toBe('Usual position');
    expect(newProfileName(['Usual position'])).toBe('Position 2');
    expect(newProfileName(['Usual position', 'Position 2', 'In bed'])).toBe('Position 3');
  });

  it('replaces the position used longest ago once the list is full', () => {
    const p = (id: string, lastUsedAt: number) => ({ id, name: id, errorPx: 40, lastUsedAt });
    expect(profileToReplace([p('a', 1), p('b', 2)])).toBeNull();
    expect(profileToReplace([p('a', 5), p('b', 2), p('c', 9), p('d', 7)])).toBe('b');
  });
});
