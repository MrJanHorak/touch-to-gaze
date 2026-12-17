import { describe, expect, it } from 'vitest';
import { linkClip, normalizePhrase, phraseIndex, unlinkClip, clipSoundId } from './linking';
import { DAILY_CARE_BOARD, FAMILY_BOARD } from '../obf/starterBoards';
import { PROMPTS } from './library';

const phrasesOf = (text: string) => {
  const p = PROMPTS.find((x) => x.text === text)!;
  return [p.text, ...(p.match ?? [])];
};

describe('linking recordings', () => {
  it('matches across punctuation, case and contractions', () => {
    expect(normalizePhrase('I’m in pain!')).toBe(normalizePhrase('I am in pain.'));
    expect(normalizePhrase("Can't breathe")).toBe('cannot breathe');
    expect(normalizePhrase('  Thank   you. ')).toBe('thank you');
  });

  it('links a recording to every matching button on a starter board', () => {
    const b = linkClip(DAILY_CARE_BOARD, phrasesOf('I’d like some water'), 'c1')!;
    expect(b.buttons.find((x) => x.id === 'water')!.sound_id).toBe(clipSoundId('c1'));
    expect(b.sounds).toContainEqual(expect.objectContaining({ id: clipSoundId('c1'), ext_ttg_clip_id: 'c1' }));
    expect(linkClip(DAILY_CARE_BOARD, ['I’m in pain'], 'c2')!.buttons.find((x) => x.id === 'pain')!.sound_id).toBe(clipSoundId('c2'));
    const fam = linkClip(FAMILY_BOARD, ['I love you'], 'c3')!;
    expect(fam.buttons.find((x) => x.id === 'f-love')!.sound_id).toBe(clipSoundId('c3'));
  });

  it('every urgent starter button has a library phrase that links to it', () => {
    for (const [text, id] of [
      ['I need help', 'help'],
      ['I need suction', 'suction'],
      ['I can’t breathe well', 'breathe'],
      ['Please move me', 'reposition'],
      ['I need the toilet', 'toilet'],
      ['Yes', 'yes'],
      ['No', 'no'],
    ] as const) {
      const b = linkClip(DAILY_CARE_BOARD, phrasesOf(text), 'x');
      expect(b?.buttons.find((x) => x.id === id)?.sound_id, text).toBe(clipSoundId('x'));
    }
  });

  it('never links to control buttons, and returns null when nothing matches', () => {
    expect(linkClip(DAILY_CARE_BOARD, ['Speak'], 'x')).toBeNull();
    expect(linkClip(DAILY_CARE_BOARD, ['The joke you always tell'], 'x')).toBeNull();
  });

  it('a newer recording replaces the older one; deleting unlinks cleanly', () => {
    const one = linkClip(DAILY_CARE_BOARD, ['Yes'], 'old')!;
    const two = linkClip(one, ['Yes'], 'new')!;
    expect(two.buttons.find((x) => x.id === 'yes')!.sound_id).toBe(clipSoundId('new'));
    expect(two.sounds.map((s) => s.id)).toEqual([clipSoundId('new')]); // old one pruned
    const gone = unlinkClip(two, 'new')!;
    expect(gone.buttons.find((x) => x.id === 'yes')!.sound_id).toBeUndefined();
    expect(gone.sounds).toEqual([]);
    expect(unlinkClip(DAILY_CARE_BOARD, 'nope')).toBeNull();
  });

  it('finds a recording for a typed message; newest wins', () => {
    const idx = phraseIndex([
      { id: 'a', text: 'I love you', createdAt: 1 },
      { id: 'b', text: 'I love you', createdAt: 5 },
      { id: 'c', text: 'Can you put on the TV or some music?', match: ['TV / music'], createdAt: 2 },
    ]);
    expect(idx.get(normalizePhrase('i love you!'))).toBe('b');
    expect(idx.get(normalizePhrase('TV / music'))).toBe('c');
  });
});
