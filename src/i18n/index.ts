/**
 * The app's own text in the person's language (D-030).
 *
 * The English text in the code is the key: `t('Save a backup')` gives the current
 * language's wording, or the English if there is none. A test reads every call and fails
 * if a language misses one. Placeholders are numbered: t('{0} of {1}', done, total).
 *
 * Text defined outside a function (a table of labels) is marked with `msg('…')`, which
 * changes nothing, and translated where it is shown: t(LABELS[x]).
 */

export type Messages = Readonly<Record<string, string>>;

let messages: Messages = {};
let locale = 'en-US';

/** Called when the language changes; the screens are then drawn again. */
export function setMessages(next: Messages, nextLocale: string): void {
  messages = next;
  locale = nextLocale;
  if (typeof document !== 'undefined') document.documentElement.lang = nextLocale;
}

/** The current language and region, e.g. "de-AT", for dates and names of countries. */
export const currentLocale = (): string => locale;
export const currentLanguage = (): string => locale.slice(0, 2);

type Value = string | number | null | undefined;
const fill = (text: string, values: Value[]): string => (values.length ? text.replace(/\{(\d)\}/g, (_, i: string) => String(values[Number(i)] ?? '')) : text);

export function t(text: string, ...values: Value[]): string {
  return fill(messages[text] ?? text, values);
}

/** Singular or plural; {0} is the number. In French, 0 counts as singular. */
export function tn(one: string, many: string, n: number, ...more: Value[]): string {
  return t(n === 1 || (n === 0 && currentLanguage() === 'fr') ? one : many, n, ...more);
}

/** Marks text for translation without translating it yet. */
export const msg = <T extends string>(text: T): T => text;

export const formatDate = (time: number, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string => new Date(time).toLocaleString(locale, options);
