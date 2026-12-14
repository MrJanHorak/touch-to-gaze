import { describe, expect, it } from 'vitest';
import { needsQuadrantZoom, quadrantRanges, quadrantSize, sliceQuadrant } from './quadrants';

const grid = (rows: number, cols: number) =>
  Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => `${r}${c}`));

describe('board quadrant zoom', () => {
  it('splits a 4×4 board into four 2×2 quadrants in reading order', () => {
    const q = quadrantRanges(4, 4);
    expect(q.map(quadrantSize)).toEqual(Array(4).fill({ rows: 2, cols: 2 }));
    expect(sliceQuadrant(grid(4, 4), q[0]!)).toEqual([['00', '01'], ['10', '11']]);
    expect(sliceQuadrant(grid(4, 4), q[3]!)).toEqual([['22', '23'], ['32', '33']]);
  });

  it('keeps relative positions: top-left cell of the board is top-left of quadrant 0', () => {
    const cells = grid(4, 4);
    expect(sliceQuadrant(cells, quadrantRanges(4, 4)[0]!)[0]![0]).toBe(cells[0]![0]);
  });

  it('gives odd extra rows/columns to the top-left half', () => {
    expect(quadrantRanges(5, 3).map(quadrantSize)).toEqual([
      { rows: 3, cols: 2 },
      { rows: 3, cols: 1 },
      { rows: 2, cols: 2 },
      { rows: 2, cols: 1 },
    ]);
  });

  it('covers every cell exactly once', () => {
    for (const [r, c] of [[4, 4], [5, 3], [3, 6], [1, 4]] as const) {
      const seen = quadrantRanges(r, c).flatMap((q) => sliceQuadrant(grid(r, c), q).flat());
      expect(seen.sort()).toEqual(grid(r, c).flat().sort());
    }
  });

  it('skips the zoom step for boards that are already large enough', () => {
    expect(needsQuadrantZoom(2, 2)).toBe(false);
    expect(needsQuadrantZoom(1, 2)).toBe(false);
    expect(needsQuadrantZoom(4, 4)).toBe(true);
    expect(needsQuadrantZoom(2, 3)).toBe(true);
  });
});
