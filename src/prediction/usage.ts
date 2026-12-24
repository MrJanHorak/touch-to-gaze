import { listUsage } from '../storage/db';
import { buildVocabulary, type Vocabulary } from './vocabulary';
import { getDictionary, getSpellings, onDictionaryChange } from './dictionary';
import { currentLanguage } from '../i18n';
import { getContent } from '../i18n/content';

/** In-memory mirror of local phrase usage, used to rank and learn predictions. */
export const phraseUsage = new Map<string, number>();
export const learnedPhrases: string[] = [];
/** Words the person kept by undoing an auto-correction this session (e.g. a name). */
const keptWords = new Set<string>();
let version = 0;

/**
 * What the person has said in the app's language. What they said in another one is kept,
 * and comes back with that language (D-034).
 */
export async function loadUsage(): Promise<void> {
  const lang = currentLanguage();
  try {
    const all = await listUsage();
    if (lang !== currentLanguage()) return; // changed again meanwhile
    phraseUsage.clear();
    learnedPhrases.length = 0;
    const own = knownTexts();
    for (const u of all) {
      // From before messages had a language: English, unless it is one of this language's own phrases.
      const here = u.langs ? u.langs.includes(lang) : lang === 'en' ? true : own.has(u.text);
      if (!here) continue;
      phraseUsage.set(u.text, u.count);
      learnedPhrases.push(u.text);
    }
    version++;
  } catch {
    /* IndexedDB unavailable (private mode): predictions still work from the starter list */
  }
}

function knownTexts(): Set<string> {
  const { boards, phrases, otherAddress } = getContent();
  return new Set([...phrases, ...[...otherAddress.values()].map((o) => o.text), ...boards.flatMap((b) => b.buttons.flatMap((k) => [k.label ?? '', k.vocalization ?? '']))]);
}

export function learnPhrase(text: string): void {
  phraseUsage.set(text, (phraseUsage.get(text) ?? 0) + 1);
  if (!learnedPhrases.includes(text)) learnedPhrases.push(text);
  version++;
}

/** Forget everything learned from the person (storage is cleared separately). */
export function forgetLearned(): void {
  phraseUsage.clear();
  learnedPhrases.length = 0;
  keptWords.clear();
  version++;
}

/** Words the person kept earlier (saved in settings as `myWords`). */
export function loadKeptWords(words: string[]): void {
  for (const w of words) keptWords.add(w.toLowerCase());
  version++;
}

/** The language changed: the starter words are different now. */
export function vocabularyChanged(): void {
  version++;
}

/** Remember a word the person insisted on, so it is not corrected again. */
export function keepWord(word: string): void {
  keptWords.add(word.toLowerCase());
  version++;
}

let cache: { key: string; vocab: Vocabulary } | null = null;
onDictionaryChange(() => {
  version++;
});

/**
 * The person's vocabulary, rebuilt only when something they said (or the boards)
 * changed. `boardTexts` adds words from board buttons, such as names on a family board.
 */
export function getVocabulary(boardTexts: string[] = []): Vocabulary {
  const key = `${version}|${boardTexts.length}|${boardTexts.join('\u0001').length}`;
  if (cache?.key !== key) {
    cache = {
      key,
      vocab: buildVocabulary({ starterWords: getContent().words, phrases: getContent().phrases, learned: phraseUsage, extra: [...boardTexts, ...keptWords], dictionary: getDictionary(), spellings: getSpellings() }),
    };
  }
  return cache.vocab;
}
