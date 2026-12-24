import type { Language, LanguagePack } from './types';

/**
 * Languages and regions on offer. `draft`: written with care but not yet checked by native
 * speakers including a therapist and someone living with ALS/MND; the app says so.
 */
export const LANGUAGES: { code: Language; name: string; draft: boolean; locales: { locale: string; region: string }[] }[] = [
  { code: 'en', name: 'English', draft: false, locales: [{ locale: 'en-US', region: 'English' }] },
  {
    code: 'de',
    name: 'Deutsch',
    draft: true,
    locales: [
      { locale: 'de-DE', region: 'Deutschland' },
      { locale: 'de-AT', region: 'Österreich' },
      { locale: 'de-CH', region: 'Schweiz' },
    ],
  },
  {
    code: 'fr',
    name: 'Français',
    draft: true,
    locales: [
      { locale: 'fr-FR', region: 'France' },
      { locale: 'fr-BE', region: 'Belgique' },
      { locale: 'fr-CH', region: 'Suisse' },
      { locale: 'fr-CA', region: 'Canada' },
    ],
  },
];

export const LOCALES: string[] = LANGUAGES.flatMap((l) => l.locales.map((x) => x.locale));
export const languageOf = (locale: string): (typeof LANGUAGES)[number] => LANGUAGES.find((l) => l.code === locale.slice(0, 2)) ?? LANGUAGES[0]!;

/** The best match for the browser's languages; English if none fits. */
export function localeFor(preferred: readonly string[]): string {
  for (const p of preferred) {
    const exact = LOCALES.find((l) => l.toLowerCase() === p.toLowerCase());
    if (exact) return exact;
    const lang = LANGUAGES.find((l) => l.code === p.slice(0, 2).toLowerCase());
    if (lang) return lang.locales[0]!.locale;
  }
  return 'en-US';
}

/** Packs load only when chosen (English is built in). */
export async function loadPack(code: Language): Promise<LanguagePack | null> {
  if (code === 'de') return (await import('./de')).de;
  if (code === 'fr') return (await import('./fr')).fr;
  return null;
}
