import type { Language, LanguageAbout, LanguagePack } from './types';

/*
 * Every folder here is a language; adding one needs no change in this file
 * (docs/ADDING-A-LANGUAGE.md).
 */
const abouts = import.meta.glob<LanguageAbout>('./*/about.json', { eager: true, import: 'default' });
const packs = import.meta.glob<LanguagePack>('./*/index.ts', { import: 'default' });
const words = import.meta.glob<string[][]>('./*/words.json', { import: 'default' });

export interface LanguageChoice {
  code: Language;
  name: string;
  draft: boolean;
  locales: { locale: string; region: string }[];
}

/** Languages and regions on offer: English, then the others by name. */
export const LANGUAGES: LanguageChoice[] = [
  { code: 'en', name: 'English', draft: false, locales: [{ locale: 'en-US', region: 'English' }] },
  ...Object.entries(abouts)
    .map(([path, a]) => ({ code: path.slice(2, 4), name: a.name, draft: a.draft, locales: Object.entries(a.regions).map(([locale, region]) => ({ locale, region })) }))
    .sort((a, b) => a.name.localeCompare(b.name)),
];

/** What the offline voice engine calls a language, or null if it has no voice for it. */
export const voiceLanguage = (code: Language): string | null => (code === 'en' ? 'english' : (abouts[`./${code}/about.json`]?.voice ?? null));

export const LOCALES: string[] = LANGUAGES.flatMap((l) => l.locales.map((x) => x.locale));
export const languageOf = (locale: string): LanguageChoice => LANGUAGES.find((l) => l.code === locale.slice(0, 2)) ?? LANGUAGES[0]!;

/** The best match for the browser's languages; English if none fits. */
export function localeFor(preferred: readonly string[]): string {
  for (const p of preferred) {
    const exact = LOCALES.find((l) => l.toLowerCase() === p.toLowerCase());
    if (exact) return exact;
    const lang = LANGUAGES.find((l) => l.code === p.slice(0, 2).toLowerCase());
    // Spanish from anywhere in the Americas (es-CO, es-419) is closer to Mexico's than to Spain's.
    if (lang?.code === 'es' && p.length > 2) return 'es-MX';
    if (lang) return lang.locales[0]!.locale;
  }
  return 'en-US';
}

/** Packs load only when chosen (English is built in). */
export async function loadPack(code: Language): Promise<LanguagePack | null> {
  return (await packs[`./${code}/index.ts`]?.()) ?? null;
}

/** The ranked word lists for spelling help; none yet → an empty list, and nothing is auto-corrected. */
export async function loadWords(code: Language): Promise<string[][]> {
  return (await words[`./${code}/words.json`]?.()) ?? [];
}
