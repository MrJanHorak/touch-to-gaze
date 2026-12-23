import type { Vocabulary } from './vocabulary';

/**
 * Spelling help that understands *how* people using a head pointer, eye tracker
 * or tremor-affected hands slip: hitting a neighbouring key, a double letter
 * from a long dwell, two letters swapped, a letter missed. Those cost less than
 * arbitrary changes, so "watwr" → "water" (e and w are neighbours) is an easy fix.
 */

const ROWS = ['qwertyuiop', "asdfghjkl'", 'zxcvbnm'];
const POS = new Map<string, { r: number; c: number }>();
ROWS.forEach((row, r) => [...row].forEach((ch, c) => POS.set(ch, { r, c: c + r * 0.5 })));

/** Keys that touch on a QWERTY layout (rows are staggered by half a key). */
export function areNeighbours(a: string, b: string): boolean {
  const pa = POS.get(a);
  const pb = POS.get(b);
  if (!pa || !pb || a === b) return false;
  return Math.abs(pa.r - pb.r) <= 1 && Math.abs(pa.c - pb.c) <= 1;
}

/** Weighted Damerau–Levenshtein distance tuned for pointer typing slips. */
export function slipDistance(typed: string, word: string): number {
  const a = typed.toLowerCase();
  const b = word.toLowerCase();
  const n = a.length;
  const m = b.length;
  const d: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i]![0] = i;
  for (let j = 0; j <= m; j++) d[0]![j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const ca = a[i - 1]!;
      const cb = b[j - 1]!;
      const sub = ca === cb ? 0 : areNeighbours(ca, cb) ? 0.5 : 1;
      // An extra repeated letter (dwell fired twice) or a missed double letter is cheap.
      const del = i > 1 && a[i - 2] === ca ? 0.5 : 1;
      const ins = j > 1 && b[j - 2] === cb ? 0.5 : 1;
      let v = Math.min(d[i - 1]![j]! + del, d[i]![j - 1]! + ins, d[i - 1]![j - 1]! + sub);
      if (i > 1 && j > 1 && ca === b[j - 2] && a[i - 2] === cb) v = Math.min(v, d[i - 2]![j - 2]! + 0.75);
      d[i]![j] = v;
    }
  }
  return d[n]![m]!;
}

export interface Correction {
  word: string;
  cost: number;
  weight: number;
}

/** How different a suggestion may be, by length of the typed word. */
function suggestLimit(len: number): number {
  return len <= 4 ? 1 : len <= 7 ? 1.5 : 2;
}

/** Likely intended words for a typed word, best first (for the suggestion strip). */
export function suggestCorrections(typed: string, v: Vocabulary, max = 3): Correction[] {
  const t = typed.toLowerCase();
  if (t.length < 2) return [];
  const limit = suggestLimit(t.length);
  const out: Correction[] = [];
  for (const [w, weight] of v.words) {
    if (w === t || Math.abs(w.length - t.length) > 2) continue;
    const cost = slipDistance(t, w);
    if (cost <= limit) out.push({ word: w, cost, weight });
  }
  const score = (c: Correction) => c.cost - 0.15 * Math.log1p(c.weight);
  return out.sort((a, b) => score(a) - score(b) || a.word.localeCompare(b.word)).slice(0, max);
}

function matchCase(original: string, fixed: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return fixed.toUpperCase();
  return original[0] && original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()
    ? fixed.charAt(0).toUpperCase() + fixed.slice(1)
    : fixed;
}

/**
 * The word to put in place of `typed` when it is finished, or null to leave it.
 * Conservative on purpose: only words the vocabulary doesn't know, 3+ letters,
 * no digits, one clear best fix within a small slip budget. Names the person has
 * already said are in the vocabulary, so they are never "corrected".
 */
export function autoCorrectWord(typed: string, v: Vocabulary): string | null {
  const t = typed.toLowerCase();
  if (t.length < 3 || /[\d]/.test(t) || v.words.has(t)) return null;
  const [best, second] = suggestCorrections(t, v, 2);
  if (!best) return null;
  const budget = t.length <= 4 ? 0.5 : 1;
  if (best.cost > budget) return null;
  // Two equally close words (e.g. "hwlp" → help / held)? Take the clearly more common one, else leave it.
  if (second && second.cost === best.cost && second.weight * 2 > best.weight) return null;
  return matchCase(typed, best.word);
}
