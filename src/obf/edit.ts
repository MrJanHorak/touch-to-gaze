import { currentLocale, msg, t } from '../i18n';
import { relinkBoards, clipSoundId, normalizePhrase } from '../messageBank/linking';
import { OBF_FORMAT, type ObfBoard, type ObfButton } from '../types/obf';
import { buttonActions, buttonText } from './validate';

/*
 * Changing boards (D-027). Pure: every function returns a new board and leaves the old
 * one untouched, which is what makes undo and earlier versions simple and safe.
 */

export type Cell = readonly [row: number, col: number];
export interface ClipRef {
  id: string;
  text: string;
  match?: string[];
  kind?: 'say' | 'yours';
  createdAt: number;
}

export const BUTTON_COLOURS = [
  { id: 'green', name: msg('Green'), value: '#2f3d2f' },
  { id: 'blue', name: msg('Blue'), value: '#26384a' },
  { id: 'red', name: msg('Red'), value: '#5a2a2a' },
  { id: 'brown', name: msg('Brown'), value: '#4a3c2c' },
  { id: 'purple', name: msg('Purple'), value: '#3b3550' },
  { id: 'grey', name: msg('Grey'), value: '#34353b' },
] as const;

/** Yes and No in every language the app speaks, so a board from any of them is protected. */
export const YES_NO = new Set(['yes', 'no', 'ja', 'nein', 'oui', 'non']);

/** The built-in daily-care board in any language: ttg-daily-care, ttg-daily-care-de… */
const isDailyCare = (id: string) => /^ttg-daily-care(-[a-z]{2})?$/.test(id);

/** Urgent needs on the built-in board: their place never changes (R-01, starterBoards.ts). */
const URGENT = new Set(['help', 'suction', 'pain', 'breathe']);

export interface Allowed {
  /** What it says and its short name. */
  words: boolean;
  recording: boolean;
  colour: boolean;
  /** Move, swap, remove, or turn into a link to another board. */
  place: boolean;
}
const ALL: Allowed = { words: true, recording: true, colour: true, place: true };
const NONE: Allowed = { words: false, recording: false, colour: false, place: false };

/**
 * What may be changed. Controls (Speak, Pause, Back), Yes / No and the urgent needs stay
 * where they are, so hands and eyes that learned them, and tired days, can rely on them.
 */
export function allowed(board: ObfBoard, b: ObfButton | null): Allowed {
  if (!b) return ALL;
  if (buttonActions(b).length) return NONE;
  if (YES_NO.has(normalizePhrase(buttonText(b)))) return { ...NONE, recording: true };
  if (isDailyCare(board.id) && URGENT.has(b.id)) return { ...NONE, words: true, recording: true };
  return ALL;
}
export const canChange = (board: ObfBoard, b: ObfButton | null): boolean => Object.values(allowed(board, b)).some(Boolean);

export function buttonAt(board: ObfBoard, [r, c]: Cell): ObfButton | null {
  const id = board.grid.order[r]?.[c];
  return (id != null && board.buttons.find((b) => b.id === id)) || null;
}

function newId(taken: Iterable<string>, prefix: string): string {
  const used = new Set(taken);
  for (let i = 1; ; i++) if (!used.has(`${prefix}${i}`)) return `${prefix}${i}`;
}

const withOrder = (board: ObfBoard, change: (order: (string | null)[][]) => void): ObfBoard => {
  const order = board.grid.order.map((row) => [...row]);
  change(order);
  return { ...board, grid: { ...board.grid, order } };
};

/** Drop buttons no cell shows and sounds no button uses, so removed words don't linger in the file. */
function tidy(board: ObfBoard): ObfBoard {
  const shown = new Set(board.grid.order.flat());
  const buttons = board.buttons.filter((b) => shown.has(b.id));
  const sounds = new Set(buttons.map((b) => b.sound_id));
  return { ...board, buttons, sounds: board.sounds.filter((s) => sounds.has(s.id)) };
}

/** Change the button in a cell, creating it if the cell is empty. */
function update(board: ObfBoard, cell: Cell, change: (b: ObfButton) => ObfButton): ObfBoard {
  const b = buttonAt(board, cell);
  if (b) return tidy({ ...board, buttons: board.buttons.map((x) => (x === b ? change(b) : x)) });
  const fresh = change({ id: newId(board.buttons.map((x) => x.id), 'b') , background_color: BUTTON_COLOURS[0].value });
  return withOrder({ ...board, buttons: [...board.buttons, fresh] }, (o) => (o[cell[0]]![cell[1]] = fresh.id));
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
/** The keyboard has no capitals, and the other tiles start with one. */
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const without = (b: ObfButton, ...keys: (keyof ObfButton)[]): ObfButton => {
  const out = { ...b };
  for (const k of keys) delete out[k];
  return out;
};
const named = (b: ObfButton, label: string, say: string): ObfButton => (label === say ? { ...without(b, 'vocalization'), label } : { ...b, label, vocalization: say });

/**
 * What the button says, and shows. A short name for the old words goes with them: a tile
 * must never say something other than what it shows. A new short name can be given after.
 */
export function setSay(board: ObfBoard, cell: Cell, text: string, clips: ClipRef[]): ObfBoard {
  const say = capital(clean(text));
  if (!say) return board;
  const next = update(board, cell, (b) => {
    if (b.label && !b.load_board && say === buttonText(b)) return b;
    // A recording of the old words must never play for the new ones.
    return named(without(b, 'load_board', 'sound_id', 'ext_ttg_clip_chosen'), say, say);
  });
  return relinkBoards([next], clips)[0]!;
}

/** The short name shown on the tile; what it says stays the same. */
export function setName(board: ObfBoard, cell: Cell, text: string): ObfBoard {
  const label = capital(clean(text));
  const b = buttonAt(board, cell);
  if (!label || !b) return board;
  return update(board, cell, (x) => (x.load_board ? { ...x, label } : named(x, label, buttonText(x))));
}

export function setColour(board: ObfBoard, cell: Cell, colour: string): ObfBoard {
  return buttonAt(board, cell) ? update(board, cell, (b) => ({ ...b, background_color: colour })) : board;
}

/** Play this recording for the button, or none. Marked as the person's choice, so automatic linking leaves it alone. */
export function setRecording(board: ObfBoard, cell: Cell, clip: ClipRef | null): ObfBoard {
  if (!clip) return buttonAt(board, cell) ? update(board, cell, (b) => ({ ...without(b, 'sound_id'), ext_ttg_clip_chosen: true })) : board;
  const sound = clipSoundId(clip.id);
  const base = { ...board, sounds: [...board.sounds.filter((s) => s.id !== sound), { id: sound, ext_ttg_clip_id: clip.id, content_type: 'audio/wav' }] };
  return tidy(update(base, cell, (b) => ({ ...without(b, 'load_board'), label: b.load_board || !b.label ? clip.text : b.label, sound_id: sound, ext_ttg_clip_chosen: true })));
}

/** Turn the button into a door to another board. */
export function setLink(board: ObfBoard, cell: Cell, target: { id: string; name: string }): ObfBoard {
  return update(board, cell, (b) => ({ ...without(b, 'vocalization', 'sound_id', 'ext_ttg_clip_chosen'), label: `${target.name}…`, load_board: { id: target.id, name: target.name } }));
}

export function removeButton(board: ObfBoard, cell: Cell): ObfBoard {
  return tidy(withOrder(board, (o) => (o[cell[0]]![cell[1]] = null)));
}

/** Move to an empty cell, or swap with the button there. */
export function moveButton(board: ObfBoard, from: Cell, to: Cell): ObfBoard {
  if (!allowed(board, buttonAt(board, from)).place || !allowed(board, buttonAt(board, to)).place) return board;
  return withOrder(board, (o) => {
    const a = o[from[0]]![from[1]]!;
    o[from[0]]![from[1]] = o[to[0]]![to[1]] ?? null;
    o[to[0]]![to[1]] = a;
  });
}

/** A new board keeps the shared cells where the starter boards have them, so muscle memory carries over (R-01). */
export function createBoard(id: string, name: string, clips: ClipRef[]): ObfBoard {
  const [green, , red, , , grey] = BUTTON_COLOURS;
  const board: ObfBoard = {
    format: OBF_FORMAT,
    id,
    locale: currentLocale(),
    name: capital(clean(name)) || t('New board'),
    buttons: [
      { id: 'yes', label: t('Yes'), background_color: green.value },
      { id: 'no', label: t('No'), background_color: red.value },
      { id: 'back', label: t('Back'), action: 'ext_ttg_back', background_color: grey.value },
      { id: 'snooze', label: t('Snooze gaze'), action: 'ext_ttg_snooze', background_color: grey.value },
      { id: 'speak', label: t('Speak'), action: ':speak', background_color: grey.value },
    ],
    grid: {
      rows: 4,
      columns: 4,
      order: [
        ['yes', 'no', null, null],
        [null, null, null, null],
        [null, null, null, 'back'],
        [null, null, 'snooze', 'speak'],
      ],
    },
    images: [],
    sounds: [],
  };
  return relinkBoards([board], clips)[0]!;
}

/** Rename a board, and the doors to it that still carry its old name. */
/** Tiles speak at once, or add their words to the message. */
export function setTilesToMessage(board: ObfBoard, on: boolean): ObfBoard {
  const { ext_ttg_tiles_to_message: _was, ...rest } = board;
  return on ? { ...rest, ext_ttg_tiles_to_message: true } : rest;
}

export function renameBoard(boards: ObfBoard[], id: string, text: string): ObfBoard[] {
  const name = capital(clean(text));
  const old = boards.find((b) => b.id === id)?.name;
  if (!name || name === old) return [];
  return boards.flatMap((b) => {
    let changed = b.id === id;
    const buttons = b.buttons.map((x) => {
      if (x.load_board?.id !== id) return x;
      changed = true;
      return { ...x, load_board: { ...x.load_board, name }, ...(x.label === `${old}…` ? { label: `${name}…` } : {}) };
    });
    return changed ? [{ ...b, ...(b.id === id ? { name } : {}), buttons }] : [];
  });
}

/** Boards that change when `id` is deleted: buttons that opened it are removed, so none leads nowhere. */
export function withoutLinksTo(boards: ObfBoard[], id: string): ObfBoard[] {
  return boards.flatMap((b) => {
    const dead = new Set(b.buttons.filter((x) => x.load_board?.id === id).map((x) => x.id));
    if (b.id === id || !dead.size) return [];
    return [tidy(withOrder(b, (o) => o.forEach((row) => row.forEach((x, i) => x !== null && dead.has(x) && (row[i] = null)))))];
  });
}

/** Forget recordings that no longer exist (for an earlier version of a board). */
export function dropMissingClips(board: ObfBoard, existing: ReadonlySet<string>): ObfBoard {
  const gone = new Set(board.sounds.filter((s) => s.ext_ttg_clip_id && !existing.has(s.ext_ttg_clip_id)).map((s) => s.id));
  if (!gone.size) return board;
  return { ...board, sounds: board.sounds.filter((s) => !gone.has(s.id)), buttons: board.buttons.map((b) => (b.sound_id && gone.has(b.sound_id) ? without(b, 'sound_id', 'ext_ttg_clip_chosen') : b)) };
}
