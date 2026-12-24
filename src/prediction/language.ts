import { currentLanguage } from '../i18n';

/**
 * What typing help needs to know about each language (D-030). English has no accents or
 * joined words to worry about; French and German do.
 */
export interface TypingRules {
  /** Short words that join the next one: j'ai, l'eau. */
  elision: RegExp | null;
  /** Long words made of known words are fine: Sauerstoffmaske. */
  compounds: boolean;
  /** Sound-alike letters in abbreviations: "c u t" → can you turn. */
  homophones: Record<string, string[]>;
  /** Frequent slips that no single letter explains. */
  fixes: Record<string, string>;
}

const EN: TypingRules = {
  elision: null,
  compounds: false,
  homophones: { you: ['u'], your: ['u'], are: ['r'], why: ['y'], see: ['c'], be: ['b'], to: ['2'], too: ['2'], for: ['4'], okay: ['k'], i: ['i'] },
  fixes: {},
};
const DE: TypingRules = { elision: null, compounds: true, homophones: {}, fixes: {} };
const FR: TypingRules = {
  elision: /^(c|d|j|l|m|n|s|t|qu|jusqu|lorsqu|puisqu|quoiqu)'(?=\p{L})/u,
  compounds: false,
  homophones: {},
  // Apostrophes are easily left out, and are a separate key.
  fixes: { jai: "j'ai", cest: "c'est", jaime: "j'aime", jaimerais: "j'aimerais", quil: "qu'il", daccord: "d'accord", aujourdhui: "aujourd'hui", nest: "n'est", cetait: "c'était", quest: "qu'est", sil: "s'il", taime: "t'aime", javais: "j'avais", larret: "l'arrêt" },
};
export const typingRules = (): TypingRules => ({ en: EN, de: DE, fr: FR })[currentLanguage()] ?? EN;

/** Without accents: é → e, ß → ss, œ → oe. */
export const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
/** The other usual German way: ä → ae. */
export const foldUmlaut = (s: string): string => fold(s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'));
