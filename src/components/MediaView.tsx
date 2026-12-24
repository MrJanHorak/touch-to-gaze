import { useEffect, useRef, useState } from 'react';
import { msg, t } from '../i18n';
import { buttonText } from '../obf/validate';
import { pressBoardButton } from '../state/actions';
import { pauseListening } from '../state/listen';
import { cannotPlay, mediaKey, openedMail, type Media } from '../state/mail';
import { goSend, openMedia } from '../state/send';
import { useApp } from '../state/store';
import { Tile } from './Tile';

const WHY = {
  offline: msg('No internet right now. It comes by itself when the internet is back.'),
  failed: msg('This could not be loaded. It can be seen in Gmail.'),
  format: msg('This device can’t show this kind of photo or video. It can be seen in Gmail.'),
} as const;

/**
 * One photo or video as large as possible (D-039, D-040). It takes the place of the board and the
 * keyboard, so Help moves into the row below; the message bar, Pause and the side tiles stay as they are (R-27).
 */
export function MediaView() {
  const mail = useApp((s) => openedMail(s.mail));
  const at = useApp((s) => s.mail.mediaAt);
  const all = useApp((s) => s.mail.media);
  // From the home board, or from the care board if the person's own board has none.
  const home = useApp((s) => [s.boards[s.settings.rootBoardId], ...Object.values(s.boards)].find((b) => b?.buttons.some((x) => x.id === 'help')));
  const help = home?.buttons.find((b) => b.id === 'help');
  const speaking = useApp((s) => s.speaking);
  const volume = useApp((s) => s.settings.volume);
  const set = useApp((s) => s.set);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const count = mail?.media.length ?? 0;
  const ref = mail?.media[at];
  const item: Media = (mail && ref && all[mediaKey(mail.id, ref.i)]) || { state: 'loading' };
  const url = item.state === 'ready' ? item.url : null;
  const hasVideo = !!mail?.media.some((m) => m.kind === 'video');
  const name = mail?.from.name ?? '';
  const label = ref?.kind === 'video' ? t('Video {0} of {1} from {2}', at + 1, count, name) : t('Photo {0} of {1} from {2}', at + 1, count, name);

  // The person's voice always comes first.
  useEffect(() => {
    if (video.current) video.current.volume = speaking ? volume * 0.15 : volume;
  }, [speaking, volume, url]);
  useEffect(() => setPlaying(false), [url]);

  const toggle = async () => {
    const v = video.current;
    if (!v) return;
    if (!v.paused) return v.pause();
    pauseListening();
    try {
      await v.play();
    } catch (err) {
      // Stopped again before it began is not a problem.
      if (err instanceof DOMException && err.name === 'NotAllowedError') set({ notice: t('The browser needs one tap on the screen before it can play sound. Ask a helper, then choose Play again.') });
    }
  };
  const unplayable = () => mail && ref && cannotPlay(mail.id, ref.i);

  const G = { group: 'media', groupOrder: 300 } as const;
  const tile = 'min-w-0 flex-1 basis-0 text-[clamp(1.1rem,1.7vw,1.6rem)]';
  return (
    <section aria-label={label} className="row-span-2 flex min-h-0 flex-col gap-2">
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-panel" data-rest>
        {url && ref?.kind === 'video' ? (
          <video
            key={url}
            ref={video}
            src={url}
            aria-label={label}
            playsInline
            preload="auto"
            className="h-full w-full object-contain"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={unplayable}
            // Sound without a picture: the device lacks what is needed for this kind of video.
            onLoadedMetadata={(e) => e.currentTarget.videoWidth === 0 && unplayable()}
          />
        ) : url ? (
          <img src={url} alt={label} className="h-full w-full object-contain" />
        ) : (
          <p className="max-w-2xl px-8 text-center text-2xl text-muted" role="status">
            {item.state === 'loading' ? (ref?.kind === 'video' ? t('The video is coming… {0}%', Math.round((item.done ?? 0) * 100)) : t('The photo is coming…')) : item.state !== 'ready' && t(WHY[item.state])}
          </p>
        )}
        <span className="absolute left-3 top-2 rounded-lg bg-ink/80 px-3 py-1 text-base text-muted" aria-hidden>
          {name}
          {count > 1 && ` · ${t('{0} of {1}', at + 1, count)}`}
        </span>
      </div>
      {/* The same places for every photo and video of an email. */}
      <div className="flex h-[17vh] min-h-24 shrink-0 gap-2">
        <Tile id="md-back" label={t('◀ Back')} {...G} order={0} onActivate={() => goSend('mail')} className={tile} />
        {help && home && <Tile id="md-help" label={help.label ?? buttonText(help)} {...G} order={1} onActivate={() => pressBoardButton(home, help)} className={tile} bg="#5a2a2a" />}
        {count > 1 && (
          <>
            <Tile id="md-prev" label={t('◂ Before')} {...G} order={2} disabled={at === 0} onActivate={() => openMedia(at - 1)} className={tile} />
            <Tile id="md-next" label={t('Next ▸')} {...G} order={3} disabled={at >= count - 1} onActivate={() => openMedia(at + 1)} className={tile} />
          </>
        )}
        {hasVideo && <Tile id="md-play" label={playing ? t('⏸ Pause') : t('▶ Play')} {...G} order={4} disabled={!url || ref?.kind !== 'video'} onActivate={() => void toggle()} className={tile} bg="#2b4a3c" />}
      </div>
    </section>
  );
}
