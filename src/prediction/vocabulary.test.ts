import { describe, expect, it } from 'vitest';
import { buildVocabulary, completions, nextWords, tokens } from './vocabulary';
import { STARTER_PHRASES, STARTER_WORDS } from './phrases';

const base = (learned: [string, number][] = [], extra: string[] = []) =>
  buildVocabulary({ starterWords: STARTER_WORDS, phrases: STARTER_PHRASES, learned: new Map(learned), extra });

describe('vocabulary', () => {
  it('tokenises like people type', () => {
    expect(tokens("I'm fine, thanks! Can't wait.")).toEqual(["i'm", 'fine', 'thanks', "can't", 'wait']);
  });

  it('predicts the next word from the phrase bank', () => {
    expect(nextWords(base(), 'need', 10)).toContain('water');
  });

  it('learns the person’s own word order and puts it first', () => {
    const v = base([['I need my blue blanket', 3]]);
    expect(nextWords(v, 'my', 1)).toEqual(['blue']);
    expect(nextWords(v, 'blue', 1)).toEqual(['blanket']);
  });

  it('ranks completions by the person’s own use', () => {
    expect(completions(base(), 'wa', null, 3)[0]).not.toBe('walter');
    const v = base([['Walter is here', 4]]);
    expect(completions(v, 'wa', null, 1)).toEqual(['walter']);
  });

  it('uses the previous word to choose completions', () => {
    const v = base();
    expect(completions(v, 'w', 'need', 1)).toEqual(['water']);
  });

  it('knows words on the person’s boards (names)', () => {
    expect(base([], ['Call Maribel']).words.has('maribel')).toBe(true);
  });
});
