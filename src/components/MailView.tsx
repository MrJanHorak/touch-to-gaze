import { useEffect, useRef, useState } from 'react';
import { formatDate, t, tn } from '../i18n';
import type { Mail } from '../send/types';
import { hearMail, photoKey } from '../state/mail';
import { answerMail, goSend, openPhoto } from '../state/send';
import { useApp } from '../state/store';
import { TileMenu } from './TileMenu';

/** One email in large text: the same four tiles in the same places in every input mode. */
export function MailView({ mail }: { mail: Mail }) {
  const speaking = useApp((s) => s.speaking);
  const photos = useApp((s) => s.mail.photos);
  const canPhotos = useApp((s) => s.mail.canPhotos);
  const box = useRef<HTMLDivElement>(null);
  const [rest, setRest] = useState<'none' | 'more' | 'end'>('none');
  const look = () => {
    const b = box.current;
    if (b) setRest(b.scrollHeight <= b.clientHeight + 4 ? 'none' : b.scrollTop + b.clientHeight >= b.scrollHeight - 4 ? 'end' : 'more');
  };
  useEffect(() => {
    if (box.current) box.current.scrollTop = 0;
    look();
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  }, [mail.id]);
  const small = mail.photos.flatMap((p) => {
    const photo = photos[photoKey(mail.id, p.i)];
    return photo?.state === 'ready' ? [{ i: p.i, url: photo.url }] : [];
  });
  useEffect(look, [small.length]);
  /** A little of the last lines stays, so the place is easy to find again. */
  const turn = () => {
    const b = box.current;
    if (!b) return;
    b.scrollTop = rest === 'end' ? 0 : b.scrollTop + b.clientHeight * 0.8;
    look();
  };

  return (
    <section aria-label={t('Email from {0}', mail.from.name)} className="flex min-h-0 flex-col gap-2">
      <div className="flex min-h-0 flex-[3] flex-col rounded-2xl bg-panel px-4 py-2" data-rest>
        <span className="text-lg text-accent">
          {mail.from.name} · {formatDate(mail.at, { dateStyle: 'medium', timeStyle: 'short' })}
        </span>
        {mail.subject && <span className="truncate text-lg font-semibold">{mail.subject}</span>}
        <div ref={box} onScroll={look} className="min-h-0 flex-1 overflow-hidden whitespace-pre-wrap text-[clamp(1.25rem,1.9vw,2rem)] leading-snug [overflow-wrap:anywhere]">
          {mail.text || (mail.files || mail.photos.length ? '' : t('This email has no text.'))}
          {small.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" aria-hidden>
              {small.map((p) => (
                <img key={p.i} src={p.url} alt="" className="h-28 max-w-full rounded-lg object-cover" />
              ))}
            </div>
          )}
          {mail.files > 0 && <p className="mt-3 text-lg text-muted">{tn('📎 {0} attachment: to open it, use Gmail.', '📎 {0} attachments: to open them, use Gmail.', mail.files)}{!canPhotos && ` ${t('To see photos here, a helper chooses “Show photos too” under “People and settings”.')}`}</p>}
        </div>
      </div>
      <div className="min-h-0 flex-[2]">
        <TileMenu
          name={t('Email from {0}', mail.from.name)}
          prefix="se"
          place="mail"
          rows={2}
          items={[
            { id: 'back', label: t('◀ Back'), act: () => goSend('inbox') },
            // First the whole text, then the photos: always the same tile.
            mail.photos.length && rest !== 'more'
              ? { id: 'photos', label: tn('🖼 See {0} photo', '🖼 See {0} photos', mail.photos.length), act: () => openPhoto(0) }
              : { id: 'page', label: rest === 'end' ? t('▴ To the beginning') : t('Read on ▾'), disabled: rest === 'none', act: turn },
            { id: 'hear', label: speaking ? t('■ Stop') : t('🔊 Read aloud'), disabled: !mail.text && !mail.subject, act: () => hearMail(mail) },
            { id: 'answer', label: t('↩ Answer'), bg: '#2b4a3c', act: () => answerMail(mail) },
          ]}
        />
      </div>
    </section>
  );
}
