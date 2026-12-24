import { beforeAll, describe, expect, it } from 'vitest';
import { areNeighbours, autoCorrectWord, slipDistance, suggestCorrections } from './autocorrect';
import { buildVocabulary } from './vocabulary';
import { STARTER_PHRASES, STARTER_WORDS } from './phrases';

import { getDictionary, loadDictionary } from './dictionary';
import { predict } from './abbreviation';

let v = buildVocabulary({ starterWords: STARTER_WORDS, phrases: STARTER_PHRASES, learned: new Map([['Ask Rafaela to come', 2]]) });

beforeAll(async () => {
  await loadDictionary();
  v = buildVocabulary({ starterWords: STARTER_WORDS, phrases: STARTER_PHRASES, learned: new Map([['Ask Rafaela to come', 2]]), dictionary: getDictionary() });
});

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

  it('never changes a real word the person has not used yet (owner report: hello → help, world → would)', () => {
    for (const w of ['hello', 'world', 'Hello', 'garden', 'colour', 'grandchildren', 'wonderful']) expect(autoCorrectWord(w, v)).toBeNull();
  });

  it('fixes slips of common words the person has not used yet', () => {
    expect(autoCorrectWord('helllo', v)).toBe('hello');
    expect(autoCorrectWord('gsrden', v)).toBe('garden');
  });

  it('does not guess between two equally close words, but offers both', () => {
    expect(autoCorrectWord('helo', v)).toBeNull();
    expect(suggestCorrections('helo', v, 3).map((c) => c.word)).toEqual(expect.arrayContaining(['help', 'hello']));
    expect(autoCorrectWord('wprld', v)).toBe('world');
  });

  it('waits for the word list before fixing anything', () => {
    const bare = buildVocabulary({ starterWords: STARTER_WORDS, phrases: STARTER_PHRASES, learned: new Map() });
    expect(autoCorrectWord('watwr', bare)).toBeNull();
  });

  it('does not guess wildly', () => {
    expect(autoCorrectWord('xqzv', v)).toBeNull();
  });

  it('offers likely words in the strip even when it would not auto-fix', () => {
    expect(suggestCorrections('blnket', v, 3).map((c) => c.word)).toContain('blanket');
    // Too garbled to fix by itself.
    expect(autoCorrectWord('blnkt', v)).toBeNull();
  });
});

describe('suggestion strip with the word list', () => {
  it('shows no "fix:" for real words, and suggests common words to finish', () => {
    const opts = { phrases: STARTER_PHRASES, words: STARTER_WORDS, vocab: v, max: 5 };
    expect(predict('hello world', opts).filter((p) => p.kind === 'correction')).toEqual([]);
    expect(predict('hello', opts).filter((p) => p.kind === 'correction')).toEqual([]);
    expect(predict('hel', opts).map((p) => p.label)).toContain('hello');
  });

  it('stays quick enough to run on every keystroke', () => {
    const t0 = performance.now();
    for (const w of ['xqzvbn', 'blsnkett', 'wprld', 'gsrdenz', 'thirsttyy']) suggestCorrections(w, v, 3);
    expect((performance.now() - t0) / 5).toBeLessThan(60);
  });
});
