import { describe, expect, it } from 'vitest';
import { buildMyVoiceBoards, isMyVoiceBoard, MY_VOICE_ID, PER_PAGE, type VoiceClip } from './myVoiceBoard';
import { DAILY_CARE_BOARD } from '../obf/starterBoards';
import { parseObf, resolveGrid } from '../obf/validate';

const clip = (i: number, text = `Phrase ${i}`, kind: VoiceClip['kind'] = 'say'): VoiceClip => ({ id: `c${i}`, text, kind, createdAt: i });
const cellOf = (b: ReturnType<typeof buildMyVoiceBoards>[number], id: string) => {
  for (const [r, row] of b.grid.order.entries()) for (const [c, v] of row.entries()) if (v === id) return [r, c];
  return null;
};
const cellOn = (board: typeof DAILY_CARE_BOARD, id: string) => {
  for (const [r, row] of board.grid.order.entries()) for (const [c, v] of row.entries()) if (v === id) return [r, c];
  return null;
};

describe('My voice board', () => {
  it('is a valid Open Board Format board, even when empty', () => {
    const [b] = buildMyVoiceBoards([]);
    expect(b!.id).toBe(MY_VOICE_ID);
    expect(() => parseObf(b)).not.toThrow();
    expect(b!.buttons.find((x) => x.id === 'mv-record')?.action).toBe('ext_ttg_message_bank');
  });

  it('keeps Yes, No, Snooze and Speak where they are on the starter boards', () => {
    const [b] = buildMyVoiceBoards([clip(1)]);
    expect(cellOf(b!, 'mv-yes')).toEqual(cellOn(DAILY_CARE_BOARD, 'yes'));
    expect(cellOf(b!, 'mv-no')).toEqual(cellOn(DAILY_CARE_BOARD, 'no'));
    expect(cellOf(b!, 'mv-snooze')).toEqual(cellOn(DAILY_CARE_BOARD, 'snooze'));
    expect(cellOf(b!, 'mv-speak')).toEqual(cellOn(DAILY_CARE_BOARD, 'speak'));
  });

  it('plays each recording, and own-words recordings look different', () => {
    const [b] = buildMyVoiceBoards([clip(1, 'I love you'), clip(2, 'A story you always tell', 'yours')]);
    const love = b!.buttons.find((x) => x.label === 'I love you')!;
    expect(b!.sounds.find((s) => s.id === love.sound_id)?.ext_ttg_clip_id).toBe('c1');
    const story = b!.buttons.find((x) => x.label === 'A story you always tell')!;
    expect(story.vocalization).toBeUndefined(); // the prompt is not what was said
    expect(story.background_color).not.toBe(love.background_color);
  });

  it('a banked Yes or No goes on the fixed cells, not in the list', () => {
    const [b] = buildMyVoiceBoards([clip(1, 'Yes'), clip(2, 'No.'), clip(3, 'Hello')]);
    expect(b!.buttons.find((x) => x.id === 'mv-yes')!.sound_id).toBe('ttg-clip-c1');
    expect(b!.buttons.find((x) => x.id === 'mv-no')!.sound_id).toBe('ttg-clip-c2');
    expect(b!.buttons.filter((x) => x.id.startsWith('mv-c'))).toHaveLength(1);
  });

  it('adding a recording never moves the ones already there', () => {
    const before = buildMyVoiceBoards([clip(1), clip(2), clip(3)])[0]!;
    const after = buildMyVoiceBoards([clip(1), clip(2), clip(3), clip(4)])[0]!;
    for (const id of ['mv-c1', 'mv-c2', 'mv-c3']) expect(cellOf(after, id)).toEqual(cellOf(before, id));
  });

  it('pages with More ▸ when there are many recordings', () => {
    const many = Array.from({ length: PER_PAGE * 2 + 3 }, (_, i) => clip(i + 1));
    const pages = buildMyVoiceBoards(many);
    expect(pages).toHaveLength(3);
    expect(pages.every((p) => isMyVoiceBoard(p.id))).toBe(true);
    expect(pages[0]!.buttons.find((x) => x.id === 'mv-more')!.load_board!.id).toBe(pages[1]!.id);
    expect(pages[2]!.buttons.find((x) => x.id === 'mv-more')).toBeUndefined();
    expect(pages.flatMap((p) => resolveGrid(p).flat()).filter((x) => x?.id.startsWith('mv-c'))).toHaveLength(many.length);
    expect(isMyVoiceBoard('ttg-daily-care')).toBe(false);
  });
});
