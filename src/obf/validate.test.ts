import { describe, expect, it } from 'vitest';
import { ObfError, parseObf, resolveGrid } from './validate';
import { DAILY_CARE_BOARD, FAMILY_BOARD, STARTER_BOARDS } from './starterBoards';

describe('parseObf', () => {
  it('accepts every starter board', () => {
    for (const b of STARTER_BOARDS) expect(parseObf(JSON.parse(JSON.stringify(b))).id).toBe(b.id);
  });

  it('round-trips through JSON and keeps ext_ fields', () => {
    const withExt = { ...DAILY_CARE_BOARD, ext_ttg_note: 'keep me' };
    const back = parseObf(JSON.stringify(withExt));
    expect(back).toEqual(parseObf(withExt));
    expect(back.ext_ttg_note).toBe('keep me');
  });

  it('coerces numeric ids and defaults images/sounds', () => {
    const b = parseObf({ format: 'open-board-0.1', id: 7, buttons: [{ id: 1, label: 'Hi' }], grid: { rows: 1, columns: 1, order: [[1]] } });
    expect(b.id).toBe('7');
    expect(b.grid.order[0]?.[0]).toBe('1');
    expect(b.images).toEqual([]);
  });

  it('rejects wrong format, bad grid shape and dangling references', () => {
    expect(() => parseObf({ ...DAILY_CARE_BOARD, format: 'nope' })).toThrow(ObfError);
    expect(() => parseObf({ ...DAILY_CARE_BOARD, grid: { rows: 4, columns: 4, order: [[]] } })).toThrow(ObfError);
    const dangling = JSON.parse(JSON.stringify(DAILY_CARE_BOARD));
    dangling.grid.order[0][0] = 'ghost';
    expect(() => parseObf(dangling)).toThrow(/unknown button/);
  });
});

describe('muscle memory', () => {
  it('keeps Yes / No / Snooze / Speak at the same coordinates on starter boards', () => {
    const pos = (board: typeof DAILY_CARE_BOARD, label: string) => {
      const g = resolveGrid(board);
      for (let r = 0; r < g.length; r++) for (let c = 0; c < (g[r]?.length ?? 0); c++) if (g[r]?.[c]?.label === label) return [r, c];
      return null;
    };
    for (const label of ['Yes', 'No', 'Snooze gaze', 'Speak']) {
      expect(pos(FAMILY_BOARD, label)).toEqual(pos(DAILY_CARE_BOARD, label));
    }
  });
});
