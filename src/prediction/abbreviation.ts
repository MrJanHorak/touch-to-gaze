import { fold, typingRules } from './language';
import { completions, isKnownPrefix, nextWords, tokens, written, type Vocabulary } from './vocabulary';
import { suggestCorrections } from './autocorrect';
/**
 * SpeakFaster-style abbreviation expansion, fully offline.
 *
 * The user types word initials — "i n w" or "inw" — and we propose whole
 * phrases whose word initials start with those letters ("I need water").
 * Letter homophones are accepted: "c u t" → "Can you turn on the TV".
 * The last partial word also gets ordinary word completion.
 *
 * Ranking: learned local usage first, then shorter phrases that consume the
 * whole abbreviation, then starter-list order. A BYOK LLM provider can be
 * added behind `ExpansionProvider` (Stage 2+), never required.
 */

export interface Prediction {
  /** Text shown on the prediction tile. */
  label: string;
  /** Resulting full utterance if chosen. */
  apply: string;
  kind: 'phrase' | 'word' | 'correction';
}

export interface ExpansionProvider {
  readonly id: string;
  expand(buffer: string, max: number): Promise<Prediction[]>;
}

function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function initialOptions(word: string): string[] {
  const w = word.replace(/'.*$/, ''); // "i'm" → "i"
  const first = w[0] ?? '';
  // é may be typed as e.
  return [first, fold(first).charAt(0), ...(typingRules().homophones[w] ?? [])];
}

/** True if the abbreviation letters match the phrase's word initials as a prefix. */
export function matchesInitials(abbrev: string, phrase: string): boolean {
  const ws = words(phrase);
  if (abbrev.length === 0 || abbrev.length > ws.length) return false;
  for (let i = 0; i < abbrev.length; i++) {
    const w = ws[i];
    if (!w || !initialOptions(w).includes(abbrev[i] ?? '')) return false;
  }
  return true;
}

export interface AbbrevSpan {
  /** Letters, lowercased, e.g. "inw". */
  letters: string;
  /** Index in the buffer where the abbreviation starts. */
  start: number;
}

/**
 * Find a trailing abbreviation in the buffer:
 *  - two or more single-character tokens at the end: "... i n w", or
 *  - one trailing 2–6 character token: "inw" (also offered as a word prefix).
 */
export function findAbbreviation(buffer: string): AbbrevSpan | null {
  const spaced = /(?:^|\s)((?:[\p{L}\p{N}] +)+[\p{L}\p{N}]) *$/u.exec(buffer);
  if (spaced?.[1]) {
    const span = spaced[1];
    return { letters: span.replace(/\s+/g, '').toLowerCase(), start: spaced.index + spaced[0].indexOf(span) };
  }
  const compact = /(?:^|\s)([\p{L}\p{N}]{2,6})$/u.exec(buffer);
  if (compact?.[1]) {
    const tok = compact[1];
    return { letters: tok.toLowerCase(), start: buffer.length - tok.length };
  }
  return null;
}

function capitalizeFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Lower-case the first letter for mid-sentence use, but keep "I", "I'm", "TV"… */
function midSentence(s: string, v?: Vocabulary): string {
  const first = s.split(/[\s,.!?]/)[0] ?? '';
  if (v?.spellings?.capitals.has(first.toLowerCase())) return s; // a German noun
  if (/^I($|')/.test(first) || (first.length > 1 && first === first.toUpperCase())) return s;
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export interface PredictOptions {
  phrases: string[];
  words: string[];
  /** The person's vocabulary (learned words, next-word pairs). Falls back to `words`. */
  vocab?: Vocabulary;
  /** Phrases already on the board in front of the person: one look away, so not suggested again. */
  exclude?: Set<string>;
  /** Local usage counts keyed by exact phrase text. */
  usage?: Map<string, number>;
  max: number;
}

/** Lower-case words only, for comparing a suggestion with what is on the board. */
export function normalizePhrase(s: string): string {
  return tokens(s).join(' ');
}

export function predict(buffer: string, opts: PredictOptions): Prediction[] {
  const out: Prediction[] = [];
  const seen = new Set<string>();
  const exclude = opts.exclude ?? new Set<string>();
  const push = (p: Prediction) => {
    const k = p.apply.toLowerCase();
    if (p.kind === 'phrase' && exclude.has(normalizePhrase(p.label))) return;
    if (!seen.has(k) && out.length < opts.max) {
      seen.add(k);
      out.push(p);
    }
  };

  const word = (w: string, start: string, kind: 'word' | 'correction'): Prediction => {
    const label = opts.vocab ? written(opts.vocab, w) : w;
    return { label, apply: `${start}${label} `, kind };
  };

  const usage = opts.usage ?? new Map<string, number>();
  const abbrev = findAbbreviation(buffer);

  if (abbrev && abbrev.letters.length >= 2) {
    const prefix = buffer.slice(0, abbrev.start);
    const lead = prefix.trim().length === 0;
    const candidates = opts.phrases
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => matchesInitials(abbrev.letters, p))
      .map(({ p, i }) => {
        const n = words(p).length;
        const exact = n === abbrev.letters.length ? 1 : 0;
        return { p, score: (usage.get(p) ?? 0) * 10 + exact * 5 - n * 0.2 - i * 0.001 };
      })
      .sort((a, b) => b.score - a.score);
    for (const { p } of candidates) {
      const text = lead ? capitalizeFirst(p) : midSentence(p, opts.vocab);
      push({ label: text, apply: `${prefix}${text} `, kind: 'phrase' });
    }
  }

  const last = /([\p{L}']+)$/u.exec(buffer);
  const before = last?.[1] ? buffer.slice(0, buffer.length - last[1].length) : buffer;
  const prevWord = tokens(before).at(-1) ?? null;

  if (last && last[1]) {
    const partial = last[1];
    const lower = partial.toLowerCase();
    // A typing slip? Offer the likely word first (shown in its own colour) —
    // unless the letters are an abbreviation that already expanded into phrases.
    const expanded = out.some((p) => p.kind === 'phrase');
    if (opts.vocab && !expanded && lower.length >= 3 && !isKnownPrefix(opts.vocab, lower)) {
      for (const c of suggestCorrections(lower, opts.vocab, 3)) push(word(c.word, before, 'correction'));
    }
    // Completions: the person's own words first, then ones that fit after the previous word.
    const list = opts.vocab ? completions(opts.vocab, lower, prevWord, opts.max) : opts.words.filter((w) => w.toLowerCase().startsWith(lower) && w.toLowerCase() !== lower);
    for (const w of list) push(word(w, before, 'word'));
  } else if (opts.vocab && buffer.trim() !== '' && /\s$/.test(buffer) && prevWord) {
    // After a space: what usually comes next.
    for (const w of nextWords(opts.vocab, prevWord, opts.max)) push(word(w, buffer, 'word'));
  }

  // Empty message: the person's most-used phrases as quick replies.
  if (buffer.trim() === '') {
    [...usage.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([p]) => push({ label: p, apply: `${p} `, kind: 'phrase' }));
  }

  return out;
}
