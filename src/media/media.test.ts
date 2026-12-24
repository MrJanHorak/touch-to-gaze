import { GMAIL_HOSTS } from '../send/gmail';
import { describe, expect, it, vi } from 'vitest';
import { DUCK, MediaPlayer, type PlayProblem, type PlayState } from './player';
import { defaultCountry, stationLanguage } from './country';
import { checkedStation, countryFromLanguage, findStations, parseStations, RADIO_SERVERS, searchPath } from './radio';
import { checkedEpisode, findEpisodes, findShows, parseEpisodes, parseShows, PODCAST_SERVER, showsPath, startAt, withPlace, type Episode } from './podcasts';
import indexHtml from '../../index.html?raw';

/** Enough of an audio element to follow what the player does. `fixed` = iOS, where volume can't change. */
class FakeAudio extends EventTarget {
  preload = '';
  playing = false;
  loads = 0;
  private v = 1;
  private attr: string | null = null;
  refuse: string | null = null;
  currentTime = 0;
  duration = NaN;
  readyState = 0;
  /** The sound file has arrived. */
  arrive(length: number) {
    this.duration = length;
    this.readyState = 4;
    this.dispatchEvent(new Event('loadedmetadata'));
  }
  passTo(time: number) {
    this.currentTime = time;
    this.dispatchEvent(new Event('timeupdate'));
  }
  constructor(private readonly fixed = false) {
    super();
  }
  get volume() {
    return this.v;
  }
  set volume(x: number) {
    if (!this.fixed) this.v = x;
  }
  set src(x: string) {
    this.attr = x;
  }
  getAttribute() {
    return this.attr;
  }
  removeAttribute() {
    this.attr = null;
  }
  load() {
    this.loads++;
  }
  pause() {
    this.playing = false;
  }
  play() {
    if (this.refuse) return Promise.reject(new DOMException('no', this.refuse));
    this.playing = true;
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
  }
}
function setup(fixed = false) {
  const el = new FakeAudio(fixed);
  const states: PlayState[] = [];
  const problems: PlayProblem[] = [];
  const ended = vi.fn();
  const times: number[] = [];
  const p = new MediaPlayer({ onState: (s) => states.push(s), onProblem: (x) => problems.push(x), onEnded: ended, onTime: (x) => times.push(x) }, () => el as unknown as HTMLAudioElement);
  p.setVolume(0.5);
  return { el, p, states, problems, ended, times };
}
const tick = () => new Promise((ok) => setTimeout(ok));

describe('music player', () => {
  it('drops low while the app speaks and comes back', () => {
    const { el, p } = setup();
    p.play('a.mp3', { live: false });
    expect(el.volume).toBe(0.5);
    p.duck(true);
    expect(el.volume).toBeCloseTo(0.5 * DUCK);
    expect(el.playing).toBe(true);
    p.duck(false);
    expect(el.volume).toBe(0.5);
  });

  it('where volume cannot change (iPad), it waits while the app speaks, then goes on', () => {
    const { el, p } = setup(true);
    p.play('a.mp3', { live: false });
    p.duck(true);
    expect(el.playing).toBe(false);
    p.duck(false);
    expect(el.playing).toBe(true);
    // Paused by the person while speaking: must not start again by itself.
    p.duck(true);
    p.pause();
    p.duck(false);
    expect(el.playing).toBe(false);
  });

  it('a paused station stops downloading, and joins again on play', () => {
    const { el, p } = setup();
    p.play('https://x/stream', { live: true });
    p.pause();
    expect(el.getAttribute()).toBeNull();
    p.resume();
    expect(el.getAttribute()).toBe('https://x/stream');
    expect(el.playing).toBe(true);
  });

  it('frees a file when something else plays, and tells when a song ends', () => {
    const { el, p, ended } = setup();
    const revoke = vi.fn();
    p.play('blob:1', { live: false, revoke });
    el.dispatchEvent(new Event('ended'));
    expect(ended).toHaveBeenCalledOnce();
    p.play('blob:2', { live: false });
    expect(revoke).toHaveBeenCalledOnce();
  });

  it('goes on where the person stopped, and never reports a time before that', () => {
    const { el, p, times } = setup();
    p.play('https://x/e.mp3', { live: false, from: 600 });
    el.passTo(0);
    expect(times).toEqual([]); // or the place would be overwritten with 0
    el.arrive(1800);
    expect(el.currentTime).toBe(600);
    el.passTo(601);
    p.seek(30);
    p.seek(-1000);
    p.seek(5000);
    expect(times).toEqual([601, 631, 0, 1799]);
    // A new one starts at its own place.
    p.play('https://x/f.mp3', { live: false });
    el.currentTime = 0;
    el.arrive(100);
    expect(el.currentTime).toBe(0);
  });

  it('says why it cannot play', async () => {
    const a = setup();
    a.el.refuse = 'NotAllowedError';
    a.p.play('a.mp3', { live: false });
    await tick();
    expect(a.problems).toEqual(['blocked']);
    expect(a.states.at(-1)).toBe('paused'); // Play works after a tap
    const b = setup();
    b.p.play('https://x/stream', { live: true });
    b.el.dispatchEvent(new Event('ended'));
    expect(b.problems).toEqual(['unavailable']);
  });

  it('a slow failure of an earlier choice does not stop the new one', async () => {
    const { el, p, problems } = setup();
    el.refuse = 'NotSupportedError';
    p.play('old', { live: false });
    el.refuse = null;
    p.play('new', { live: false });
    await tick();
    expect(problems).toEqual([]);
    expect(el.playing).toBe(true);
  });
});

describe('radio directory', () => {
  const row = (o: object) => ({ stationuuid: 'u1', name: ' ★ Radio  One ★ ', url: 'http://old', url_resolved: 'https://one/stream', hls: 0, lastcheckok: 1, tags: 'jazz,smooth,late night', countrycode: 'US', ...o });

  it('keeps only stations that can play here, once each, with clean names', () => {
    const out = parseStations([
      row({}),
      row({ stationuuid: 'u2', name: 'radio one' }),
      row({ stationuuid: 'u3', name: 'Plain', url_resolved: 'http://two/stream' }),
      row({ stationuuid: 'u4', name: 'Hls', url_resolved: 'https://three/x.m3u8' }),
      row({ stationuuid: 'u5', name: 'Hls2', url_resolved: 'https://four/x', hls: 1 }),
      row({ stationuuid: 'u6', name: 'Script', url_resolved: 'javascript:alert(1)' }),
      null,
    ]);
    expect(out).toEqual([{ id: 'u1', name: 'Radio One', url: 'https://one/stream', about: 'US · jazz · smooth' }]);
    expect(parseStations({ error: 1 })).toEqual([]);
    expect(checkedStation({ id: 'x', name: 'y', url: 'data:audio/wav,1' })).toBeNull();
  });

  it('tries the next copy when one does not answer, without cookies or referrer', async () => {
    const get = vi.fn(async (u: string) => {
      if (u.startsWith(RADIO_SERVERS[0]!)) throw new TypeError('down');
      return new Response(JSON.stringify([row({})]));
    });
    expect(await findStations({ kind: 'tag', tag: 'jazz' }, 'US', undefined, get as unknown as typeof fetch)).toHaveLength(1);
    expect(get).toHaveBeenCalledTimes(2);
    expect((get.mock.calls[0] as unknown[])[1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    await expect(findStations({ kind: 'popular' }, 'US', undefined, (async () => new Response('', { status: 500 })) as typeof fetch)).rejects.toThrow();
  });

  it('starts with the country of the app’s language, whatever the browser speaks', () => {
    const us = ['en-US', 'en'];
    expect(['de-DE', 'de-AT', 'de-CH', 'fr-BE', 'es-ES', 'es-US'].map((l) => defaultCountry('radio', l, us))).toEqual(['DE', 'AT', 'CH', 'BE', 'ES', 'US']);
    // Apple's charts of these countries are mostly in another language.
    expect(['de-CH', 'fr-CH', 'fr-BE', 'fr-CA', 'es-US', 'es-MX'].map((l) => defaultCountry('podcasts', l, us))).toEqual(['CH', 'FR', 'FR', 'FR', 'MX', 'MX']);
    // One English in the app, many in the world.
    expect(defaultCountry('radio', 'en-US', ['en-GB'])).toBe('GB');
    expect(defaultCountry('radio', 'en-US', ['de-DE', 'de'])).toBe('US');
  });

  it('where a country has several languages, stations in the person’s own come first', async () => {
    expect([stationLanguage('fr-CH', 'CH'), stationLanguage('de-CH', 'CH'), stationLanguage('es-US', 'US'), stationLanguage('de-DE', 'DE'), stationLanguage('de-DE', 'US')]).toEqual(['french', 'german', 'spanish', undefined, undefined]);
    const get = vi.fn(async (u: string) => new Response(JSON.stringify(u.includes('language=french') ? [row({ stationuuid: 'f', name: 'Suisse Jazz', url_resolved: 'https://f/x' })] : [row({ stationuuid: 'd', name: 'Swiss Jazz', url_resolved: 'https://d/x' }), row({ stationuuid: 'f', name: 'Suisse Jazz', url_resolved: 'https://f/x' })])));
    const found = await findStations({ kind: 'tag', tag: 'jazz' }, 'CH', 'french', get as unknown as typeof fetch);
    expect(found.map((s) => s.name)).toEqual(['Suisse Jazz', 'Swiss Jazz']);
  });

  it('asks for a country and style, but looks for names everywhere', () => {
    expect(searchPath({ kind: 'tag', tag: 'r&b' }, 'DE')).toMatch(/countrycode=DE.*tag=r%26b/);
    expect(searchPath({ kind: 'name', name: 'BBC' }, 'DE')).not.toContain('countrycode');
    expect(countryFromLanguage(['de', 'de-AT', 'en-US'])).toBe('AT');
    expect(countryFromLanguage(['en'])).toBe('US');
  });

  it('the page may contact the radio and podcast directories, the family’s own email script and nothing else (D-011)', () => {
    const csp = /Content-Security-Policy" content="connect-src ([^"]+)"/.exec(indexHtml)![1]!.split(' ');
    expect(csp).toEqual(["'self'", ...RADIO_SERVERS, PODCAST_SERVER, ...GMAIL_HOSTS]);
  });
});

describe('podcast directory', () => {
  const show = { id: '12', name: 'The Daily', by: 'NYT' };
  const row = (o: object) => ({ wrapperType: 'podcastEpisode', trackId: 5, trackName: 'One', episodeUrl: 'https://a/1.mp3', releaseDate: '2026-12-24T10:45:00Z', trackTimeMillis: 1815000, episodeContentType: 'audio', ...o });

  it('reads a search and a chart alike', () => {
    expect(parseShows({ results: [{ collectionId: 12, collectionName: ' The  Daily ', artistName: 'NYT' }, { collectionId: 12, collectionName: 'Again' }, { collectionName: 'No id' }] })).toEqual([show]);
    const entry = { id: { attributes: { 'im:id': '12' } }, 'im:name': { label: 'The Daily' }, 'im:artist': { label: 'NYT' } };
    expect(parseShows({ feed: { entry: [entry] } })).toEqual([show]);
    expect(parseShows({ feed: { entry } })).toEqual([show]); // a chart of one comes without a list
    for (const bad of [null, 5, {}, { feed: {} }, { results: 'x' }]) expect(parseShows(bad)).toEqual([]);
  });

  it('keeps episodes that can play here, newest first, always over https', () => {
    const list = parseEpisodes({ results: [{ wrapperType: 'track', kind: 'podcast' }, row({ trackId: 1, trackName: 'Old', releaseDate: '2020-01-01T00:00:00Z', episodeUrl: 'http://a/old.mp3' }), row({}), row({ trackId: 6, episodeContentType: 'video' }), row({ trackId: 7, episodeUrl: 'javascript:alert(1)' }), row({ trackId: 8, episodeUrl: undefined })] }, show);
    expect(list.map((e) => [e.title, e.url, e.seconds])).toEqual([
      ['One', 'https://a/1.mp3', 1815],
      ['Old', 'https://a/old.mp3', 1815],
    ]);
    expect(checkedEpisode({ id: 'x', title: 'y', show, url: 'data:audio/wav,1' })).toBeNull();
  });

  it('asks only the one address, without cookies or referrer', async () => {
    const get = vi.fn(async () => new Response(JSON.stringify({ results: [row({})] })));
    await findShows({ kind: 'name', name: 'a & b' }, 'DE', get as unknown as typeof fetch);
    expect(await findEpisodes(show, 'DE', get as unknown as typeof fetch)).toHaveLength(1);
    for (const [url, init] of get.mock.calls as unknown as [string, RequestInit][]) {
      expect(new URL(url).origin).toBe(PODCAST_SERVER);
      expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    }
    expect((get.mock.calls as unknown as [string][])[0]![0]).toContain('term=a+%26+b');
    expect(showsPath({ kind: 'topic', genre: 1487 }, 'DE')).toBe('/de/rss/toppodcasts/limit=50/genre=1487/json');
  });

  it('remembers how far the person got', () => {
    const e = (id: string): Episode => ({ id, title: id, show, url: 'https://a', at: 0, seconds: 1800 });
    let p = withPlace([], e('a'), 700);
    p = withPlace(p, e('b'), 5);
    p = withPlace(p, e('a'), 900);
    expect(p.map((x) => [x.episode.id, x.seconds, x.done])).toEqual([['a', 900, false], ['b', 5, false]]);
    expect(startAt(p, 'a')).toBe(895); // a little earlier, to pick up the thread
    expect(startAt(p, 'b')).toBe(0);
    p = withPlace(p, e('a'), 1780);
    expect(p[0]!.done).toBe(true);
    expect(startAt(p, 'a')).toBe(0);
    expect(withPlace([], { ...e('c'), seconds: 0 }, 900)[0]!.done).toBe(false); // length unknown
  });
});
