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
}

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
  return { words, bigrams };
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
  return out
    .sort((a, b) => b.s - a.s || a.w.length - b.w.length || a.w.localeCompare(b.w))
    .slice(0, max)
    .map((o) => o.w);
}

export function isKnownPrefix(v: Vocabulary, partial: string): boolean {
  const p = partial.toLowerCase();
  for (const w of v.words.keys()) if (w.startsWith(p)) return true;
  return false;
}
