import { useRef } from 'react';
import { countryName, RADIO_COUNTRIES, RADIO_STYLES, type Station } from '../media/radio';
import {
  addMusic,
  allowRadio,
  changeVolume,
  chooseCountry,
  goListen,
  openRadio,
  playNext,
  playStation,
  playTrack,
  radioCountry,
  removeTrack,
  searchRadio,
  toggleFavourite,
  togglePlay,
  turnRadioOff,
} from '../state/listen';
import { useApp } from '../state/store';
import { TileMenu, type MenuItem } from './TileMenu';

const HEADINGS = {
  home: 'Listen',
  music: 'My music',
  remove: 'Choose a song to remove',
  radio: 'Radio',
  consent: 'Turn on radio?',
  styles: 'What kind of radio?',
  country: 'Stations from which country?',
  favourites: 'Favourite stations',
} as const;

/**
 * Listen (D-028), in the keyboard's place: the board, the message and Pause stay where they
 * are, so the person can speak at any moment while music plays.
 */
export function ListenPanel() {
  const l = useApp((s) => s.listen);
  const settings = useApp((s) => s.settings);
  const typed = useApp((s) => s.utterance.trim());
  const picker = useRef<HTMLInputElement>(null);
  const { view, now, state, tracks, found } = l;
  const fav = settings.radioFavourites;
  const playing = state === 'playing' || state === 'loading';
  const country = radioCountry();

  const back = (to: Parameters<typeof goListen>[0]): MenuItem => ({ id: 'back', label: '◀ Back', act: () => goListen(to) });
  const station = (s: Station): MenuItem => ({
    id: `st-${s.id}`,
    label: s.name,
    sub: now?.kind === 'station' && now.station.id === s.id ? (state === 'playing' ? '♪ Playing' : 'Starting…') : s.about,
    selected: now?.kind === 'station' && now.station.id === s.id,
    act: () => playStation(s),
  });

  const items = ((): MenuItem[] => {
    switch (view) {
      case 'home': {
        const s = now?.kind === 'station' ? now.station : null;
        const kept = !!s && fav.some((x) => x.id === s.id);
        return [
          { id: 'play', label: playing ? '⏸ Pause' : '▶ Play', bg: '#2b4a3c', disabled: !now && !tracks.length && !(fav.length && settings.radioConsent), act: togglePlay },
          { id: 'next', label: '⏭ Next', disabled: now?.kind === 'station' ? !fav.length : !tracks.length, act: () => void playNext() },
          { id: 'quieter', label: '− Quieter', sub: `Volume ${Math.round(settings.mediaVolume * 10)}`, disabled: settings.mediaVolume <= 0.1, act: () => changeVolume(-0.1) },
          { id: 'louder', label: '＋ Louder', sub: `Volume ${Math.round(settings.mediaVolume * 10)}`, disabled: settings.mediaVolume >= 1, act: () => changeVolume(0.1) },
          { id: 'music', label: '♪ My music', sub: tracks.length ? `${tracks.length} songs` : 'A helper can add songs', act: () => goListen('music') },
          { id: 'radio', label: '📻 Radio', sub: settings.radioConsent ? 'Uses the internet' : 'Off', act: openRadio },
          { id: 'favourites', label: '★ Favourites', sub: `${fav.length} stations`, disabled: !fav.length || !settings.radioConsent, act: () => goListen('favourites') },
          { id: 'keep', label: kept ? '★ Remove favourite' : '☆ Keep this station', disabled: !s, act: () => s && toggleFavourite(s) },
        ];
      }
      case 'music':
        return [
          back('home'),
          // Browsers open a file picker only from a real tap or click, so this one is for a helper.
          { id: 'add', label: '＋ Add songs', sub: 'For a helper to choose files', act: () => picker.current?.click() },
          ...tracks.map((t) => ({ id: `tr-${t.id}`, label: t.title, sub: now?.kind === 'track' && now.id === t.id ? '♪ Playing' : undefined, selected: now?.kind === 'track' && now.id === t.id, act: () => void playTrack(t.id) })),
          ...(tracks.length ? [{ id: 'remove', label: 'Remove a song…', act: () => goListen('remove') }] : []),
        ];
      case 'remove':
        return [back('music'), ...tracks.map((t) => ({ id: `rm-${t.id}`, label: t.title, sub: 'Remove', bg: '#4a2a2a', act: () => void removeTrack(t.id) }))];
      case 'consent':
        return [
          { id: 'no', label: 'Not now', act: () => goListen('home') },
          { id: 'allow', label: '✓ Turn on radio', bg: '#2b4a3c', act: allowRadio },
        ];
      case 'radio':
        return [
          back('home'),
          { id: 'popular', label: 'Popular stations', sub: countryName(country), act: () => void searchRadio({ kind: 'popular' }, `Popular in ${countryName(country)}`) },
          { id: 'styles', label: 'By style…', sub: 'Classical, jazz, news…', act: () => goListen('styles') },
          { id: 'name', label: 'Find by name', sub: typed ? `“${typed.slice(0, 30)}”` : 'Type a name first', disabled: !typed, act: () => void searchRadio({ kind: 'name', name: typed.slice(0, 60) }, `Named “${typed.slice(0, 30)}”`) },
          { id: 'country', label: 'Country…', sub: countryName(country), act: () => goListen('country') },
          { id: 'off', label: 'Turn radio off', act: turnRadioOff },
        ];
      case 'styles':
        return [back('radio'), ...RADIO_STYLES.map((s) => ({ id: `style-${s.tag}`, label: s.label, act: () => void searchRadio({ kind: 'tag', tag: s.tag }, `${s.label}, ${countryName(country)}`) }))];
      case 'country':
        return [back('radio'), ...[...new Set([country, ...RADIO_COUNTRIES])].map((c) => ({ id: `c-${c}`, label: countryName(c), selected: c === country, act: () => chooseCountry(c) }))];
      case 'stations':
        return [back('radio'), ...found.stations.map(station)];
      case 'favourites':
        return [back('home'), ...fav.map(station)];
    }
  })();

  const heading = view === 'stations' ? found.title : HEADINGS[view];
  const line =
    view === 'consent'
      ? 'Radio needs the internet. The station directory (Radio Browser) sees what you search for, and a station sees that you are listening. Both see this device’s internet address. Your messages are not sent; “Find by name” sends only the name you typed.'
      : view === 'stations' && found.status !== 'done'
        ? found.status === 'searching'
          ? 'Looking for stations…'
          : 'The station directory is not answering. Check the internet, or try again later.'
        : view === 'stations' && !found.stations.length
          ? 'No stations found. Try another style or country.'
          : now
            ? `${state === 'playing' ? '♪' : state === 'loading' ? 'Starting:' : 'Paused:'} ${now.title}`
            : view === 'home'
              ? 'Music goes quiet while you speak.'
              : '';

  return (
    <section aria-label="Listen" className="flex min-h-0 flex-col gap-2">
      <div className="flex shrink-0 flex-col rounded-2xl bg-panel px-4 py-1.5" role="status" data-rest>
        <span className="text-base text-accent">{heading}</span>
        <span className={view === 'consent' ? 'text-base leading-snug' : 'truncate text-lg'}>{line || ' '}</span>
      </div>
      <input
        ref={picker}
        type="file"
        accept="audio/*,.mp3,.m4a,.ogg,.opus,.flac,.wav"
        multiple
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) void addMusic(files);
        }}
      />
      <div className="min-h-0 flex-1">
        <TileMenu name={heading} prefix="li" place={view === 'stations' ? `stations|${found.title}` : view} items={items} />
      </div>
    </section>
  );
}
