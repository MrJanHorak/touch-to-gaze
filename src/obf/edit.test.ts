import { describe, expect, it } from 'vitest';
import { linkClip } from '../messageBank/linking';
import { comfortColour, luminance, obfColour, parseColour } from './colour';
import { allowed, buttonAt, createBoard, dropMissingClips, moveButton, removeButton, renameBoard, setColour, setLink, setName, setRecording, setSay, withoutLinksTo, type ClipRef } from './edit';
import { DAILY_CARE_BOARD, FAMILY_BOARD, STARTER_BOARDS } from './starterBoards';
import { parseObf } from './validate';

const clip = (id: string, text: string, kind: 'say' | 'yours' = 'say'): ClipRef => ({ id, text, kind, createdAt: 1 });
const blank = createBoard('b1', 'Music', []);

describe('editing a board', () => {
  it('fills an empty place, shows what it says, and never changes the original', () => {
    const before = JSON.stringify(blank);
    let b = setSay(blank, [1, 0], '  play   some jazz please ', []);
    expect(buttonAt(b, [1, 0])).toMatchObject({ label: 'Play some jazz please' });
    expect(buttonAt(b, [1, 0])!.vocalization).toBeUndefined();
    b = setName(b, [1, 0], 'Jazz');
    expect(buttonAt(b, [1, 0])).toMatchObject({ label: 'Jazz', vocalization: 'Play some jazz please' });
    b = setSay(b, [1, 0], 'Play some blues', []);
    expect(buttonAt(b, [1, 0])).toMatchObject({ label: 'Play some blues' });
    expect(buttonAt(b, [1, 0])!.vocalization).toBeUndefined();
    // Saved again without a change: the short name stays.
    const named = setName(b, [1, 0], 'blues');
    expect(buttonAt(setSay(named, [1, 0], 'Play some blues', []), [1, 0])).toMatchObject({ label: 'Blues', vocalization: 'Play some blues' });
    expect(JSON.stringify(blank)).toBe(before);
    expect(() => parseObf(b)).not.toThrow();
  });

  it('changing the words drops a recording of the old words, and finds one of the new words', () => {
    let b = setRecording(setSay(blank, [1, 0], 'Good night', []), [1, 0], clip('c1', 'Good night'));
    b = setSay(b, [1, 0], 'Good morning', []);
    expect(buttonAt(b, [1, 0])!.sound_id).toBeUndefined();
    expect(b.sounds).toEqual([]);
    b = setSay(b, [1, 0], 'I love you', [clip('c2', 'I love you')]);
    expect(b.sounds[0]!.ext_ttg_clip_id).toBe('c2');
  });

  it('a recording the person chose, or chose not to have, is left alone by automatic linking', () => {
    const chosen = setRecording(setSay(blank, [1, 0], 'Yes please', []), [1, 0], clip('laugh', 'My laugh', 'yours'));
    expect(linkClip(chosen, ['Yes please'], 'new')).toBeNull();
    const none = setRecording(setSay(blank, [1, 0], 'Yes please', [clip('c', 'Yes please')]), [1, 0], null);
    expect(buttonAt(none, [1, 0])!.sound_id).toBeUndefined();
    expect(linkClip(none, ['Yes please'], 'new')).toBeNull();
  });

  it('a recording can fill an empty place by itself', () => {
    const b = setRecording(blank, [2, 2], clip('c1', 'The lake story', 'yours'));
    expect(buttonAt(b, [2, 2])).toMatchObject({ label: 'The lake story' });
  });

  it('moves, swaps, colours and removes, without leaving removed words in the file', () => {
    let b = setSay(setSay(blank, [1, 0], 'One', []), [1, 1], 'Two', []);
    b = moveButton(b, [1, 0], [1, 1]);
    expect([buttonAt(b, [1, 0])!.label, buttonAt(b, [1, 1])!.label]).toEqual(['Two', 'One']);
    b = moveButton(b, [1, 0], [3, 0]);
    expect(buttonAt(b, [1, 0])).toBeNull();
    b = setColour(b, [3, 0], '#26384a');
    expect(buttonAt(b, [3, 0])!.background_color).toBe('#26384a');
    b = removeButton(b, [3, 0]);
    expect(JSON.stringify(b)).not.toContain('Two');
  });
});

describe('what stays put', () => {
  it('controls, Yes / No and urgent needs cannot be moved, removed or covered', () => {
    const at = (r: number, c: number) => allowed(DAILY_CARE_BOARD, buttonAt(DAILY_CARE_BOARD, [r, c]));
    expect(at(3, 3)).toEqual({ words: false, recording: false, colour: false, place: false }); // Speak
    expect(at(0, 0)).toEqual({ words: false, recording: true, colour: false, place: false }); // Yes
    expect(at(0, 3)).toMatchObject({ words: true, place: false }); // Suction: wording may be personal
    expect(moveButton(DAILY_CARE_BOARD, [1, 1], [0, 3])).toBe(DAILY_CARE_BOARD);
    expect(moveButton(DAILY_CARE_BOARD, [0, 3], [1, 1])).toBe(DAILY_CARE_BOARD);
  });

  it('new boards have the shared cells where the starter boards have them (R-01)', () => {
    const cell = (b: typeof blank, r: number, c: number) => buttonAt(b, [r, c])?.label;
    for (const [r, c] of [[0, 0], [0, 1], [3, 2], [3, 3]] as const) for (const s of STARTER_BOARDS) expect(cell(blank, r, c)).toBe(cell(s, r, c));
    expect(cell(blank, 2, 3)).toBe(cell(FAMILY_BOARD, 2, 3));
  });
});

describe('several boards', () => {
  const door = setLink(setSay(blank, [1, 0], 'x', []), [1, 0], { id: 'b2', name: 'Radio' });
  const radio = createBoard('b2', 'Radio', []);

  it('renaming a board renames the buttons that open it', () => {
    const out = renameBoard([door, radio], 'b2', 'Radio 4');
    expect(out).toHaveLength(2);
    expect(buttonAt(out[0]!, [1, 0])).toMatchObject({ label: 'Radio 4…', load_board: { id: 'b2', name: 'Radio 4' } });
  });

  it('deleting a board leaves no button leading nowhere', () => {
    const [b] = withoutLinksTo([door, radio], 'b2');
    expect(buttonAt(b!, [1, 0])).toBeNull();
  });

  it('an old version forgets recordings that were deleted since', () => {
    const b = setRecording(setSay(blank, [1, 0], 'Hi', []), [1, 0], clip('gone', 'Hi'));
    const out = dropMissingClips(b, new Set());
    expect(buttonAt(out, [1, 0])!.sound_id).toBeUndefined();
    expect(out.sounds).toEqual([]);
  });
});

describe('colours from other apps', () => {
  it('darkens bright colours so off-white text stays readable, and leaves dark ones alone', () => {
    for (const c of ['rgb(255, 255, 0)', '#ffffff', '#9cf', 'rgba(255,200,200,1)']) {
      const l = luminance(parseColour(comfortColour(c))!);
      expect((luminance([232, 228, 218]) + 0.05) / (l + 0.05)).toBeGreaterThan(4.5);
    }
    expect(comfortColour('#26384a')).toBe('#26384a');
    expect(comfortColour('url(https://x)')).toBeUndefined();
    expect(obfColour('#26384a')).toBe('rgb(38, 56, 74)');
  });
});
