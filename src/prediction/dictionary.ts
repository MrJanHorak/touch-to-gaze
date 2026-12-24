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

export type Dictionary = Map<string, number>;

let dict: Dictionary | null = null;
let loading: Promise<Dictionary | null> | null = null;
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

export function getDictionary(): Dictionary | null {
  return dict;
}

/** For tests, or to swap in another language later. */
export function setDictionary(d: Dictionary | null): void {
  dict = d;
  listeners.forEach((f) => f());
}

/** Called once the list has loaded (the vocabulary cache uses it). */
export function onDictionaryChange(f: () => void): () => void {
  listeners.push(f);
  return () => {
    listeners = listeners.filter((x) => x !== f);
  };
}

export function loadDictionary(): Promise<Dictionary | null> {
  loading ??= (async () => {
    try {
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
      setDictionary(
        buildDictionary([
          [3, [...w[0]!, ...w[1]!]],
          [2, [...w[2]!, ...w[3]!]],
          [1, [...w[4]!, ...w[5]!, ...w[6]!, ...w[7]!, ...w[8]!]],
          [0.5, [...w[9]!, ...w[10]!, ...w[11]!, ...w[12]!]],
        ]),
      );
    } catch {
      /* offline before the list was cached: the person's own vocabulary still works */
    }
    return dict;
  })();
  return loading;
}
