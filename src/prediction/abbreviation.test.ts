import { describe, expect, it } from 'vitest';
import { findAbbreviation, matchesInitials, predict } from './abbreviation';
import { STARTER_PHRASES, STARTER_WORDS } from './phrases';

const opts = (max = 5, usage?: Map<string, number>) => ({ phrases: STARTER_PHRASES, words: STARTER_WORDS, max, usage });

describe('abbreviation expansion', () => {
  it('finds spaced and compact abbreviations', () => {
    expect(findAbbreviation('i n w')).toEqual({ letters: 'inw', start: 0 });
    expect(findAbbreviation('hello c u t')).toEqual({ letters: 'cut', start: 6 });
    expect(findAbbreviation('inw')).toEqual({ letters: 'inw', start: 0 });
    expect(findAbbreviation('')).toBeNull();
  });

  it('matches initials with homophones', () => {
    expect(matchesInitials('inw', 'I need water')).toBe(true);
    expect(matchesInitials('cut', 'Can you turn on the TV')).toBe(true);
    expect(matchesInitials('inw', 'I am in pain')).toBe(false);
  });

  it('"i n w" → "I need water" first', () => {
    expect(predict('i n w', opts())[0]?.label).toBe('I need water');
  });

  it('"c u t" → "Can you turn…"', () => {
    // "See you tomorrow" (c = see, u = you) is an equally valid reading; both must be offered.
    const p = predict('c u t', opts()).slice(0, 3);
    expect(p.some((x) => x.label.startsWith('Can you turn'))).toBe(true);
    expect(p.every((x) => x.apply.endsWith(' '))).toBe(true);
  });

  it('compact "inw" works too (gaze users skip the spaces)', () => {
    expect(predict('inw', opts()).some((p) => p.label === 'I need water')).toBe(true);
  });

  it('keeps preceding text and does not capitalise mid-sentence', () => {
    const p = predict('ok then p c t n', opts());
    expect(p[0]?.apply).toBe('ok then please call the nurse ');
    expect(predict('so i n w', opts())[0]?.apply).toBe('so I need water ');
  });

  it('ranks locally learned phrases first', () => {
    const usage = new Map([['I need the nurse', 5]]);
    expect(predict('i n t', opts(5, usage))[0]?.label).toBe('I need the nurse');
  });

  it('completes the last word', () => {
    const p = predict('I am thir', opts());
    expect(p.some((x) => x.kind === 'word' && x.apply === 'I am thirsty ')).toBe(true);
  });

  it('never returns more than max', () => {
    expect(predict('i', opts(3)).length).toBeLessThanOrEqual(3);
  });
});
