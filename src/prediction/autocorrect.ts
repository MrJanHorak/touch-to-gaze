import { typingRules } from './language';
import { DICTIONARY_WEIGHT, isKnownWord, written, type Vocabulary } from './vocabulary';

/**
 * Spelling help that understands *how* people using a head pointer, eye tracker
 * or tremor-affected hands slip: hitting a neighbouring key, a double letter
 * from a long dwell, two letters swapped, a letter missed. Those cost less than
 * arbitrary changes, so "watwr" → "water" (e and w are neighbours) is an easy fix.
 */

const ROWS = ['qwertyuiop', "asdfghjkl'", 'zxcvbnm'];
const POS = new Map<string, { r: number; c: number }>();

/** Keys that touch on the keyboard in use (rows are staggered by half a key). */
export function areNeighbours(a: string, b: string): boolean {
  const pa = POS.get(a);
  const pb = POS.get(b);
  if (!pa || !pb || a === b) return false;
  return Math.abs(pa.r - pb.r) <= 1 && Math.abs(pa.c - pb.c) <= 1;
}

/** The same, as a lookup table by character code (for the hot loop below). Covers accented letters up to œ. */
const CODES = 384;
const NEAR = new Uint8Array(CODES * CODES);
const near = (a: number, b: number) => a < CODES && b < CODES && NEAR[a * CODES + b] === 1;

/** Tell the spelling help which letters are next to each other (QWERTY, QWERTZ, AZERTY…). */
export function setKeyboardRows(rows: readonly string[]): void {
  POS.clear();
  NEAR.fill(0);
  rows.forEach((row, r) => [...row].forEach((ch, c) => /[\p{L}']/u.test(ch) && POS.set(ch, { r, c: c + r * 0.5 })));
  for (const a of POS.keys()) for (const b of POS.keys()) if (areNeighbours(a, b)) NEAR[a.charCodeAt(0) * CODES + b.charCodeAt(0)] = 1;
}
setKeyboardRows(ROWS);

/** Weighted Damerau–Levenshtein distance tuned for pointer typing slips. */
export function slipDistance(typed: string, word: string): number {
  return boundedSlipDistance(typed.toLowerCase(), word.toLowerCase(), Infinity);
}

// Three rolling rows, reused (this runs over tens of thousands of words per keystroke).
let r0 = new Float64Array(32);
let r1 = new Float64Array(32);
let r2 = new Float64Array(32);

/**
 * The same distance for lower-case input, giving up early (returning Infinity)
 * as soon as every path already costs more than `limit`.
 */
function boundedSlipDistance(a: string, b: string, limit: number): number {
  const n = a.length;
  const m = b.length;
  if (m + 1 > r0.length) {
    r0 = new Float64Array(m + 1);
    r1 = new Float64Array(m + 1);
    r2 = new Float64Array(m + 1);
  }
  let prev2 = r0; // row i-2
  let prev = r1; // row i-1
  let cur = r2; // row i
  for (let j = 0; j <= m; j++) prev[j] = j;
  let lastMin = 0;
  for (let i = 1; i <= n; i++) {
    const ca = a.charCodeAt(i - 1);
    const caPrev = i > 1 ? a.charCodeAt(i - 2) : -1;
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= m; j++) {
      const cb = b.charCodeAt(j - 1);
      const cbPrev = j > 1 ? b.charCodeAt(j - 2) : -2;
      const sub = ca === cb ? 0 : near(ca, cb) ? 0.5 : 1;
      // An extra repeated letter (dwell fired twice) or a missed double letter is cheap.
      const del = caPrev === ca ? 0.5 : 1;
      const ins = cbPrev === cb ? 0.5 : 1;
      let v = Math.min(prev[j]! + del, cur[j - 1]! + ins, prev[j - 1]! + sub);
      if (i > 1 && j > 1 && ca === cbPrev && caPrev === cb) v = Math.min(v, prev2[j - 2]! + 0.75);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    // Two rows in a row over the limit: no path (not even a swap, which spans two rows) can come back.
    if (rowMin > limit && lastMin > limit) return Infinity;
    lastMin = rowMin;
    const t = prev2;
    prev2 = prev;
    prev = cur;
    cur = t;
  }
  return prev[m]!;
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
  const consider = (w: string, weight: number) => {
    if (w === t || Math.abs(w.length - t.length) > 2) return;
    const cost = boundedSlipDistance(t, w, limit);
    if (cost <= limit) out.push({ word: w, cost, weight });
  };
  for (const [w, weight] of v.words) consider(w, weight);
  // Common English words too (not the rarest), so "helo" → hello works before it was ever said.
  if (v.dictionary) for (const [w, rank] of v.dictionary) if (rank >= 1 && !v.words.has(w)) consider(w, DICTIONARY_WEIGHT * rank);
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
  // A real word is never changed, even if the person hasn't used it yet; it only gets its capital.
  if (/[\d]/.test(t)) return null;
  if (isKnownWord(v, t)) return typed === t ? (v.spellings?.capitals.get(t) ?? null) : null;
  // Until the word list has loaded, too many real words look unknown: don't guess.
  if (!v.dictionary) return null;
  const { elision, fixes } = typingRules();
  if (fixes[t]) return matchCase(typed, fixes[t]);
  // Only the accents are missing: "etre" → être, "fuer" → für.
  const accented = v.spellings?.accents.get(t);
  if (accented) return matchCase(typed, written(v, accented));
  // j'ai, l'eau: look at the word after the apostrophe.
  const joined = elision?.exec(t)?.[0];
  if (joined) {
    const rest = autoCorrectWord(typed.slice(joined.length), v);
    return rest && typed.slice(0, joined.length) + rest;
  }
  if (t.length < 3) return null;
  const [best, second] = suggestCorrections(t, v, 2);
  if (!best) return null;
  // Only small, typical pointer slips are fixed by themselves; bigger differences are only suggested.
  const budget = t.length <= 4 ? 0.5 : t.length <= 7 ? 0.75 : 1;
  if (best.cost > budget) return null;
  // Two equally close words ("helo" → help or hello?) is a guess: leave it, and offer both in the strip.
  if (second && second.cost === best.cost) return null;
  return matchCase(typed, written(v, best.word));
}
