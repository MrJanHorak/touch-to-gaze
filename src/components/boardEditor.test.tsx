import JSZip from 'jszip';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { input } from '../input/InputManager';
import { buttonAt } from '../obf/edit';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { hasAuthenticClip } from '../state/actions';
import { goTo, openShared, startEditing, stopEditing, type EditorStep } from '../state/boardEditor';
import { getApp } from '../state/store';
import type { ObfBoard } from '../types/obf';
import * as store from '../storage/db';
import { expectNoTraps, reachableBySwitch } from '../test/noTraps';
import { render } from '../test/render';
import { DEFAULT_SETTINGS } from '../types/settings';
import { INPUT_MODES } from '../types/input';
import { bankSpeechMs } from '../state/voiceActions';
import { voice } from '../voice/VoiceManager';
import { Workspace } from './Workspace';

let r: ReturnType<typeof render>;
/** Select a tile the way a switch does, and let saving finish. */
const pick = async (...ids: string[]) => {
  for (const id of ids) {
    expect(input.registry.isLive(id), `${id} should be selectable`).toBe(true);
    await act(async () => {
      input.activate(id, 'switch');
      await new Promise((ok) => setTimeout(ok, 5));
      // Wait for saving too (a read after the write in the same store), however busy the machine is.
      await (await store.db()).transaction(['boards', 'boardVersions'], 'readwrite').done;
    });
  }
};
const type = (s: string) => pick(...[...s].map((ch) => `key-${ch === ' ' ? 'space' : ch}`));
const cell = (id: string, row: number, col: number) => buttonAt(getApp().boards[id]!, [row, col]);
const saved = async (id: string) => (await store.listBoards()).find((b) => b.id === id);

beforeEach(async () => {
  vi.spyOn(voice, 'say').mockResolvedValue();
  const d = await store.db();
  await d.clear('boards');
  await d.clear('boardVersions');
  getApp().set({
    boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])),
    boardStack: ['ttg-daily-care'],
    settings: DEFAULT_SETTINGS,
    utterance: 'half a mess',
    bankClips: Array.from({ length: 12 }, (_, i) => ({ id: `c${i}`, text: `Story ${i}`, kind: 'yours' as const, createdAt: i })),
    editor: null,
  });
  r = render(<Workspace />);
  act(() => startEditing());
});
afterEach(() => {
  r.unmount();
  getApp().set({ editor: null, bankClips: [], notice: null, settings: DEFAULT_SETTINGS });
});

describe('editing on the board itself', () => {
  it('changes words with the app’s own keyboard, saves, undoes, and gives the message back', async () => {
    await pick('cell-1-1', 'ed-words');
    expect(getApp().utterance).toBe('Please reposition me.');
    await pick('u-clear');
    await type('move my left arm');
    await pick('u-save');
    expect(cell('ttg-daily-care', 1, 1)).toMatchObject({ label: 'Move my left arm' }); // never the old name for new words
    expect(buttonAt((await saved('ttg-daily-care'))!, [1, 1])!.label).toBe('Move my left arm');
    expect(voice.say).not.toHaveBeenCalled(); // choosing a button while editing never speaks

    await pick('u-undo');
    expect(cell('ttg-daily-care', 1, 1)!.vocalization).toBe('Please reposition me.');
    expect(buttonAt((await saved('ttg-daily-care'))!, [1, 1])!.vocalization).toBe('Please reposition me.');
    await pick('u-done');
    expect(getApp().editor).toBeNull();
    expect(getApp().utterance).toBe('half a mess');
  });

  it('makes a new board from a button, opens it, fills it, and it can be reached afterwards', async () => {
    await pick('cell-2-0', 'ed-link', 'ed-link-new');
    await type('music');
    await pick('u-save');
    const id = getApp().editor!.boardId;
    expect(getApp().boards[id]!.name).toBe('Music');
    expect(cell('ttg-daily-care', 2, 0)!.load_board!.id).toBe(id);
    await pick('cell-1-0', 'ed-words');
    await type('play jazz');
    await pick('u-save', 'u-done', 'cell-2-0');
    expect(getApp().boardStack.at(-1)).toBe(id);
    await pick('cell-1-0');
    expect(voice.say).toHaveBeenLastCalledWith('Play jazz', undefined, 'en-US');
  });

  it('a board of sentence parts puts words into the message; Yes, No and own recordings still speak (D-033)', async () => {
    const parts: ObfBoard = {
      ...STARTER_BOARDS[1]!,
      id: 'parts',
      buttons: [{ id: 'yes', label: 'Yes' }, { id: 'a', label: 'I want' }, { id: 'b', label: 'some tea' }, { id: 'c', label: 'Laugh', sound_id: 's' }],
      sounds: [{ id: 's', ext_ttg_clip_id: 'c0' }],
      grid: { rows: 1, columns: 4, order: [['yes', 'a', 'b', 'c']] },
    };
    act(stopEditing);
    act(() => getApp().set({ boards: { ...getApp().boards, parts }, boardStack: ['parts'], utterance: '' }));
    act(startEditing);
    await pick('ed-board');
    await pick('ed-to-message');
    expect(getApp().boards.parts!.ext_ttg_tiles_to_message).toBe(true);
    act(stopEditing);
    vi.mocked(voice.say).mockClear();
    await pick('cell-0-1', 'cell-0-2');
    expect(getApp().utterance).toBe('I want some tea ');
    expect(voice.say).not.toHaveBeenCalled();
    await pick('cell-0-0', 'cell-0-3');
    expect(voice.say).toHaveBeenCalledTimes(2);
    expect(getApp().utterance).toBe('I want some tea ');
    // The boards with the urgent needs always speak at once.
    act(() => getApp().set({ boardStack: ['ttg-daily-care'] }));
    act(startEditing);
    await pick('ed-board');
    expect(input.registry.isLive('ed-to-message')).toBe(false);
  });

  it('chooses a recording from a long list, hears it, and moves the button', async () => {
    await pick('cell-1-2', 'ed-recording', 'ed-more');
    await pick('ed-clip-c0');
    expect(voice.say).toHaveBeenLastCalledWith('Story 0', 'c0');
    expect(cell('ttg-daily-care', 1, 2)!.sound_id).toBe('ttg-clip-c0');
    await pick('ed-move');
    expect(input.registry.isLive('cell-0-3')).toBe(false); // Suction never moves
    await pick('cell-2-1');
    expect(cell('ttg-daily-care', 2, 1)!.label).toBe('Water');
    expect(cell('ttg-daily-care', 1, 2)!.label).toBe('Toilet');
  });

  it('deleting is confirmed away from the first tile, undoable, and kept as an earlier version', async () => {
    await pick('ed-board');
    expect(input.registry.isLive('ed-delete')).toBe(false); // built-in boards stay
    await pick('u-back', 'ed-new');
    await type('trip');
    await pick('u-save');
    const id = getApp().editor!.boardId;
    await pick('ed-board', 'ed-home', 'ed-delete', 'ed-delete-yes');
    expect(getApp().boards[id]).toBeUndefined();
    expect(getApp().settings.rootBoardId).toBe('ttg-daily-care');
    expect(await saved(id)).toBeUndefined();
    await pick('ed-versions');
    await act(async () => void (await new Promise((ok) => setTimeout(ok, 20))));
    const v = (await store.listBoardVersions()).find((x) => x.boardId === id)!;
    await pick(`ed-v-${v.key}`);
    expect(getApp().boards[id]!.name).toBe('Trip');
    expect((await saved(id))!.name).toBe('Trip');
  });

  it('keeps the board as it was before editing, and at most ten versions', async () => {
    await pick('cell-1-1', 'ed-remove');
    const [v] = await store.listBoardVersions();
    expect(v!.board).toEqual(STARTER_BOARDS[0]);
    for (let i = 0; i < 14; i++) {
      await store.saveBoards({ put: [], earlier: [STARTER_BOARDS[0]!] });
      await new Promise((ok) => setTimeout(ok, 2));
    }
    expect(await store.listBoardVersions()).toHaveLength(store.MAX_BOARD_VERSIONS);
  });

  it('storage full: the change is not lost silently', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    await pick('cell-1-1', 'ed-remove');
    put.mockRestore();
    expect(getApp().notice).toMatch(/could not be saved/);
  });
});

describe('sharing', () => {
  it('a voice that came with a shared board is never taken for the person’s own', async () => {
    const zip = new JSZip();
    zip.file('manifest.json', JSON.stringify({ format: 'open-board-0.1', root: 'a.obf', paths: { boards: { a: 'a.obf' } } }));
    zip.file('a.obf', JSON.stringify({ format: 'open-board-0.1', id: 'a', name: 'From Sam', buttons: [{ id: '1', label: 'Hey', sound_id: 's' }], grid: { rows: 1, columns: 1, order: [['1']] }, sounds: [{ id: 's', path: 's.wav', content_type: 'audio/wav', duration: 9 }] }));
    zip.file('s.wav', 'SAM');
    await (await store.db()).clear('clips');
    await act(async () => openShared(await zip.generateAsync({ type: 'blob' })));
    const { boards, bankClips, editor } = getApp();
    expect(bankClips).toHaveLength(1);
    const b = boards[editor!.boardId]!;
    expect(b.name).toBe('From Sam');
    expect(hasAuthenticClip(b, b.buttons[0]!)).toBe(false);
    expect(JSON.stringify(boards['ttg-my-voice'])).not.toContain('Hey');
    expect(bankSpeechMs([{ ...bankClips[0]!, durationMs: 9000 }])).toBe(0); // never used to make a voice
    await pick('cell-0-0', 'ed-hear');
    expect(voice.say).toHaveBeenLastCalledWith('Hey', bankClips[0]!.id, 'en-US'); // but its button plays it
    await pick('u-undo');
    expect(getApp().boards[b.id]).toBeUndefined();
  });
});

describe('no touch-only traps while editing (R-12)', () => {
  const steps: [EditorStep, boolean][] = [
    ['cells', false], ['board', false], ['boards', false], ['versions', false], ['share', false], ['delete', false], ['rename', false], ['new', false],
    ['cell', true], ['recording', true], ['colour', true], ['link', true], ['move', true], ['words', true], ['name', true],
  ];
  for (const inputMode of INPUT_MODES) {
    it(inputMode, async () => {
      act(() => getApp().updateSettings({ inputMode }));
      for (const [step, withCell] of steps) {
        act(() => {
          getApp().set({ editor: { ...getApp().editor!, cell: withCell ? [1, 1] : null } });
          goTo(step);
        });
        expectNoTraps(r.el);
        const live = reachableBySwitch();
        expect(live.has('side-snooze')).toBe(true); // Pause is always there
        expect(live.has('u-back') || step === 'cells', `a way back from ${step}`).toBe(true);
        // Coarse gaze gets four large tiles, never the small ones.
        if (inputMode === 'webcam-gaze') expect(r.el.querySelectorAll('[data-target-id^="ed-"]').length).toBeLessThanOrEqual(4);
      }
    });
  }

  it('webcam gaze: an area with only empty places can still be opened and filled', async () => {
    act(() => getApp().updateSettings({ inputMode: 'webcam-gaze' }));
    act(() => goTo('new'));
    act(() => getApp().set({ utterance: 'quiet' }));
    await pick('u-save');
    await pick('board-quad-2');
    await pick('cell-2-0');
    expect(getApp().editor).toMatchObject({ cell: [2, 0], step: 'cell' });
  });
});
