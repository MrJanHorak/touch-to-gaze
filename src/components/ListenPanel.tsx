import { currentLocale, formatDate, msg, t, tn } from '../i18n';
import { useRef } from 'react';
import { PODCAST_TOPICS, type Episode, type Show } from '../media/podcasts';
import { countryName, RADIO_COUNTRIES, RADIO_STYLES, type Station } from '../media/radio';
import {
  addMusic,
  allowPodcasts,
  allowRadio,
  changeVolume,
  chooseCountry,
  goListen,
  openPodcasts,
  openRadio,
  openShow,
  playEpisode,
  playNext,
  playStation,
  playTrack,
  mediaCountry,
  removeTrack,
  searchPodcasts,
  searchRadio,
  skip,
  toContinue,
  toggleFavourite,
  toggleFollow,
  togglePlay,
  turnPodcastsOff,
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
  podcasts: msg('Podcasts'),
  podConsent: msg('Turn on podcasts?'),
  topics: msg('Podcasts about what?'),
  podCountry: msg('Podcasts from which country?'),
  followed: msg('Podcasts you follow'),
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
  const country = mediaCountry(['podConsent', 'podcasts', 'topics', 'podCountry', 'shows', 'followed', 'episodes'].includes(view) ? 'podcasts' : 'radio');

  const back = (to: Parameters<typeof goListen>[0]): MenuItem => ({ id: 'back', label: t('◀ Back'), act: () => goListen(to) });
  const station = (s: Station): MenuItem => ({
    id: `st-${s.id}`,
    label: s.name,
    sub: now?.kind === 'station' && now.station.id === s.id ? (state === 'playing' ? t('♪ Playing') : t('Starting…')) : s.about,
    selected: now?.kind === 'station' && now.station.id === s.id,
    act: () => playStation(s),
  });

  const { podcastShows: follows, podcastPlaces: places } = settings;
  const minutes = (s: number) => t('{0} min', Math.max(1, Math.round(s / 60)));
  const show = (from: 'shows' | 'followed') => (s: Show): MenuItem => ({ id: `sh-${s.id}`, label: s.name, sub: s.by, act: () => void openShow(s, from) });
  const episode = (e: Episode): MenuItem => {
    const p = places.find((x) => x.episode.id === e.id);
    const on = now?.kind === 'episode' && now.episode.id === e.id;
    const sub = on ? (state === 'playing' ? t('♪ Playing') : state === 'loading' ? t('Starting…') : t('Paused')) : p?.done ? t('✓ Heard') : p ? t('{0} heard', minutes(p.seconds)) : [e.at ? formatDate(e.at) : '', e.seconds ? minutes(e.seconds) : ''].filter(Boolean).join(' · ');
    return { id: `ep-${e.id}`, label: e.title, sub, selected: on, act: () => playEpisode(e) };
  };
  const go = toContinue();
  const countries = (then: 'radio' | 'podcasts'): MenuItem[] => [...new Set([country, ...RADIO_COUNTRIES])].map((c) => ({ id: `c-${c}`, label: countryName(c, currentLocale()), selected: c === country, act: () => chooseCountry(c, then) }));

  const items = ((): MenuItem[] => {
    switch (view) {
      case 'home': {
        const s = now?.kind === 'station' ? now.station : null;
        const kept = !!s && fav.some((x) => x.id === s.id);
        return [
          { id: 'play', label: playing ? t('⏸ Pause') : t('▶ Play'), bg: '#2b4a3c', disabled: !now && !tracks.length && !(fav.length && settings.radioConsent) && !go, act: togglePlay },
          now?.kind === 'episode' ? { id: 'next', label: t('⏭ 30 seconds'), act: () => skip(30) } : { id: 'next', label: t('⏭ Next'), disabled: now?.kind === 'station' ? !fav.length : !tracks.length, act: () => void playNext() },
          { id: 'quieter', label: t('− Quieter'), sub: t('Volume {0}', Math.round(settings.mediaVolume * 10)), disabled: settings.mediaVolume <= 0.1, act: () => changeVolume(-0.1) },
          { id: 'louder', label: t('＋ Louder'), sub: t('Volume {0}', Math.round(settings.mediaVolume * 10)), disabled: settings.mediaVolume >= 1, act: () => changeVolume(0.1) },
          { id: 'music', label: t('♪ My music'), sub: tracks.length ? tn('{0} song', '{0} songs', tracks.length) : t('A helper can add songs'), act: () => goListen('music') },
          { id: 'radio', label: t('📻 Radio'), sub: settings.radioConsent ? t('Uses the internet') : t('Off'), act: openRadio },
          { id: 'podcasts', label: t('🎙 Podcasts'), sub: settings.podcastConsent ? t('Uses the internet') : t('Off'), act: openPodcasts },
          now?.kind === 'episode' ? { id: 'keep', label: t('⏮ 30 seconds'), sub: t('Go back a little'), act: () => skip(-30) } : { id: 'keep', label: kept ? t('★ Remove favourite') : t('☆ Keep this station'), disabled: !s, act: () => s && toggleFavourite(s) },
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
          { id: 'favourites', label: t('★ Favourites'), sub: tn('{0} station', '{0} stations', fav.length), disabled: !fav.length, act: () => goListen('favourites') },
          { id: 'popular', label: t('Popular stations'), sub: countryName(country, currentLocale()), act: () => void searchRadio({ kind: 'popular' }, t('Popular in {0}', countryName(country, currentLocale()))) },
          { id: 'styles', label: t('By style…'), sub: t('Classical, jazz, news…'), act: () => goListen('styles') },
          { id: 'name', label: t('Find by name'), sub: typed ? `“${typed.slice(0, 30)}”` : t('Type a name first'), disabled: !typed, act: () => void searchRadio({ kind: 'name', name: typed.slice(0, 60) }, t('Named “{0}”', typed.slice(0, 30))) },
          { id: 'country', label: t('Country…'), sub: countryName(country, currentLocale()), act: () => goListen('country') },
          { id: 'off', label: t('Turn radio off'), act: turnRadioOff },
        ];
      case 'styles':
        return [back('radio'), ...RADIO_STYLES.map((s) => ({ id: `style-${s.tag}`, label: t(s.label), act: () => void searchRadio({ kind: 'tag', tag: s.tag }, `${t(s.label)}, ${countryName(country, currentLocale())}`) }))];
      case 'country':
        return [back('radio'), ...countries('radio')];
      case 'stations':
        return [back('radio'), ...found.stations.map(station)];
      case 'favourites':
        return [back('radio'), ...fav.map(station)];
      case 'podConsent':
        return [
          { id: 'no', label: t('Not now'), act: () => goListen('home') },
          { id: 'allow', label: t('✓ Turn on podcasts'), bg: '#2b4a3c', act: allowPodcasts },
        ];
      case 'podcasts':
        return [
          back('home'),
          { id: 'continue', label: t('▶ Continue'), sub: go?.title ?? t('Nothing started yet'), bg: go ? '#2b4a3c' : undefined, disabled: !go, act: () => go && playEpisode(go) },
          { id: 'followed', label: t('★ Podcasts you follow'), sub: String(follows.length), disabled: !follows.length, act: () => goListen('followed') },
          { id: 'pod-popular', label: t('Popular podcasts'), sub: countryName(country, currentLocale()), act: () => void searchPodcasts({ kind: 'popular' }, t('Popular in {0}', countryName(country, currentLocale()))) },
          { id: 'topics', label: t('By topic…'), sub: t('News, history, comedy…'), act: () => goListen('topics') },
          { id: 'pod-name', label: t('Find by name'), sub: typed ? `“${typed.slice(0, 30)}”` : t('Type a name first'), disabled: !typed, act: () => void searchPodcasts({ kind: 'name', name: typed.slice(0, 60) }, t('Named “{0}”', typed.slice(0, 30))) },
          { id: 'pod-country', label: t('Country…'), sub: countryName(country, currentLocale()), act: () => goListen('podCountry') },
          { id: 'pod-off', label: t('Turn podcasts off'), act: turnPodcastsOff },
        ];
      case 'topics':
        return [back('podcasts'), ...PODCAST_TOPICS.map((x) => ({ id: `topic-${x.genre}`, label: t(x.label), act: () => void searchPodcasts({ kind: 'topic', genre: x.genre }, `${t(x.label)}, ${countryName(country, currentLocale())}`) }))];
      case 'podCountry':
        return [back('podcasts'), ...countries('podcasts')];
      case 'shows':
        return [back('podcasts'), ...l.shows.list.map(show('shows'))];
      case 'followed':
        return [back('podcasts'), ...follows.map(show('followed'))];
      case 'episodes': {
        const s = l.episodes.show;
        const has = !!s && follows.some((x) => x.id === s.id);
        return [back(l.episodes.from), { id: 'follow', label: has ? t('★ Stop following') : t('☆ Follow this podcast'), selected: has, disabled: !s, act: () => s && toggleFollow(s) }, ...l.episodes.list.map(episode)];
      }
    }
  })();

  const heading = view === 'stations' ? found.title : view === 'shows' ? l.shows.title : view === 'episodes' ? (l.episodes.show?.name ?? '') : t(HEADINGS[view]);
  const place = now?.kind === 'episode' ? places.find((p) => p.episode.id === now.episode.id) : undefined;
  const looking = view === 'stations' ? found.status : view === 'shows' ? l.shows.status : view === 'episodes' ? l.episodes.status : 'done';
  const line = ((): string => {
    if (view === 'consent') return t('Radio needs the internet. The station directory (Radio Browser) sees what you search for, and a station sees that you are listening. Both see this device’s internet address. Your messages are not sent; “Find by name” sends only the name you typed.');
    if (view === 'podConsent') return t('Podcasts need the internet. Apple’s podcast directory sees what you search for. The makers of a podcast, and the companies that count listeners for them, see what you play. All of them see this device’s internet address. Your messages are not sent; “Find by name” sends only the name you typed.');
    if (looking === 'searching') return view === 'stations' ? t('Looking for stations…') : t('Looking for podcasts…');
    if (looking === 'failed') return view === 'stations' ? t('The station directory is not answering. Check the internet, or try again later.') : t('The podcast directory is not answering. Check the internet, or try again later.');
    if (view === 'stations' && !found.stations.length) return t('No stations found. Try another style or country.');
    if (view === 'shows' && !l.shows.list.length) return t('No podcasts found. Try another topic or name.');
    if (view === 'episodes' && !l.episodes.list.length) return t('This podcast has no episodes that can play here.');
    if (now) return `${state === 'playing' ? '♪' : state === 'loading' ? t('Starting:') : t('Paused:')} ${now.title}${place && now.kind === 'episode' && now.episode.seconds ? ` · ${t('{0} of {1}', Math.round(place.seconds / 60), minutes(now.episode.seconds))}` : ''}`;
    return view === 'home' ? t('Music goes quiet while you speak.') : '';
  })();

  return (
    <section aria-label={t('Listen')} className="flex min-h-0 flex-col gap-2">
      <div className="flex shrink-0 flex-col rounded-2xl bg-panel px-4 py-1.5" role="status" data-rest>
        <span className="text-base text-accent">{heading}</span>
        <span className={view === 'consent' || view === 'podConsent' ? 'text-base leading-snug' : 'truncate text-lg'}>{line || ' '}</span>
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
        <TileMenu name={heading} prefix="li" place={view === 'stations' ? `stations|${found.title}` : view === 'shows' ? `shows|${l.shows.title}` : view === 'episodes' ? `episodes|${l.episodes.show?.id}` : view} items={items} />
      </div>
    </section>
  );
}
