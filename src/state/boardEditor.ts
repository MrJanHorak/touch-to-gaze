import { t } from '../i18n';
import { isMyVoiceBoard } from '../messageBank/myVoiceBoard';
import * as edit from '../obf/edit';
import { readShared, ShareError, withLinkedBoards, writeObz } from '../obf/share';
import { getContent } from '../i18n/content';
import { buttonText } from '../obf/validate';
import { listBoardVersions, listClips, putClip, saveBoards, type BoardVersion } from '../storage/db';
import type { ObfBoard } from '../types/obf';
import { downloadBlob, safeName } from '../util/download';
import { closeSettings, setUtterance } from './actions';
import { loadMessageBank } from './messageBank';
import { getApp } from './store';
import { protectRecordings } from './storageProtection';

/*
 * Editing boards on the main screen itself (D-027): the board keeps its place, the app's
 * own keyboard types the words, and Pause stays where it is, so every input mode works.
 */

export type TypingStep = 'words' | 'name' | 'new' | 'rename';
export type EditorStep = 'cells' | 'cell' | 'recording' | 'colour' | 'link' | 'move' | 'board' | 'boards' | 'versions' | 'share' | 'delete' | TypingStep;

export interface EditorState {
  boardId: string;
  cell: edit.Cell | null;
  step: EditorStep;
  /** Changes that can be undone. */
  undo: number;
  /** What to put back afterwards: the message and the board the person was on. */
  saved: { utterance: string; boardStack: string[] };
}

const TYPING: readonly EditorStep[] = ['words', 'name', 'new', 'rename'];
export const isTyping = (e: EditorState | null): boolean => !!e && TYPING.includes(e.step);

/** Boards that can be edited ("My voice" is made from the recordings). */
export const editableBoards = (boards = getApp().boards): ObfBoard[] => Object.values(boards).filter((b) => !isMyVoiceBoard(b.id));
export const isStarter = (id: string): boolean => /^ttg-(daily-care|family)(-[a-z]{2})?$/.test(id);
export const boardName = (b: ObfBoard | undefined): string => b?.name ?? t('Board');

let history: { before: Record<string, ObfBoard | null>; boardId: string }[] = [];
/** Boards whose version from before this editing session is already kept. */
let kept = new Set<string>();

const editor = () => getApp().editor;
const board = (): ObfBoard | undefined => getApp().boards[editor()?.boardId ?? ''];
const clips = () => getApp().bankClips;
function patch(p: Partial<EditorState>): void {
  const e = editor();
  if (e) getApp().set({ editor: { ...e, ...p }, boardQuadrant: null, keyboardGroup: null });
}
function show(boardId: string, p: Partial<EditorState> = {}): void {
  getApp().set({ boardStack: [boardId] });
  patch({ boardId, cell: null, step: 'cells', ...p });
}

export function startEditing(): void {
  const { boards, boardStack, settings, utterance, set, editor: open } = getApp();
  if (open) return closeSettings();
  const here = [...boardStack].reverse().find((id) => boards[id] && !isMyVoiceBoard(id)) ?? settings.rootBoardId;
  history = [];
  kept = new Set();
  closeSettings();
  setUtterance('');
  set({ editor: { boardId: here, cell: null, step: 'cells', undo: 0, saved: { utterance, boardStack } }, boardStack: [here], boardQuadrant: null, keyboardGroup: null });
}

export function stopEditing(): void {
  const { editor: e, boards, settings, set } = getApp();
  if (!e) return;
  const stack = e.saved.boardStack.filter((id) => boards[id]);
  setUtterance(e.saved.utterance);
  set({ editor: null, boardStack: stack.length ? stack : [settings.rootBoardId], boardQuadrant: null, keyboardGroup: null });
}

/**
 * Put changed boards on screen at once and save them behind that, keeping the way back.
 * Callers move to the next step before waiting for it, so a second press can't repeat the change.
 * Resolves false if saving failed.
 */
async function apply(put: ObfBoard[], remove: string[] = []): Promise<boolean> {
  const { boards, set, editor: e } = getApp();
  if (!e || (!put.length && !remove.length)) return true;
  const ids = [...put.map((b) => b.id), ...remove];
  const before = Object.fromEntries(ids.map((id) => [id, boards[id] ?? null]));
  history.push({ before, boardId: e.boardId });
  const next = { ...boards, ...Object.fromEntries(put.map((b) => [b.id, b])) };
  for (const id of remove) delete next[id];
  set({ boards: next, editor: { ...e, undo: history.length } });
  // The first change to a board in this session keeps the board as it was; a deletion always does.
  const earlier = ids.filter((id) => before[id] && (remove.includes(id) || !kept.has(id))).map((id) => before[id]!);
  return save({ put, remove, earlier });
}

async function save(c: Parameters<typeof saveBoards>[0]): Promise<boolean> {
  try {
    await saveBoards(c);
    c.earlier?.forEach((b) => kept.add(b.id));
    return true;
  } catch (err) {
    console.warn('[boards] could not save', err);
    getApp().set({ notice: t('This change could not be saved, so it will be gone when the app is closed. This device may be out of space.') });
    return false;
  }
}

export async function undoEdit(): Promise<void> {
  const last = history.pop();
  if (!last) return;
  const boards = { ...getApp().boards };
  const put: ObfBoard[] = [];
  const remove: string[] = [];
  for (const [id, b] of Object.entries(last.before)) {
    if (b) put.push((boards[id] = b));
    else {
      delete boards[id];
      remove.push(id);
    }
  }
  getApp().set({ boards });
  show(boards[last.boardId] ? last.boardId : getApp().settings.rootBoardId, { undo: history.length });
  await save({ put, remove });
}

/* ───────── Moving through the steps ───────── */

/** The words already there when a typing step opens. */
function draftFor(step: EditorStep): string {
  const b = board();
  const at = b && editor()?.cell ? edit.buttonAt(b, editor()!.cell!) : null;
  if (step === 'words') return at && !at.load_board ? buttonText(at) : '';
  if (step === 'name') return at?.label ?? '';
  return step === 'rename' ? (b?.name ?? '') : '';
}

export function goTo(step: EditorStep): void {
  setUtterance(TYPING.includes(step) ? draftFor(step) : '');
  patch({ step });
}

/** One step back; from the board itself there is nothing further back (use Done). */
export function editorBack(): void {
  const e = editor();
  if (!e || e.step === 'cells') return;
  if (e.step === 'cell' || e.step === 'board') {
    setUtterance('');
    return patch({ step: 'cells', cell: null });
  }
  if (e.step === 'new' && e.cell) return goTo('link');
  // Name, share and delete are opened from "This board"; the rest from the first menu.
  goTo(e.cell ? 'cell' : ['rename', 'share', 'delete'].includes(e.step) ? 'board' : 'cells');
}

/** A cell was selected on the board. */
export async function pickCell(r: number, c: number): Promise<void> {
  const [e, b] = [editor(), board()];
  if (!e || !b) return;
  if (e.step === 'move' && e.cell) {
    const next = edit.moveButton(b, e.cell, [r, c]);
    patch({ cell: [r, c], step: 'cell' });
    if (next !== b) await apply([next]);
    return;
  }
  patch({ cell: [r, c], step: 'cell' });
}

/** Change the chosen button, then show its menu again. */
async function change(f: (b: ObfBoard, cell: edit.Cell) => ObfBoard): Promise<void> {
  const [b, cell] = [board(), editor()?.cell];
  if (!b || !cell) return;
  const next = f(b, cell);
  goTo('cell');
  if (next !== b) await apply([next]);
}

/** Finish typing: the words in the message bar go where they belong. */
export async function confirmTyping(): Promise<void> {
  const e = editor();
  const b = board();
  const text = getApp().utterance.trim();
  if (!e || !b || !text) return;
  switch (e.step) {
    case 'words':
      return change((x, cell) => edit.setSay(x, cell, text, clips()));
    case 'name':
      return change((x, cell) => edit.setName(x, cell, text));
    case 'rename': {
      goTo('board');
      await apply(edit.renameBoard(editableBoards(), b.id, text));
      return;
    }
    case 'new': {
      const id = `board-${Date.now().toString(36)}`;
      const fresh = edit.createBoard(id, text, clips());
      const { cell } = e;
      setUtterance('');
      // Made from a button: that button opens it. Both changes are one undo step.
      const saving = apply(cell ? [fresh, edit.setLink(b, cell, { id, name: boardName(fresh) })] : [fresh]);
      show(id);
      getApp().set({ notice: cell ? t('New board made. Choose an empty place to fill.') : t('New board made. To reach it, use “Open a board” on a button, or make it your home board.') });
      await saving;
    }
  }
}

export const chooseColour = (value: string): Promise<void> => change((b, cell) => edit.setColour(b, cell, value));
export const chooseRecording = (clip: edit.ClipRef | null): Promise<void> => change((b, cell) => edit.setRecording(b, cell, clip));
export const chooseLink = (target: ObfBoard): Promise<void> => change((b, cell) => edit.setLink(b, cell, { id: target.id, name: boardName(target) }));
export async function removeChosen(): Promise<void> {
  const [b, cell] = [board(), editor()?.cell];
  if (!b || !cell) return;
  patch({ step: 'cells', cell: null });
  await apply([edit.removeButton(b, cell)]);
}

/* ───────── Whole boards ───────── */

export const editBoard = (id: string): void => show(id);

/** The starter boards hold the urgent needs, so theirs always speak at once. */
export function toggleTilesToMessage(): void {
  const b = board();
  if (b && !isStarter(b.id)) void apply([edit.setTilesToMessage(b, !b.ext_ttg_tiles_to_message)]);
}

export function makeHome(): void {
  const e = editor();
  if (!e) return;
  getApp().updateSettings({ rootBoardId: e.boardId });
  // Leaving the editor then opens the new home board.
  patch({ step: 'board', saved: { ...e.saved, boardStack: [e.boardId] } });
  getApp().set({ notice: t('“{0}” is now the home board.', boardName(board())) });
}

export async function deleteBoard(): Promise<void> {
  const b = board();
  if (!b || isStarter(b.id)) return;
  const { settings, updateSettings } = getApp();
  if (settings.rootBoardId === b.id) updateSettings({ rootBoardId: getContent().boards[0]!.id });
  const saving = apply(edit.withoutLinksTo(editableBoards(), b.id), [b.id]);
  show(getApp().settings.rootBoardId);
  getApp().set({ notice: t('“{0}” was deleted. Undo, or Earlier versions, brings it back.', boardName(b)) });
  await saving;
}

export const earlierVersions = (): Promise<BoardVersion[]> => listBoardVersions().catch(() => []);

export async function useVersion(v: BoardVersion): Promise<void> {
  const saving = apply([edit.dropMissingClips(v.board, new Set(clips().map((c) => c.id)))]);
  show(v.boardId);
  await saving;
}

/* ───────── Sharing ───────── */

export async function shareBoard(withRecordings: boolean): Promise<void> {
  const b = board();
  if (!b) return;
  try {
    const own = Object.fromEntries(editableBoards().map((x) => [x.id, x]));
    const boards = withLinkedBoards(own, b.id);
    const all = withRecordings ? new Map((await listClips()).map((c) => [c.id, c])) : null;
    downloadBlob(await writeObz(boards, all), `${safeName(boardName(b))}.obz`);
    goTo('board');
    getApp().set({ notice: t('Saved to Downloads: {0}, {1}.', boards.length === 1 ? t('this board') : t('this board and {0} it opens', boards.length - 1), withRecordings ? t('with recordings') : t('without recordings')) });
  } catch (err) {
    console.warn('[boards] could not share', err);
    getApp().set({ notice: t('Could not make the file. This device may be out of space or memory.') });
  }
}

export async function openShared(file: Blob): Promise<void> {
  try {
    const { boards } = getApp();
    const got = await readShared(file, { ids: new Set(Object.keys(boards)), names: new Set(Object.values(boards).map(boardName)) });
    for (const c of got.clips) await putClip(c);
    if (got.clips.length) {
      await loadMessageBank();
      void protectRecordings();
    }
    const saving = apply(got.boards);
    show(got.boards[0]!.id);
    if (!(await saving)) return;
    getApp().set({ notice: t('Added {0}{1}. Nothing here was replaced.', got.boards.map((b) => `“${boardName(b)}”`).slice(0, 3).join(', '), got.boards.length > 3 ? t(' and {0} more', got.boards.length - 3) : '') });
  } catch (err) {
    console.warn('[boards] could not open', err);
    getApp().set({ notice: err instanceof ShareError ? err.message : t('That file could not be opened.') });
  }
}
