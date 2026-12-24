import { msg } from '../i18n';
/*
 * Podcasts through Apple's public directory (free, no account; D-032). Searching, charts and
 * episode lists all come from this one address, so no other host has to be allowed; the
 * sound itself comes from the podcast's own host, like a radio station's.
 * Pure: builds addresses and checks answers. Only used after the person has said yes.
 */

export interface Show {
  id: string;
  name: string;
  /** Who makes it. */
  by?: string;
}

export interface Episode {
  id: string;
  title: string;
  show: Show;
  /** Always https. */
  url: string;
  /** When it came out (ms), 0 if unknown. */
  at: number;
  /** Length in seconds, 0 if unknown. */
  seconds: number;
}

/** How far the person got; newest first in the list. */
export interface Place {
  episode: Episode;
  seconds: number;
  done: boolean;
}

/** Must also be in the CSP in index.html. */
export const PODCAST_SERVER = 'https://itunes.apple.com';

export type PodcastQuery = { kind: 'popular' } | { kind: 'topic'; genre: number } | { kind: 'name'; name: string };

export const PODCAST_TOPICS = [
  { label: msg('News'), genre: 1489 },
  { label: msg('Comedy'), genre: 1303 },
  { label: msg('History'), genre: 1487 },
  { label: msg('Science'), genre: 1533 },
  { label: msg('Sport'), genre: 1545 },
  { label: msg('People and society'), genre: 1324 },
  { label: msg('Music'), genre: 1310 },
  { label: msg('Film and TV'), genre: 1309 },
  { label: msg('Stories'), genre: 1483 },
  { label: msg('True crime'), genre: 1488 },
  { label: msg('Technology'), genre: 1318 },
  { label: msg('Health'), genre: 1512 },
  { label: msg('Religion and spirituality'), genre: 1314 },
  { label: msg('Hobbies'), genre: 1502 },
  { label: msg('Business'), genre: 1321 },
] as const;

const text = (v: unknown, max: number): string =>
  typeof v === 'string'
    ? v
        .replace(/\p{C}+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max)
    : '';

export function checkedShow(v: unknown): Show | null {
  if (typeof v !== 'object' || v === null) return null;
  const s = v as Record<string, unknown>;
  const name = text(s.name, 80);
  if (typeof s.id !== 'string' || !/^\d{1,15}$/.test(s.id) || !name) return null;
  const by = text(s.by, 60);
  return { id: s.id, name, ...(by ? { by } : {}) };
}

/** An episode with a sound file this app can play, or null. */
export function checkedEpisode(v: unknown): Episode | null {
  if (typeof v !== 'object' || v === null) return null;
  const e = v as Record<string, unknown>;
  const show = checkedShow(e.show);
  const title = text(e.title, 120);
  // Old addresses still say http; nearly all hosts answer on https too, and only that is allowed here.
  const url = typeof e.url === 'string' ? e.url.replace(/^http:\/\//i, 'https://') : '';
  if (!show || !title || typeof e.id !== 'string' || !/^https:\/\/[^\s]+$/i.test(url)) return null;
  const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.round(x) : 0);
  return { id: e.id.slice(0, 80), title, show, url, at: n(e.at), seconds: n(e.seconds) };
}

export function checkedPlace(v: unknown): Place | null {
  if (typeof v !== 'object' || v === null) return null;
  const p = v as Record<string, unknown>;
  const episode = checkedEpisode(p.episode);
  return episode && typeof p.seconds === 'number' && p.seconds >= 0 ? { episode, seconds: p.seconds, done: p.done === true } : null;
}

export function showsPath(q: PodcastQuery, country: string): string {
  const cc = country.toLowerCase();
  if (q.kind === 'name') return `/search?${new URLSearchParams({ media: 'podcast', limit: '50', country, term: q.name }).toString()}`;
  return `/${cc}/rss/toppodcasts/limit=50/${q.kind === 'topic' ? `genre=${q.genre}/` : ''}json`;
}

export const episodesPath = (show: Show, country: string): string => `/lookup?${new URLSearchParams({ id: show.id, entity: 'podcastEpisode', limit: '100', country }).toString()}`;

type Json = Record<string, unknown>;
const at = (v: unknown, ...keys: string[]): unknown => keys.reduce<unknown>((x, k) => (typeof x === 'object' && x !== null ? (x as Json)[k] : undefined), v);
const rows = (v: unknown): unknown[] => (Array.isArray(v) ? v : v ? [v] : []);

/** The directory's answer (a search, or a chart) → podcasts, without repeats. */
export function parseShows(raw: unknown): Show[] {
  const found = [
    ...rows(at(raw, 'results')).map((r) => ({ id: String(at(r, 'collectionId') ?? ''), name: at(r, 'collectionName'), by: at(r, 'artistName') })),
    ...rows(at(raw, 'feed', 'entry')).map((r) => ({ id: String(at(r, 'id', 'attributes', 'im:id') ?? ''), name: at(r, 'im:name', 'label'), by: at(r, 'im:artist', 'label') })),
  ];
  const seen = new Set<string>();
  return found.map(checkedShow).filter((s): s is Show => !!s && !seen.has(s.id) && !!seen.add(s.id));
}

/** Newest first. */
export function parseEpisodes(raw: unknown, show: Show): Episode[] {
  return rows(at(raw, 'results'))
    .filter((r) => at(r, 'wrapperType') === 'podcastEpisode' && at(r, 'episodeContentType') !== 'video')
    .map((r) => checkedEpisode({ id: String(at(r, 'trackId') ?? at(r, 'episodeGuid') ?? ''), title: at(r, 'trackName'), show, url: at(r, 'episodeUrl'), at: Date.parse(String(at(r, 'releaseDate') ?? '')), seconds: Number(at(r, 'trackTimeMillis') ?? 0) / 1000 }))
    .filter((e): e is Episode => !!e && !!e.id)
    .sort((a, b) => b.at - a.at);
}

async function ask(path: string, get: typeof fetch): Promise<unknown> {
  const r = await get(PODCAST_SERVER + path, { signal: AbortSignal.timeout(12_000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(`directory answered ${r.status}`);
  return r.json();
}
export const findShows = async (q: PodcastQuery, country: string, get: typeof fetch = fetch): Promise<Show[]> => parseShows(await ask(showsPath(q, country), get));
export const findEpisodes = async (show: Show, country: string, get: typeof fetch = fetch): Promise<Episode[]> => parseEpisodes(await ask(episodesPath(show, country), get), show);

export const MAX_PLACES = 60;
/** Remember how far the person got. The last half minute (thanks, adverts) counts as finished. */
export function withPlace(places: readonly Place[], episode: Episode, seconds: number, length = episode.seconds): Place[] {
  const done = length > 60 && seconds >= length - 30;
  return [{ episode, seconds: Math.floor(seconds), done }, ...places.filter((p) => p.episode.id !== episode.id)].slice(0, MAX_PLACES);
}
/** Where to start: a few seconds before the last place, so the thread is not lost; finished ones from the beginning. */
export function startAt(places: readonly Place[], id: string): number {
  const p = places.find((x) => x.episode.id === id);
  return p && !p.done && p.seconds > 15 ? p.seconds - 5 : 0;
}
