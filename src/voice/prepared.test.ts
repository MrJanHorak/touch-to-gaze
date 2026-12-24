import { describe, expect, it } from 'vitest';
import { normalizeForPrepare, prepareQueue, preparedKey } from './prepared';

describe('prepared phrases', () => {
  it('matches regardless of spacing and case, but keeps punctuation', () => {
    expect(preparedKey('mine:v1', '  I need   Water ')).toBe(preparedKey('mine:v1', 'i need water'));
    expect(normalizeForPrepare('Water?')).not.toBe(normalizeForPrepare('Water'));
    expect(preparedKey('mine:v1', 'Yes')).not.toBe(preparedKey('alba', 'Yes'));
  });

  it('prepares board buttons first, then the person’s own phrases by use, then starter phrases', () => {
    const q = prepareQueue({
      boardTexts: ['I need suction, please.', 'Yes'],
      learned: new Map([['Turn the TV off', 1], ['Where is Maribel?', 7]]),
      starter: ['Good morning', 'Yes'],
      recorded: new Set(),
    });
    expect(q).toEqual(['I need suction, please.', 'Yes', 'Where is Maribel?', 'Turn the TV off', 'Good morning']);
  });

  it('skips phrases that have a real recording, empty buttons and very long messages', () => {
    const q = prepareQueue({
      boardTexts: ['I love you', '', '↩', 'x'.repeat(200)],
      learned: new Map(),
      starter: ['i love you', 'Thank you'],
      recorded: new Set(['I love you']),
    });
    expect(q).toEqual(['Thank you']);
  });

  it('is bounded', () => {
    const many = Array.from({ length: 50 }, (_, i) => `Phrase ${i} words`);
    expect(prepareQueue({ boardTexts: many, learned: new Map(), starter: [], recorded: new Set() }, 10)).toHaveLength(10);
  });
});
