import { describe, expect, it } from 'vitest';
import { areNeighbours, autoCorrectWord, slipDistance, suggestCorrections } from './autocorrect';
import { buildVocabulary } from './vocabulary';
import { STARTER_PHRASES, STARTER_WORDS } from './phrases';

const v = buildVocabulary({ starterWords: STARTER_WORDS, phrases: STARTER_PHRASES, learned: new Map([['Ask Rafaela to come', 2]]) });

describe('keyboard-aware slips', () => {
  it('knows neighbouring keys', () => {
    expect(areNeighbours('e', 'w')).toBe(true);
    expect(areNeighbours('e', 'r')).toBe(true);
    expect(areNeighbours('g', 'b')).toBe(true);
    expect(areNeighbours('q', 'p')).toBe(false);
  });

  it('charges less for a neighbouring key or a doubled letter than for a random error', () => {
    expect(slipDistance('watwr', 'water')).toBe(0.5);
    expect(slipDistance('watxr', 'water')).toBe(1);
    expect(slipDistance('helllo', 'hello')).toBe(0.5);
    expect(slipDistance('wtaer', 'water')).toBe(0.75);
  });
});

describe('auto-correct', () => {
  it('fixes typical head-pointer slips', () => {
    expect(autoCorrectWord('watwr', v)).toBe('water');
    expect(autoCorrectWord('blsnket', v)).toBe('blanket');
    expect(autoCorrectWord('thirstty', v)).toBe('thirsty');
    expect(autoCorrectWord('Plesse', v)).toBe('Please');
  });

  it('leaves real words, short words, names the person has used and numbers alone', () => {
    expect(autoCorrectWord('water', v)).toBeNull();
    expect(autoCorrectWord('hw', v)).toBeNull();
    expect(autoCorrectWord('Rafaela', v)).toBeNull();
    expect(autoCorrectWord('b12', v)).toBeNull();
  });

  it('does not guess wildly', () => {
    expect(autoCorrectWord('xqzv', v)).toBeNull();
  });

  it('offers likely words in the strip even when it would not auto-fix', () => {
    expect(suggestCorrections('blnket', v, 3).map((c) => c.word)).toContain('blanket');
    // Too garbled to guess: nothing, rather than a wrong word.
    expect(suggestCorrections('blnkt', v, 3)).toEqual([]);
  });
});
