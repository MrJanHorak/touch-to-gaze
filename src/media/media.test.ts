import { describe, expect, it, vi } from 'vitest';
import { DUCK, MediaPlayer, type PlayProblem, type PlayState } from './player';
import { checkedStation, countryFromLanguage, findStations, parseStations, RADIO_SERVERS, searchPath } from './radio';
import indexHtml from '../../index.html?raw';

/** Enough of an audio element to follow what the player does. `fixed` = iOS, where volume can't change. */
class FakeAudio extends EventTarget {
  preload = '';
  playing = false;
  loads = 0;
  private v = 1;
  private attr: string | null = null;
  refuse: string | null = null;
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
  const p = new MediaPlayer({ onState: (s) => states.push(s), onProblem: (x) => problems.push(x), onEnded: ended }, () => el as unknown as HTMLAudioElement);
  p.setVolume(0.5);
  return { el, p, states, problems, ended };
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
    expect(await findStations({ kind: 'tag', tag: 'jazz' }, 'US', get as unknown as typeof fetch)).toHaveLength(1);
    expect(get).toHaveBeenCalledTimes(2);
    expect((get.mock.calls[0] as unknown[])[1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    await expect(findStations({ kind: 'popular' }, 'US', (async () => new Response('', { status: 500 })) as typeof fetch)).rejects.toThrow();
  });

  it('asks for a country and style, but looks for names everywhere', () => {
    expect(searchPath({ kind: 'tag', tag: 'r&b' }, 'DE')).toMatch(/countrycode=DE.*tag=r%26b/);
    expect(searchPath({ kind: 'name', name: 'BBC' }, 'DE')).not.toContain('countrycode');
    expect(countryFromLanguage(['de', 'de-AT', 'en-US'])).toBe('AT');
    expect(countryFromLanguage(['en'])).toBe('US');
  });

  it('the page may contact the radio directory and nothing else (D-011)', () => {
    const csp = /Content-Security-Policy" content="connect-src ([^"]+)"/.exec(indexHtml)![1]!.split(' ');
    expect(csp).toEqual(["'self'", ...RADIO_SERVERS]);
  });
});
