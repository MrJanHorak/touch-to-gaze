import { t, tn } from '../i18n';
import { countryFromLanguage, findStations, type RadioQuery, type Station } from '../media/radio';
import { MediaPlayer, type PlayState } from '../media/player';
import { addTracks, deleteTrack, getTrack, listTracks, type TrackMeta } from '../storage/db';
import { getApp, useApp } from './store';

/* Listen (R-25, D-028): the person's own music and internet radio, chosen by themselves. */

export type ListenView = 'home' | 'music' | 'remove' | 'radio' | 'consent' | 'styles' | 'country' | 'stations' | 'favourites';
export type NowPlaying = { kind: 'track'; id: string; title: string } | { kind: 'station'; station: Station; title: string };

export interface ListenState {
  open: boolean;
  view: ListenView;
  now: NowPlaying | null;
  state: PlayState;
  tracks: TrackMeta[];
  /** Radio search: what is shown, or why nothing is. */
  found: { title: string; status: 'searching' | 'done' | 'failed'; stations: Station[] };
}

export const MAX_FAVOURITES = 40;

const listen = () => getApp().listen;
const patch = (p: Partial<ListenState>): void => getApp().set({ listen: { ...listen(), ...p } });
const notice = (text: string): void => getApp().set({ notice: text });

const player = new MediaPlayer({
  onState: (state) => patch(state === 'stopped' ? { state, now: null } : { state }),
  onProblem: (p) =>
    notice(p === 'blocked' ? t('The browser needs one tap on the screen before it can play sound. Ask a helper, then choose Play again.') : navigator.onLine === false ? t('There is no internet right now. Your own music still works.') : t('That is not playing right now. Please try another.')),
  onEnded: () => void playNext(),
});

/* ───────── Opening and closing ───────── */

export function toggleListen(): void {
  patch({ open: !listen().open, view: 'home' });
}
export const closeListen = (): void => patch({ open: false, view: 'home' });
export const goListen = (view: ListenView): void => patch({ view });

/* ───────── Playing ───────── */

export async function playTrack(id: string): Promise<void> {
  const track = await getTrack(id).catch(() => undefined);
  if (!track) return notice(t('That music file could not be opened.'));
  const url = URL.createObjectURL(track.blob);
  player.play(url, { live: false, revoke: () => URL.revokeObjectURL(url) });
  patch({ now: { kind: 'track', id, title: track.title } });
}

export function playStation(station: Station): void {
  player.play(station.url, { live: true });
  patch({ now: { kind: 'station', station, title: station.name } });
}

export function togglePlay(): void {
  const { state, now, tracks } = listen();
  if (state === 'playing' || state === 'loading') return player.pause();
  if (now) return player.resume();
  const fav = getApp().settings.radioFavourites[0];
  if (tracks[0]) void playTrack(tracks[0].id);
  else if (fav && getApp().settings.radioConsent) playStation(fav);
}
export const stopListening = (): void => player.stop();

/** The next track, or the next favourite when listening to the radio. After the last, the first. */
export async function playNext(step = 1): Promise<void> {
  const { now, tracks } = listen();
  if (now?.kind === 'station') {
    const fav = getApp().settings.radioFavourites;
    if (!fav.length) return;
    const at = fav.findIndex((s) => s.id === now.station.id);
    return playStation(fav[(at + step + fav.length) % fav.length]!);
  }
  if (!tracks.length) return player.stop();
  const at = tracks.findIndex((x) => x.id === now?.id);
  await playTrack(tracks[(at + step + tracks.length) % tracks.length]!.id);
}

export function changeVolume(by: number): void {
  const v = Math.round(Math.max(0.1, Math.min(1, getApp().settings.mediaVolume + by)) * 10) / 10;
  getApp().updateSettings({ mediaVolume: v });
}

/* ───────── The person's own music ───────── */

export async function addMusic(files: File[]): Promise<void> {
  const audio = files.filter((f) => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|oga|opus|flac|wav)$/i.test(f.name));
  if (!audio.length) return notice(t('Those are not music files this app can play.'));
  try {
    await addTracks(
      audio.map((f, i) => ({
        id: `t${Date.now().toString(36)}-${i}`,
        title: f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim().slice(0, 80) || t('Music'),
        addedAt: Date.now() + i,
        blob: f,
      })),
    );
    await loadTracks();
    notice(tn('{0} song added.', '{0} songs added.', audio.length));
  } catch (err) {
    console.warn('[listen] could not save music', err);
    notice(t('The music could not be saved. This device may be out of space.'));
  }
}

export async function removeTrack(id: string): Promise<void> {
  const { now, tracks } = listen();
  if (now?.kind === 'track' && now.id === id) player.stop();
  // Back to the list: a gaze still resting here must not remove the song that moves into this place.
  goListen('music');
  try {
    await deleteTrack(id);
    notice(t('“{0}” was removed from the app. The original file is untouched.', tracks.find((x) => x.id === id)?.title ?? t('Song')));
  } catch {
    notice(t('That song could not be removed.'));
  }
  await loadTracks();
}

async function loadTracks(): Promise<void> {
  patch({ tracks: await listTracks().catch(() => []) });
}

/* ───────── Radio ───────── */

export const radioCountry = (): string => getApp().settings.radioCountry ?? countryFromLanguage(navigator.languages ?? [navigator.language]);

/** Nothing goes to the internet before this has been answered with yes. */
export function openRadio(): void {
  goListen(getApp().settings.radioConsent ? 'radio' : 'consent');
}
export function allowRadio(): void {
  getApp().updateSettings({ radioConsent: true, radioConsentAt: Date.now() });
  goListen('radio');
}
export function turnRadioOff(): void {
  if (listen().now?.kind === 'station') player.stop();
  getApp().updateSettings({ radioConsent: false, radioConsentAt: null });
  patch({ view: 'home', found: { title: '', status: 'done', stations: [] } });
  notice(t('Radio is off. Your favourites are kept.'));
}

let search = 0;
export async function searchRadio(q: RadioQuery, title: string): Promise<void> {
  if (!getApp().settings.radioConsent) return openRadio();
  const mine = ++search;
  patch({ view: 'stations', found: { title, status: 'searching', stations: [] } });
  try {
    const stations = await findStations(q, radioCountry());
    if (mine === search) patch({ found: { title, status: 'done', stations } });
  } catch (err) {
    console.warn('[listen] radio directory', err);
    if (mine === search) patch({ found: { title, status: 'failed', stations: [] } });
  }
}

export function chooseCountry(code: string): void {
  getApp().updateSettings({ radioCountry: code });
  goListen('radio');
}

export function toggleFavourite(s: Station): void {
  const { settings, updateSettings } = getApp();
  const has = settings.radioFavourites.some((x) => x.id === s.id);
  updateSettings({ radioFavourites: has ? settings.radioFavourites.filter((x) => x.id !== s.id) : [...settings.radioFavourites, s].slice(-MAX_FAVOURITES) });
}

/* ───────── Start-up ───────── */

export async function bootListen(): Promise<void> {
  player.setVolume(getApp().settings.mediaVolume);
  useApp.subscribe((s, prev) => {
    // The person's voice always comes first.
    if (s.speaking !== prev.speaking) player.duck(s.speaking);
    // Never in the background of a recording of the person's voice.
    if ((s.bankOpen && !prev.bankOpen) || (s.voiceStudio && !prev.voiceStudio)) if (s.listen.now) player.pause();
    if (s.settings.mediaVolume !== prev.settings.mediaVolume) player.setVolume(s.settings.mediaVolume);
  });
  await loadTracks();
}
