import { currentLocale, msg, t, tn } from '../i18n';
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
  home: msg('Listen'),
  music: msg('My music'),
  remove: msg('Choose a song to remove'),
  radio: msg('Radio'),
  consent: msg('Turn on radio?'),
  styles: msg('What kind of radio?'),
  country: msg('Stations from which country?'),
  favourites: msg('Favourite stations'),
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

  const back = (to: Parameters<typeof goListen>[0]): MenuItem => ({ id: 'back', label: t('◀ Back'), act: () => goListen(to) });
  const station = (s: Station): MenuItem => ({
    id: `st-${s.id}`,
    label: s.name,
    sub: now?.kind === 'station' && now.station.id === s.id ? (state === 'playing' ? t('♪ Playing') : t('Starting…')) : s.about,
    selected: now?.kind === 'station' && now.station.id === s.id,
    act: () => playStation(s),
  });

  const items = ((): MenuItem[] => {
    switch (view) {
      case 'home': {
        const s = now?.kind === 'station' ? now.station : null;
        const kept = !!s && fav.some((x) => x.id === s.id);
        return [
          { id: 'play', label: playing ? t('⏸ Pause') : t('▶ Play'), bg: '#2b4a3c', disabled: !now && !tracks.length && !(fav.length && settings.radioConsent), act: togglePlay },
          { id: 'next', label: t('⏭ Next'), disabled: now?.kind === 'station' ? !fav.length : !tracks.length, act: () => void playNext() },
          { id: 'quieter', label: t('− Quieter'), sub: t('Volume {0}', Math.round(settings.mediaVolume * 10)), disabled: settings.mediaVolume <= 0.1, act: () => changeVolume(-0.1) },
          { id: 'louder', label: t('＋ Louder'), sub: t('Volume {0}', Math.round(settings.mediaVolume * 10)), disabled: settings.mediaVolume >= 1, act: () => changeVolume(0.1) },
          { id: 'music', label: t('♪ My music'), sub: tracks.length ? tn('{0} song', '{0} songs', tracks.length) : t('A helper can add songs'), act: () => goListen('music') },
          { id: 'radio', label: t('📻 Radio'), sub: settings.radioConsent ? t('Uses the internet') : t('Off'), act: openRadio },
          { id: 'favourites', label: t('★ Favourites'), sub: tn('{0} station', '{0} stations', fav.length), disabled: !fav.length || !settings.radioConsent, act: () => goListen('favourites') },
          { id: 'keep', label: kept ? t('★ Remove favourite') : t('☆ Keep this station'), disabled: !s, act: () => s && toggleFavourite(s) },
        ];
      }
      case 'music':
        return [
          back('home'),
          // Browsers open a file picker only from a real tap or click, so this one is for a helper.
          { id: 'add', label: t('＋ Add songs'), sub: t('For a helper to choose files'), act: () => picker.current?.click() },
          ...tracks.map((x) => ({ id: `tr-${x.id}`, label: x.title, sub: now?.kind === 'track' && now.id === x.id ? t('♪ Playing') : undefined, selected: now?.kind === 'track' && now.id === x.id, act: () => void playTrack(x.id) })),
          ...(tracks.length ? [{ id: 'remove', label: t('Remove a song…'), act: () => goListen('remove') }] : []),
        ];
      case 'remove':
        return [back('music'), ...tracks.map((x) => ({ id: `rm-${x.id}`, label: x.title, sub: t('Remove'), bg: '#4a2a2a', act: () => void removeTrack(x.id) }))];
      case 'consent':
        return [
          { id: 'no', label: t('Not now'), act: () => goListen('home') },
          { id: 'allow', label: t('✓ Turn on radio'), bg: '#2b4a3c', act: allowRadio },
        ];
      case 'radio':
        return [
          back('home'),
          { id: 'popular', label: t('Popular stations'), sub: countryName(country, currentLocale()), act: () => void searchRadio({ kind: 'popular' }, t('Popular in {0}', countryName(country, currentLocale()))) },
          { id: 'styles', label: t('By style…'), sub: t('Classical, jazz, news…'), act: () => goListen('styles') },
          { id: 'name', label: t('Find by name'), sub: typed ? `“${typed.slice(0, 30)}”` : t('Type a name first'), disabled: !typed, act: () => void searchRadio({ kind: 'name', name: typed.slice(0, 60) }, t('Named “{0}”', typed.slice(0, 30))) },
          { id: 'country', label: t('Country…'), sub: countryName(country, currentLocale()), act: () => goListen('country') },
          { id: 'off', label: t('Turn radio off'), act: turnRadioOff },
        ];
      case 'styles':
        return [back('radio'), ...RADIO_STYLES.map((s) => ({ id: `style-${s.tag}`, label: s.label, act: () => void searchRadio({ kind: 'tag', tag: s.tag }, `${s.label}, ${countryName(country, currentLocale())}`) }))];
      case 'country':
        return [back('radio'), ...[...new Set([country, ...RADIO_COUNTRIES])].map((c) => ({ id: `c-${c}`, label: countryName(c, currentLocale()), selected: c === country, act: () => chooseCountry(c) }))];
      case 'stations':
        return [back('radio'), ...found.stations.map(station)];
      case 'favourites':
        return [back('home'), ...fav.map(station)];
    }
  })();

  const heading = view === 'stations' ? found.title : t(HEADINGS[view]);
  const line =
    view === 'consent'
      ? t('Radio needs the internet. The station directory (Radio Browser) sees what you search for, and a station sees that you are listening. Both see this device’s internet address. Your messages are not sent; “Find by name” sends only the name you typed.')
      : view === 'stations' && found.status !== 'done'
        ? found.status === 'searching'
          ? t('Looking for stations…')
          : t('The station directory is not answering. Check the internet, or try again later.')
        : view === 'stations' && !found.stations.length
          ? t('No stations found. Try another style or country.')
          : now
            ? `${state === 'playing' ? '♪' : state === 'loading' ? t('Starting:') : t('Paused:')} ${now.title}`
            : view === 'home'
              ? t('Music goes quiet while you speak.')
              : '';

  return (
    <section aria-label={t('Listen')} className="flex min-h-0 flex-col gap-2">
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
