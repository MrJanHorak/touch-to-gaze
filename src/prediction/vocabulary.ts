import { typingRules } from './language';
import type { Spellings } from './dictionary';
/**
 * The person's vocabulary: which words they use, how often, and which word tends
 * to follow which. Built from the starter word list, the phrase bank, board
 * buttons and — weighted most — everything they have actually said (learned
 * locally from spoken messages, never sent anywhere). Pure and unit tested.
 */

export interface Vocabulary {
  /** word (lower case) → weight; higher = more likely */
  words: Map<string, number>;
  /** previous word → (next word → weight) */
  bigrams: Map<string, Map<string, number>>;
  /** A broad English word list (rank 0.5–3), once loaded: real words are never "fixed". */
  dictionary?: Map<string, number>;
  spellings?: Spellings;
}

/** The word as it should be written: German nouns get their capital. */
export const written = (v: Vocabulary, word: string): string => v.spellings?.capitals.get(word) ?? word;

/** A real word: one the person uses, or one in the English word list. */
export function isKnownWord(v: Vocabulary, word: string): boolean {
  const w = word.toLowerCase();
  if (v.words.has(w) || v.dictionary?.has(w)) return true;
  if (!v.dictionary) return false;
  const { elision, compounds } = typingRules();
  if (elision?.test(w)) return isKnownWord(v, w.replace(elision, ''));
  if (w.includes('-')) return w.split('-').every((part) => part !== '' && isKnownWord(v, part));
  return compounds && isCompound(v.dictionary, w);
}

/** Made of two or three listed words, with the usual joining letters: Sauerstoff-maske, Geburt-s-tag. */
function isCompound(d: Map<string, number>, w: string, parts = 3): boolean {
  if (parts < 2 || w.length < 7) return false;
  for (let i = 3; i <= w.length - 3; i++) {
    if (!d.has(w.slice(0, i))) continue;
    for (const join of ['', 's', 'es', 'n', 'en', 'er']) {
      if (!w.startsWith(join, i)) continue;
      const rest = w.slice(i + join.length);
      if (rest.length >= 3 && (d.has(rest) || isCompound(d, rest, parts - 1))) return true;
    }
  }
  return false;
}

/** Dictionary-only words rank below every word the person or the starter lists use. */
export const DICTIONARY_WEIGHT = 0.2;

export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

export interface VocabularySources {
  /** General word list, most frequent first. */
  starterWords: string[];
  /** Starter phrase bank. */
  phrases: string[];
  /** What the person has said, with how many times. */
  learned: Map<string, number>;
  /** Other words to know (board buttons, words the person kept after an undo). */
  extra?: string[];
  dictionary?: Map<string, number> | null;
  spellings?: Spellings | null;
}

/** Weight of one spoken use of a phrase: personal use outranks any starter list. */
export const LEARNED_WEIGHT = 5;

export function buildVocabulary(src: VocabularySources): Vocabulary {
  const words = new Map<string, number>();
  const bigrams = new Map<string, Map<string, number>>();
  const add = (w: string, n: number) => words.set(w, (words.get(w) ?? 0) + n);
  const pair = (a: string, b: string, n: number) => {
    const m = bigrams.get(a) ?? new Map<string, number>();
    m.set(b, (m.get(b) ?? 0) + n);
    bigrams.set(a, m);
  };
  const N = src.starterWords.length || 1;
  src.starterWords.forEach((w, i) => add(w.toLowerCase(), 1 + (N - i) / N));
  const learnText = (text: string, n: number) => {
    const t = tokens(text);
    t.forEach((w, i) => {
      add(w, n);
      if (i > 0) pair(t[i - 1]!, w, n);
    });
  };
  for (const p of src.phrases) learnText(p, 0.5);
  for (const w of src.extra ?? []) for (const t of tokens(w)) add(t, 1);
  for (const [p, count] of src.learned) learnText(p, LEARNED_WEIGHT * count);
  return { words, bigrams, dictionary: src.dictionary ?? undefined, spellings: src.spellings ?? undefined };
}

/** Likely next words after `prev`, best first. */
export function nextWords(v: Vocabulary, prev: string, max: number): string[] {
  const m = v.bigrams.get(prev.toLowerCase());
  if (!m) return [];
  return [...m.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([w]) => w);
}

/** Completions of `partial`: words that have followed `prev` first, then by overall weight. */
export function completions(v: Vocabulary, partial: string, prev: string | null, max: number): string[] {
  const p = partial.toLowerCase();
  const follow = prev ? v.bigrams.get(prev.toLowerCase()) : undefined;
  const out: { w: string; s: number }[] = [];
  for (const [w, weight] of v.words) {
    if (w.length > p.length && w.startsWith(p)) out.push({ w, s: weight + 100 * (follow?.get(w) ?? 0) });
  }
  // Common English words the person hasn't used yet ("hel" → hello), after their own words.
  if (v.dictionary && p.length >= 2) {
    for (const [w, rank] of v.dictionary) {
      if (rank >= 2 && w.length > p.length && w.startsWith(p) && !v.words.has(w) && !w.includes("'")) out.push({ w, s: DICTIONARY_WEIGHT * rank });
    }
  }
  return out
    .sort((a, b) => b.s - a.s || a.w.length - b.w.length || a.w.localeCompare(b.w))
    .slice(0, max)
    .map((o) => o.w);
}

export function isKnownPrefix(v: Vocabulary, partial: string): boolean {
  const p = partial.toLowerCase();
  for (const w of v.words.keys()) if (w.startsWith(p)) return true;
  // Only common words count here, so "helo" (start of the rare "helot") still gets spelling suggestions.
  if (v.dictionary) for (const [w, rank] of v.dictionary) if (rank >= 2 && w.startsWith(p)) return true;
  return false;
}
