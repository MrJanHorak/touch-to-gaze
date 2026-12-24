import { msg } from '../i18n';
/*
 * Internet radio through the Radio Browser directory (community-run, free, no account; D-028).
 * Pure: builds addresses and checks answers. Only used after the person has said yes.
 */

export interface Station {
  id: string;
  name: string;
  /** Always https: anything else is blocked inside the app. */
  url: string;
  /** A few words about it (country, style). */
  about?: string;
}

/** Copies of the directory, tried in turn. Each must also be in the CSP in index.html. */
export const RADIO_SERVERS = ['https://de1.api.radio-browser.info', 'https://fi1.api.radio-browser.info'];

export type RadioQuery = { kind: 'popular' } | { kind: 'tag'; tag: string } | { kind: 'name'; name: string };

export const RADIO_STYLES = [
  { label: msg('Classical'), tag: 'classical' },
  { label: msg('Jazz'), tag: 'jazz' },
  { label: msg('Oldies'), tag: 'oldies' },
  { label: msg('Rock'), tag: 'rock' },
  { label: msg('Country music'), tag: 'country' },
  { label: msg('Pop'), tag: 'pop' },
  { label: msg('Folk'), tag: 'folk' },
  { label: msg('Calm'), tag: 'ambient' },
  { label: msg('News'), tag: 'news' },
  { label: msg('Talk'), tag: 'talk' },
  { label: msg('Sport'), tag: 'sports' },
  { label: msg('Religious'), tag: 'religious' },
] as const;

/** Countries offered as tiles; the device's own is put first. */
export const RADIO_COUNTRIES = ['US', 'GB', 'CA', 'AU', 'IE', 'NZ', 'DE', 'AT', 'CH', 'FR', 'BE', 'NL', 'ES', 'MX', 'AR', 'IT', 'PT', 'BR', 'PL', 'CZ', 'SE', 'NO', 'DK', 'FI', 'IL', 'IN', 'JP', 'KR', 'ZA'] as const;

export const isCountry = (v: unknown): v is string => typeof v === 'string' && /^[A-Z]{2}$/.test(v);

export function countryName(code: string, locale = 'en'): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** The region in the browser's language setting ("en-US" → US). A guess to start from, never a location lookup. */
export function countryFromLanguage(languages: readonly string[]): string {
  for (const l of languages) {
    const c = /-([A-Z]{2})\b/.exec(l)?.[1];
    if (c) return c;
  }
  return 'US';
}

export function searchPath(q: RadioQuery, country: string, language?: string): string {
  const p = new URLSearchParams({ hidebroken: 'true', is_https: 'true', order: 'clickcount', reverse: 'true', limit: '60' });
  // A name is looked for everywhere; styles and favourites of a country only there.
  if (q.kind === 'name') p.set('name', q.name);
  else p.set('countrycode', country);
  if (q.kind === 'tag') p.set('tag', q.tag);
  if (language && q.kind !== 'name') p.set('language', language);
  return `/json/stations/search?${p.toString()}`;
}

const tidyName = (s: string) =>
  s
    // Control characters and decoration some stations put in their names.
    .replace(/[\p{C}\p{So}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);

/** A station with a usable https address and a readable name, or null. */
export function checkedStation(v: unknown): Station | null {
  if (typeof v !== 'object' || v === null) return null;
  const s = v as Record<string, unknown>;
  if (typeof s.id !== 'string' || typeof s.name !== 'string' || typeof s.url !== 'string') return null;
  const name = tidyName(s.name);
  if (!name || !/^https:\/\/[^\s]+$/i.test(s.url)) return null;
  return { id: s.id.slice(0, 80), name, url: s.url, ...(typeof s.about === 'string' && s.about ? { about: s.about.slice(0, 60) } : {}) };
}

/** The directory's answer → stations this app can play, without repeats. */
export function parseStations(raw: unknown): Station[] {
  const out: Station[] = [];
  const seen = new Set<string>();
  for (const r of Array.isArray(raw) ? (raw as Record<string, unknown>[]) : []) {
    // hls streams need extra software in most browsers.
    if (!r || r.hls === 1 || r.lastcheckok === 0) continue;
    const s = checkedStation({
      id: r.stationuuid,
      name: r.name,
      url: typeof r.url_resolved === 'string' && r.url_resolved ? r.url_resolved : r.url,
      about: [r.countrycode, ...(typeof r.tags === 'string' ? r.tags.split(',').slice(0, 2) : [])].filter((x) => typeof x === 'string' && x).join(' · '),
    });
    if (!s || /\.m3u8(\?|$)/i.test(s.url) || seen.has(s.url) || seen.has(s.name.toLowerCase())) continue;
    seen.add(s.url).add(s.name.toLowerCase());
    out.push(s);
  }
  return out;
}

/** Fewer than this in the person's language: the country's other stations are added below. */
const ENOUGH = 8;

/** `language`: stations in it come first (see country.ts). Throws if the directory does not answer. */
export async function findStations(q: RadioQuery, country: string, language?: string, get: typeof fetch = fetch): Promise<Station[]> {
  if (!language || q.kind === 'name') return askStations(searchPath(q, country), get);
  const own = await askStations(searchPath(q, country, language), get);
  if (own.length >= ENOUGH) return own;
  const all = await askStations(searchPath(q, country), get).catch(() => []);
  return [...own, ...all.filter((s) => !own.some((o) => o.id === s.id || o.name === s.name))];
}

/** Ask the directory, trying each copy in turn. Throws if none answers. */
async function askStations(path: string, get: typeof fetch = fetch, timeoutMs = 8000): Promise<Station[]> {
  let last: unknown;
  for (const server of RADIO_SERVERS) {
    try {
      const r = await get(server + path, { signal: AbortSignal.timeout(timeoutMs), credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error(`directory answered ${r.status}`);
      return parseStations(await r.json());
    } catch (err) {
      last = err;
    }
  }
  throw last;
}
