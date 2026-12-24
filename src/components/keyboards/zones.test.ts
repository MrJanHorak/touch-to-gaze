import { describe, expect, it } from 'vitest';
import { splitGroups } from './ZoneKeyboard';
import { ENGLISH } from '../../i18n/content';

const { zones: ZONE_LETTERS, quadrants: QUADRANTS } = ENGLISH.keyboard;

describe('gaze keyboards', () => {
  it('zone splits cover every letter exactly once', () => {
    for (const k of [3, 5, 7]) {
      const g = splitGroups(ZONE_LETTERS, k);
      expect(g.length).toBe(k);
      expect(g.join('')).toBe(ZONE_LETTERS);
    }
  });

  it('every letter is reachable in the 4-zone tree', () => {
    const reach = (s: string, depth: number): number => (s.length === 1 ? depth : Math.max(...splitGroups(s, 3).map((c) => reach(c, depth + 1))));
    expect(reach(ZONE_LETTERS, 0)).toBeLessThanOrEqual(4);
  });

  it('quadrants contain all 26 letters and fit a 3×3 zoom with space + back', () => {
    const all = QUADRANTS.join('');
    for (const ch of 'abcdefghijklmnopqrstuvwxyz') expect(all).toContain(ch);
    for (const q of QUADRANTS) expect(q.length + 2).toBeLessThanOrEqual(9);
  });
});
