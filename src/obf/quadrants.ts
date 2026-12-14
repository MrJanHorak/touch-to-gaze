/**
 * Board quadrant zoom (R-05a, decided 2026-12-14).
 *
 * Under coarse webcam gaze (~3.5° error) a 4×4 board's ~4 cm cells are too
 * small; ~7.3 cm is needed at 60 cm. Instead of reshuffling cells, the board
 * is split into four quadrants that keep their relative positions: dwell a
 * quadrant, it zooms to fill the board area, pick a cell. "Yes" stays top-left
 * in both steps, so muscle memory from touch/switch survives (R-01).
 */

export interface QuadrantRange {
  /** Inclusive start row/col, exclusive end row/col. */
  r0: number;
  r1: number;
  c0: number;
  c1: number;
}

/**
 * Split a rows×cols grid into four quadrants (TL, TR, BL, BR). Odd sizes give
 * the extra row/column to the top/left half so the urgent core stays largest.
 * A dimension of 1 is not split, so some quadrants may be empty.
 */
export function quadrantRanges(rows: number, cols: number): QuadrantRange[] {
  const rm = Math.ceil(rows / 2);
  const cm = Math.ceil(cols / 2);
  return [
    { r0: 0, r1: rm, c0: 0, c1: cm },
    { r0: 0, r1: rm, c0: cm, c1: cols },
    { r0: rm, r1: rows, c0: 0, c1: cm },
    { r0: rm, r1: rows, c0: cm, c1: cols },
  ];
}

export function quadrantSize(q: QuadrantRange): { rows: number; cols: number } {
  return { rows: Math.max(0, q.r1 - q.r0), cols: Math.max(0, q.c1 - q.c0) };
}

/** Rows×cols of the grid's cells inside a quadrant, preserving relative order. */
export function sliceQuadrant<T>(cells: T[][], q: QuadrantRange): T[][] {
  return cells.slice(q.r0, q.r1).map((row) => row.slice(q.c0, q.c1));
}

/**
 * Quadrant zoom is only worth the extra step when the board has more cells than
 * coarse gaze can hit directly. A 2×2 (or smaller) board is already large.
 */
export function needsQuadrantZoom(rows: number, cols: number): boolean {
  return rows > 2 || cols > 2;
}
