import { useEffect, useRef, useState } from 'react';
import { formatDate, t, tn } from '../i18n';
import type { Mail } from '../send/types';
import { hasSharedLink } from '../send/media';
import { hearMail, mediaKey, scriptIsOld } from '../state/mail';
import { answerMail, goSend, openMedia } from '../state/send';
import { useApp } from '../state/store';
import { TileMenu } from './TileMenu';

/** One email in large text: the same four tiles in the same places in every input mode. */
export function MailView({ mail }: { mail: Mail }) {
  const speaking = useApp((s) => s.speaking);
  const media = useApp((s) => s.mail.media);
  const old = useApp((s) => scriptIsOld(s.mail));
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
  const small = mail.media.flatMap((m): { i: number; url: string | null }[] => {
    if (m.kind === 'video') return [{ i: m.i, url: null }];
    const photo = media[mediaKey(mail.id, m.i)];
    return photo?.state === 'ready' ? [{ i: m.i, url: photo.url }] : [];
  });
  const videos = mail.media.filter((m) => m.kind === 'video').length;
  const see = !videos ? tn('🖼 See {0} photo', '🖼 See {0} photos', mail.media.length) : videos === mail.media.length ? tn('🎬 See {0} video', '🎬 See {0} videos', videos) : t('🖼 See photos and videos');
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
          {mail.text || (mail.files || mail.media.length ? '' : t('This email has no text.'))}
          {small.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" aria-hidden>
              {small.map((m) =>
                m.url ? (
                  <img key={m.i} src={m.url} alt="" className="h-28 max-w-full rounded-lg object-cover" />
                ) : (
                  <span key={m.i} className="flex h-28 w-36 items-center justify-center rounded-lg bg-tile text-4xl">
                    🎬
                  </span>
                ),
              )}
            </div>
          )}
          {mail.files > 0 && <p className="mt-3 text-lg text-muted">{tn('📎 {0} attachment: to open it, use Gmail.', '📎 {0} attachments: to open them, use Gmail.', mail.files)}{old && ` ${t('To see photos and videos here, a helper chooses “A newer script” under “People and settings”.')}`}</p>}
          {hasSharedLink(mail.text) && <p className="mt-3 text-lg text-muted">{t('The link in this email can’t be opened here. A helper can open it in Gmail.')}</p>}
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
            // First the whole text, then the photos and videos: always the same tile.
            mail.media.length && rest !== 'more'
              ? { id: 'media', label: see, act: () => openMedia(0) }
              : { id: 'page', label: rest === 'end' ? t('▴ To the beginning') : t('Read on ▾'), disabled: rest === 'none', act: turn },
            { id: 'hear', label: speaking ? t('■ Stop') : t('🔊 Read aloud'), disabled: !mail.text && !mail.subject, act: () => hearMail(mail) },
            { id: 'answer', label: t('↩ Answer'), bg: '#2b4a3c', act: () => answerMail(mail) },
          ]}
        />
      </div>
    </section>
  );
}
