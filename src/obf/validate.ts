import { OBF_FORMAT, type ObfBoard, type ObfButton } from '../types/obf';

export class ObfError extends Error {}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Parse and validate an open-board-0.1 board. Lenient where the spec is lenient
 * (missing images/sounds arrays, numeric ids), strict where the app would break
 * (grid shape, references to unknown buttons). Unknown ext_* fields survive.
 */
export function parseObf(input: unknown): ObfBoard {
  const raw = typeof input === 'string' ? (JSON.parse(input) as unknown) : input;
  if (!isObj(raw)) throw new ObfError('Board must be a JSON object');
  if (raw.format !== OBF_FORMAT) throw new ObfError(`Unsupported format "${String(raw.format)}" (expected ${OBF_FORMAT})`);
  if (raw.id === undefined || raw.id === null) throw new ObfError('Board is missing an id');
  if (!Array.isArray(raw.buttons)) throw new ObfError('Board is missing buttons[]');
  if (!isObj(raw.grid)) throw new ObfError('Board is missing grid');

  const buttons: ObfButton[] = raw.buttons.map((b, i) => {
    if (!isObj(b) || b.id === undefined) throw new ObfError(`Button ${i} has no id`);
    return { ...b, id: String(b.id) } as ObfButton;
  });
  const ids = new Set(buttons.map((b) => b.id));
  if (ids.size !== buttons.length) throw new ObfError('Duplicate button ids');

  const g = raw.grid;
  const rows = Number(g.rows);
  const columns = Number(g.columns);
  if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(columns) || columns < 1) {
    throw new ObfError('grid.rows and grid.columns must be positive integers');
  }
  if (!Array.isArray(g.order) || g.order.length !== rows) throw new ObfError(`grid.order must have ${rows} rows`);
  const order = g.order.map((row, r) => {
    if (!Array.isArray(row) || row.length !== columns) throw new ObfError(`grid.order row ${r} must have ${columns} cells`);
    return row.map((cell) => {
      if (cell === null || cell === undefined) return null;
      const id = String(cell);
      if (!ids.has(id)) throw new ObfError(`grid.order references unknown button "${id}"`);
      return id;
    });
  });

  return {
    ...(raw as object),
    format: OBF_FORMAT,
    id: String(raw.id),
    buttons,
    grid: { rows, columns, order },
    images: Array.isArray(raw.images) ? (raw.images as ObfBoard['images']) : [],
    sounds: Array.isArray(raw.sounds) ? (raw.sounds as ObfBoard['sounds']) : [],
  } as ObfBoard;
}

/** Sort saved boards into usable ones and the ids of damaged ones, so one bad board can't stop the app. */
export function checkBoards(saved: unknown[]): { good: ObfBoard[]; damaged: string[] } {
  const good: ObfBoard[] = [];
  const damaged: string[] = [];
  for (const b of saved) {
    try {
      good.push(parseObf(b));
    } catch {
      damaged.push(isObj(b) ? String(b.id) : 'unknown');
    }
  }
  return { good, damaged };
}

/** Resolve the grid to a rows×columns matrix of buttons (null for empty/hidden cells). */
export function resolveGrid(board: ObfBoard): (ObfButton | null)[][] {
  const byId = new Map(board.buttons.map((b) => [b.id, b]));
  return board.grid.order.map((row) =>
    row.map((id) => {
      if (id === null) return null;
      const b = byId.get(id);
      return b && !b.hidden ? b : null;
    }),
  );
}

/** Text a button contributes to the utterance. */
export function buttonText(b: ObfButton): string {
  return (b.vocalization ?? b.label ?? '').trim();
}

export function buttonActions(b: ObfButton): string[] {
  if (b.actions?.length) return b.actions;
  return b.action ? [b.action] : [];
}
