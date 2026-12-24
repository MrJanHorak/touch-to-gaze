import { countryFromLanguage } from './radio';

/* Where radio and podcasts start when the person has not chosen a country (D-041). Pure. */

/** Countries where many stations speak another language than this one: ask for this one first. */
const MIXED: Record<string, readonly string[]> = { de: ['CH'], fr: ['CH', 'BE', 'CA'], es: ['US'] };
/** What the radio directory calls the languages. */
const DIRECTORY_NAMES: Record<string, string> = { de: 'german', fr: 'french', es: 'spanish' };
/** Apple's charts can't be asked for a language, so these start with a country that speaks it. */
const PODCASTS_FROM: Record<string, string> = { 'fr-CH': 'FR', 'fr-BE': 'FR', 'fr-CA': 'FR', 'es-US': 'MX' };

/** `locale`: the app's language and region. `browser`: the browser's languages. */
export function defaultCountry(kind: 'radio' | 'podcasts', locale: string, browser: readonly string[]): string {
  if (kind === 'podcasts' && PODCASTS_FROM[locale]) return PODCASTS_FROM[locale];
  // The app has only one English, so the browser knows better whether that means London or Sydney.
  if (locale.startsWith('en')) return countryFromLanguage([...browser.filter((l) => l.startsWith('en')), locale]);
  return countryFromLanguage([locale, ...browser]);
}

/** The language to ask the radio directory for, or undefined where the country is enough. */
export const stationLanguage = (locale: string, country: string): string | undefined => {
  const language = locale.slice(0, 2);
  return MIXED[language]?.includes(country) ? DIRECTORY_NAMES[language] : undefined;
};
