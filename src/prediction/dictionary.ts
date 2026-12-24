/**
 * A broad English word list, so real words such as "hello" or "world" are never
 * "corrected" just because the person hasn't said them yet (owner report,
 * 2026-12-23: hello → help, world → would). Also lets slips of common words be
 * fixed ("helo" → hello) and completed.
 *
 * Source: SCOWL (Kevin Atkinson) via the `wordlist-english` package; licence in
 * its `Copyright` file (permissive, notice kept in README credits). Loaded lazily
 * after start-up so the first screen is not delayed; until then only the
 * person's own vocabulary is used, and auto-correct waits (see `ready`).
 *
 * Rank by SCOWL size: 10 (most common) → 3, 20 → 2, 35 → 1, 40/50 → 0.5.
 * British spellings (colour, favourite) count as known words, at rank 1.
 */

import { loadWords } from '../i18n/packs';
import { fold, foldUmlaut } from './language';

export type Dictionary = Map<string, number>;

/** What the plain word → rank list leaves out. */
export interface Spellings {
  /** Words only correct with a capital: wasser → Wasser. */
  capitals: Map<string, string>;
  /** Without accents → the most common word written with them: etre → être. */
  accents: Map<string, string>;
}

let dict: Dictionary | null = null;
let spellings: Spellings | null = null;
let loading: { language: string; done: Promise<Dictionary | null> } | null = null;
let listeners: (() => void)[] = [];

/** Build from ranked lists; words with capitals (names, acronyms) are left out. */
export function buildDictionary(levels: [rank: number, words: string[]][]): Dictionary {
  const d: Dictionary = new Map();
  for (const [rank, words] of levels) {
    for (const raw of words) {
      if (raw !== raw.toLowerCase()) continue;
      const w = raw.replace(/[’]/g, "'");
      if (!d.has(w)) d.set(w, rank);
    }
  }
  return d;
}

/** The ranked lists of a language pack; capitals are kept, as German nouns need them. */
export function buildSpellings(levels: [rank: number, words: string[]][]): { dictionary: Dictionary; spellings: Spellings } {
  const dictionary: Dictionary = new Map();
  const capitals = new Map<string, string>();
  const accents = new Map<string, string>();
  for (const [rank, words] of levels) {
    for (const w of words) {
      const lower = w.toLowerCase();
      if (dictionary.has(lower)) continue;
      dictionary.set(lower, rank);
      if (w !== lower) capitals.set(lower, w);
      for (const plain of [fold(lower), foldUmlaut(lower)]) if (plain !== lower && !accents.has(plain)) accents.set(plain, lower);
    }
  }
  return { dictionary, spellings: { capitals, accents } };
}

export const getSpellings = (): Spellings | null => spellings;

export function getDictionary(): Dictionary | null {
  return dict;
}

export function setDictionary(d: Dictionary | null, extra: Spellings | null = null): void {
  dict = d;
  spellings = extra;
  listeners.forEach((f) => f());
}

/** Called once the list has loaded (the vocabulary cache uses it). */
export function onDictionaryChange(f: () => void): () => void {
  listeners.push(f);
  return () => {
    listeners = listeners.filter((x) => x !== f);
  };
}

/** Load the word list of a language, replacing the one in use. Until it is ready, nothing is auto-corrected. */
export function loadDictionary(locale = 'en'): Promise<Dictionary | null> {
  // Swiss German has its own spelling (no ß); other regions share their language's list.
  const language = locale === 'de-CH' ? locale : locale.slice(0, 2);
  if (loading?.language === language) return loading.done;
  if (loading) setDictionary(null);
  const done = (async () => {
    try {
      const next = language === 'en' ? { dictionary: await english(), spellings: null } : buildSpellings(ranked(await packWords(language)));
      if (loading?.language === language) setDictionary(next.dictionary, next.spellings);
    } catch {
      /* offline before the list was cached: the person's own vocabulary still works */
    }
    return dict;
  })();
  loading = { language, done };
  return done;
}

const RANKS = [3, 2, 1, 0.5];
const ranked = (levels: string[][]): [number, string[]][] => levels.map((words, i) => [RANKS[i] ?? 0.5, words]);

async function packWords(language: string): Promise<string[][]> {
  if (language === 'de-CH') return (await loadWords('de')).map((level) => level.map((w) => w.replaceAll('ß', 'ss')));
  const lists = await loadWords(language);
  if (!lists.length) throw new Error('no word list'); // spelling help stays off rather than guess
  return lists;
}

async function english(): Promise<Dictionary> {
    const files = await Promise.all([
      import('wordlist-english/english-words-10.json'),
      import('wordlist-english/american-words-10.json'),
      import('wordlist-english/english-words-20.json'),
      import('wordlist-english/american-words-20.json'),
      import('wordlist-english/english-words-35.json'),
      import('wordlist-english/american-words-35.json'),
      import('wordlist-english/british-words-10.json'),
      import('wordlist-english/british-words-20.json'),
      import('wordlist-english/british-words-35.json'),
      import('wordlist-english/english-words-40.json'),
      import('wordlist-english/american-words-40.json'),
      import('wordlist-english/english-words-50.json'),
      import('wordlist-english/american-words-50.json'),
    ]);
    const w = files.map((f) => (f as { default: string[] }).default);
  return buildDictionary([
        [3, [...w[0]!, ...w[1]!]],
        [2, [...w[2]!, ...w[3]!]],
        [1, [...w[4]!, ...w[5]!, ...w[6]!, ...w[7]!, ...w[8]!]],
        [0.5, [...w[9]!, ...w[10]!, ...w[11]!, ...w[12]!]],
  ]);
}
