import { msg, t } from '../i18n';
import { buttonText } from '../obf/validate';
import { pressBoardButton } from '../state/actions';
import { openedMail, photoKey, type Photo } from '../state/mail';
import { goSend, openPhoto } from '../state/send';
import { useApp } from '../state/store';
import { Tile } from './Tile';

const WHY: Record<Exclude<Photo['state'], 'ready'>, string> = {
  loading: msg('The photo is coming…'),
  offline: msg('No internet right now. The photo comes by itself when it is back.'),
  failed: msg('This photo could not be loaded. It can be seen in Gmail.'),
  format: msg('This kind of photo can’t be shown here. It can be seen in Gmail.'),
};

/**
 * One photo as large as possible (D-039). It takes the place of the board and the keyboard, so
 * Help moves into the row below; the message bar, Pause and the side tiles stay as they are (R-27).
 */
export function PhotoView() {
  const mail = useApp((s) => openedMail(s.mail));
  const at = useApp((s) => s.mail.photoAt);
  const photos = useApp((s) => s.mail.photos);
  // From the home board, or from the care board if the person's own board has none.
  const home = useApp((s) => [s.boards[s.settings.rootBoardId], ...Object.values(s.boards)].find((b) => b?.buttons.some((x) => x.id === 'help')));
  const help = home?.buttons.find((b) => b.id === 'help');
  const count = mail?.photos.length ?? 0;
  const ref = mail?.photos[at];
  const photo: Photo = (mail && ref && photos[photoKey(mail.id, ref.i)]) || { state: 'loading' };
  const G = { group: 'photo', groupOrder: 300 } as const;
  const tile = 'flex-1 text-[clamp(1.1rem,1.8vw,1.7rem)]';

  return (
    <section aria-label={t('Photo {0} of {1} from {2}', at + 1, count, mail?.from.name ?? '')} className="row-span-2 flex min-h-0 flex-col gap-2">
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-panel" data-rest role="status">
        {photo.state === 'ready' ? (
          <img src={photo.url} alt={t('Photo {0} of {1} from {2}', at + 1, count, mail?.from.name ?? '')} className="h-full w-full object-contain" />
        ) : (
          <p className="max-w-2xl px-8 text-center text-2xl text-muted">{t(WHY[photo.state])}</p>
        )}
        <span className="absolute left-3 top-2 rounded-lg bg-ink/80 px-3 py-1 text-base text-muted" aria-hidden>
          {mail?.from.name}
          {count > 1 && ` · ${t('{0} of {1}', at + 1, count)}`}
        </span>
      </div>
      <div className="flex h-[17vh] min-h-24 shrink-0 gap-2">
        <Tile id="ph-back" label={t('◀ Back')} {...G} order={0} onActivate={() => goSend('mail')} className={tile} />
        {help && home && <Tile id="ph-help" label={help.label ?? buttonText(help)} {...G} order={1} onActivate={() => pressBoardButton(home, help)} className={tile} bg="#5a2a2a" />}
        {count > 1 && (
          <>
            <Tile id="ph-prev" label={t('◂ Photo before')} {...G} order={2} disabled={at === 0} onActivate={() => openPhoto(at - 1)} className={tile} />
            <Tile id="ph-next" label={t('Next photo ▸')} {...G} order={3} disabled={at >= count - 1} onActivate={() => openPhoto(at + 1)} className={tile} />
          </>
        )}
      </div>
    </section>
  );
}
