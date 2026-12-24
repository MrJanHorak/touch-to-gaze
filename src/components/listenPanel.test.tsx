import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { input } from '../input/InputManager';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { chooseLanguage } from '../state/language';
import { bootListen, goListen, type ListenView } from '../state/listen';
import { getApp } from '../state/store';
import * as store from '../storage/db';
import { expectNoTraps, reachableBySwitch } from '../test/noTraps';
import { render } from '../test/render';
import { DEFAULT_SETTINGS } from '../types/settings';
import { INPUT_MODES } from '../types/input';
import { Workspace } from './Workspace';

// jsdom's Blob is lost by the simulated IndexedDB; Node's is kept, like a real browser's.
await vi.hoisted(async () => {
  globalThis.Blob = (await import('node:buffer')).Blob as unknown as typeof Blob;
});

let r: ReturnType<typeof render>;
const pick = async (...ids: string[]) => {
  for (const id of ids) {
    expect(input.registry.isLive(id), `${id} should be selectable`).toBe(true);
    await act(async () => {
      input.activate(id, 'dwell');
      await new Promise((ok) => setTimeout(ok, 5));
    });
  }
};
/** Storage takes a moment, longer on a busy machine: wait for the result, not for a time. */
const eventually = (check: () => void) => act(async () => void (await vi.waitFor(check, { timeout: 3000 })));
const stations = Array.from({ length: 9 }, (_, i) => ({ stationuuid: `u${i}`, name: `Station ${i}`, url_resolved: `https://s${i}/live`, hls: 0, lastcheckok: 1 }));
const get = vi.fn(async () => new Response(JSON.stringify(stations)));

beforeEach(async () => {
  vi.stubGlobal('fetch', get);
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue();
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockReturnValue();
  get.mockClear();
  const d = await store.db();
  await d.clear('tracks');
  await store.addTracks(Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, title: `Song ${i}`, addedAt: i, blob: new Blob(['x']) })));
  getApp().set({ boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])), boardStack: ['ttg-daily-care'], settings: DEFAULT_SETTINGS, utterance: 'hello', bankOpen: false });
  await bootListen();
  r = render(<Workspace />);
});
afterEach(() => {
  act(() => goListen('home'));
  act(() => getApp().set({ listen: { ...getApp().listen, open: false, now: null, state: 'stopped' }, bankOpen: false }));
  r.unmount();
  vi.unstubAllGlobals();
});

describe('Listen', () => {
  it('opens in the keyboard’s place; the board, message and Pause stay', async () => {
    await pick('side-listen');
    expect(input.registry.isLive('key-a')).toBe(false);
    for (const id of ['cell-0-2', 'u-speak', 'side-snooze', 'side-settings']) expect(input.registry.isLive(id)).toBe(true);
    expect(getApp().utterance).toBe('hello');
    await pick('side-listen');
    expect(input.registry.isLive('key-a')).toBe(true);
  });

  it('nothing goes to the internet before the person says yes, or after they turn it off', async () => {
    await pick('side-listen', 'li-radio');
    expect(r.el.textContent).toMatch(/internet address/);
    await pick('li-no', 'li-radio');
    expect(get).not.toHaveBeenCalled();
    await pick('li-allow', 'li-popular');
    expect(get).toHaveBeenCalledOnce();
    expect(JSON.stringify(get.mock.calls)).not.toContain('hello'); // what is being written stays private
    await pick('li-st-u1');
    await eventually(() => expect(getApp().listen.now?.title).toBe('Station 1'));
    await pick('li-back', 'li-off', 'li-radio');
    expect(getApp().listen.now).toBeNull();
    expect(input.registry.isLive('li-allow')).toBe(true);
    expect(get).toHaveBeenCalledOnce();
  });

  it('follows the app’s language; a country the person chose is remembered for that language', async () => {
    act(() => getApp().updateSettings({ radioConsent: true, podcastConsent: true }));
    const last = () => String((get.mock.calls.at(-1) as unknown[])[0]);
    await pick('side-listen', 'li-radio', 'li-popular');
    expect(last()).toContain('countrycode=US');
    await act(async () => void (await chooseLanguage({ locale: 'de-AT' })));
    expect(getApp().listen.view).toBe('home'); // the old list is gone
    await pick('li-radio', 'li-popular');
    expect(last()).toContain('countrycode=AT');
    await pick('li-back', 'li-back', 'li-podcasts', 'li-pod-popular');
    expect(last()).toContain('/at/rss/');
    await pick('li-back', 'li-pod-country', 'li-more', 'li-c-DE');
    expect(getApp().settings.mediaCountries).toEqual({ de: 'DE' });
    await act(async () => void (await chooseLanguage({ locale: 'en-US' })));
    await pick('li-radio', 'li-popular');
    expect(last()).toContain('countrycode=US');
  });

  it('keeps a favourite station, and Next goes through the favourites', async () => {
    getApp().updateSettings({ radioConsent: true });
    await pick('side-listen', 'li-radio', 'li-popular', 'li-st-u0', 'li-back', 'li-back', 'li-keep');
    await pick('li-radio', 'li-popular', 'li-st-u2', 'li-back', 'li-back', 'li-keep');
    expect(getApp().settings.radioFavourites.map((s) => s.name)).toEqual(['Station 0', 'Station 2']);
    await pick('li-next');
    await eventually(() => expect(getApp().listen.now?.title).toBe('Station 0'));
  });

  it('plays the person’s songs in order, and removing one steps back to the list', async () => {
    await pick('side-listen', 'li-play');
    await eventually(() => expect(getApp().listen.now?.title).toBe('Song 0'));
    await pick('li-next');
    await eventually(() => expect(getApp().listen.now?.title).toBe('Song 1'));
    await pick('li-music', 'li-more', 'li-remove', 'li-rm-t0');
    expect(getApp().listen.view).toBe('music');
    await eventually(() => expect(getApp().listen.tracks.map((t) => t.id)).not.toContain('t0'));
  });

  it('pauses for recording the person’s voice', async () => {
    await pick('side-listen', 'li-play');
    act(() => getApp().set({ bankOpen: true }));
    await eventually(() => expect(getApp().listen.state).toBe('paused'));
  });

  it('podcasts: asks first, follows a show, and goes on where the person stopped', async () => {
    const ep = (i: number) => ({ wrapperType: 'podcastEpisode', trackId: i, trackName: `Episode ${i}`, episodeUrl: `https://p/${i}.mp3`, releaseDate: new Date(2026, 0, i).toISOString(), trackTimeMillis: 1_800_000 });
    const answer = (url: unknown) => new Response(JSON.stringify(String(url).includes('lookup') ? { results: [ep(1), ep(2), ep(3)] } : { results: [{ collectionId: 9, collectionName: 'Stories', artistName: 'X' }] }));
    get.mockImplementation((async (url: unknown) => answer(url)) as never);
    await pick('side-listen', 'li-podcasts');
    expect(r.el.textContent).toMatch(/internet address/);
    expect(get).not.toHaveBeenCalled();
    await pick('li-allow', 'li-pod-popular', 'li-sh-9', 'li-follow', 'li-ep-1');
    expect(getApp().settings.podcastShows).toEqual([{ id: '9', name: 'Stories', by: 'X' }]);
    expect(getApp().listen.now?.title).toBe('Episode 1');
    const el = vi.mocked(HTMLMediaElement.prototype.play).mock.contexts.at(-1) as HTMLAudioElement;
    const hear = (seconds: number) => {
      Object.defineProperty(el, 'currentTime', { value: seconds, configurable: true, writable: true });
      act(() => void el.dispatchEvent(new Event('timeupdate')));
    };
    hear(700);
    expect(getApp().settings.podcastPlaces[0]).toMatchObject({ seconds: 700, done: false, episode: { id: '1' } });
    // Another one, then back to the first: both places are kept.
    await pick('li-ep-2');
    hear(60);
    await pick('li-back', 'li-back', 'li-followed', 'li-sh-9', 'li-ep-1');
    expect(getApp().settings.podcastPlaces.map((p) => [p.episode.id, p.seconds])).toEqual(expect.arrayContaining([['1', 700], ['2', 60]]));
    // At the end, the next one not yet finished, then the newest, then it stops.
    const end = () => act(() => void el.dispatchEvent(new Event('ended')));
    end();
    expect(getApp().listen.now?.title).toBe('Episode 2');
    end();
    expect(getApp().listen.now?.title).toBe('Episode 3');
    end();
    expect(getApp().listen.now).toBeNull();
    await pick('li-back', 'li-back', 'li-pod-off');
    expect(getApp().settings).toMatchObject({ podcastConsent: false });
    expect(getApp().settings.podcastShows).toHaveLength(1);
    get.mockImplementation(async () => new Response(JSON.stringify(stations)));
  });

  it('says so when the directory is not answering', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    getApp().updateSettings({ radioConsent: true });
    get.mockRejectedValueOnce(new TypeError('x')).mockRejectedValueOnce(new TypeError('x'));
    await pick('side-listen', 'li-radio', 'li-popular');
    expect(r.el.textContent).toMatch(/not answering/);
    expect(input.registry.isLive('li-back')).toBe(true);
  });

  const views: ListenView[] = ['home', 'music', 'remove', 'consent', 'radio', 'styles', 'country', 'stations', 'favourites', 'podConsent', 'podcasts', 'topics', 'podCountry', 'shows', 'followed', 'episodes'];
  for (const inputMode of INPUT_MODES) {
    it(`no touch-only traps in ${inputMode} mode`, async () => {
      act(() => getApp().updateSettings({ inputMode, radioConsent: true, radioFavourites: [{ id: 'a', name: 'A', url: 'https://a' }], podcastConsent: true, podcastShows: [{ id: '1', name: 'P' }] }));
      await pick('side-listen');
      for (const v of views) {
        act(() => goListen(v));
        expectNoTraps(r.el);
        expect(reachableBySwitch().has('side-snooze')).toBe(true);
        if (inputMode === 'webcam-gaze') expect(r.el.querySelectorAll('[data-target-id^="li-"]').length).toBeLessThanOrEqual(4);
      }
    });
  }
});
