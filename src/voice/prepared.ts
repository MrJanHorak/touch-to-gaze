/*
 * Phrases prepared ahead of time in the person's offline voice (D-022).
 *
 * Generating speech live can take a moment on an ordinary laptop or tablet. While
 * the app is idle, the phrases the person is most likely to say are generated once
 * and kept on the device, so saying them later is instant (and costs no CPU).
 * These are synthetic: they are never shown or exported as real recordings.
 * Pure helpers only, unit tested.
 */

/** How a phrase is matched: spacing and case don't matter, punctuation does (it changes delivery). */
export function normalizeForPrepare(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Storage key: which voice, and which words. */
export function preparedKey(voiceKey: string, text: string): string {
  return `${voiceKey}\u0001${normalizeForPrepare(text)}`;
}

/** Longest phrase worth preparing (longer messages are rarely repeated exactly). */
export const PREPARE_MAX_CHARS = 120;
/** Cap on prepared phrases per voice (~100 KB each as 24 kHz WAV). */
export const PREPARE_MAX_ITEMS = 400;

export interface PrepareSources {
  /** Board button texts, most important first (current home board before others). */
  boardTexts: string[];
  /** What the person has said, with counts. */
  learned: Map<string, number>;
  /** Starter phrase bank, most useful first. */
  starter: string[];
  /** Texts that already have a real recording (those play the recording instead). */
  recorded: Set<string>;
  /** How many starter phrases to include. */
  starterCount?: number;
}

/**
 * What to prepare, in order: board buttons (no real recording), then the person's
 * own most-used phrases, then the most useful starter phrases. Unique, bounded.
 */
export function prepareQueue(src: PrepareSources, max = PREPARE_MAX_ITEMS): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const recorded = new Set([...src.recorded].map(normalizeForPrepare));
  const add = (t: string) => {
    const n = normalizeForPrepare(t);
    if (!n || n.length > PREPARE_MAX_CHARS || seen.has(n) || recorded.has(n) || out.length >= max) return;
    if (!/\p{L}/u.test(n)) return; // nothing to say
    seen.add(n);
    out.push(t.trim().replace(/\s+/g, ' '));
  };
  src.boardTexts.forEach(add);
  [...src.learned.entries()].sort((a, b) => b[1] - a[1]).forEach(([t]) => add(t));
  src.starter.slice(0, src.starterCount ?? 120).forEach(add);
  return out;
}
