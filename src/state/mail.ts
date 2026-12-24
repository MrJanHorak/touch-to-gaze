import { t, tn } from '../i18n';
import { gmail } from '../send/gmail';
import { speakableText } from '../send/mailText';
import { SendError, type Mail, type SendProblem } from '../send/types';
import { shrinkPhoto } from '../util/photo';
import { voice } from '../voice/VoiceManager';
import { getConnection } from './connection';
import { getApp } from './store';

/*
 * Emails from the people on the list (R-28, D-037). Being offline is normal, not a problem:
 * a check in the background never shows an error, and what has arrived stays readable.
 */

export interface MailState {
  /** Newest first. */
  list: Mail[];
  /** What the open list shows. It changes only when the person asks, so nothing moves under their eyes. */
  shown: Mail[];
  openId: string | null;
  /** The last time it worked. */
  checkedAt: number | null;
  checking: boolean;
  /** Why the last check did not work; shown only inside the list. */
  problem: SendProblem | null;
  /** False: the script at Google is from before photos. */
  canPhotos: boolean;
  /** Photos of opened emails, by photoKey. */
  photos: Record<string, Photo>;
  /** Which photo of the opened email is shown large. */
  photoAt: number;
}
/** `offline`: comes when the internet is back; `format`: a kind this browser can't show. */
export type Photo = { state: 'loading' | 'offline' | 'failed' | 'format' } | { state: 'ready'; url: string };
export const photoKey = (mailId: string, i: number): string => `${mailId}/${i}`;
export const MAIL_START: MailState = { list: [], shown: [], openId: null, checkedAt: null, checking: false, problem: null, canPhotos: true, photos: {}, photoAt: 0 };

export const CHECK_EVERY_MS = 5 * 60_000;

const mail = () => getApp().mail;
const patch = (p: Partial<MailState>): void => getApp().set({ mail: { ...mail(), ...p } });

export const isNew = (m: Mail, seen: readonly string[]): boolean => m.unread && !seen.includes(m.id);

let running: Promise<boolean> | null = null;

/** Never throws. Says whether it worked. Asking twice at once is one check. */
export function checkMail(): Promise<boolean> {
  running ??= check().finally(() => (running = null));
  return running;
}

async function check(): Promise<boolean> {
  if (getApp().settings.reading === 'off') return false;
  if (navigator.onLine === false) {
    patch({ problem: 'offline' });
    return false;
  }
  patch({ checking: true });
  try {
    const connection = await getConnection();
    if (!connection) throw new SendError('old');
    // After a new script was set up, emails with files are fetched afresh: they may have photos.
    const { list: had, canPhotos: could } = mail();
    const { mails: list, photos: canPhotos } = await gmail.mail(connection, could ? had : had.filter((m) => !m.files));
    if (getApp().settings.reading === 'off') return false; // turned off, or everything deleted, meanwhile
    patch({ list, canPhotos, checkedAt: Date.now(), problem: null });
    if (getApp().settings.reading === 'agreed') getApp().updateSettings({ reading: 'on' });
    return true;
  } catch (err) {
    patch({ problem: err instanceof SendError ? err.problem : 'failed' });
    return false;
  } finally {
    patch({ checking: false });
  }
}

/** Not more often than twice a minute, however often something asks. */
export function checkWhenOpened(): void {
  if (getApp().settings.reading === 'on' && Date.now() - (mail().checkedAt ?? 0) > 30_000) void checkMail();
}

export const showNewest = (): void => patch({ shown: mail().list });
export async function checkNow(): Promise<void> {
  if (await checkMail()) showNewest();
}

export function openMail(id: string): void {
  patch({ openId: id });
  void loadPhotos();
  const { settings, updateSettings } = getApp();
  if (!settings.mailSeen.includes(id)) updateSettings({ mailSeen: [...settings.mailSeen, id].slice(-300) });
}
export const openedMail = (s: MailState): Mail | undefined => s.shown.find((m) => m.id === s.openId);

export function hearMail(m: Mail): void {
  if (getApp().speaking) return voice.stop();
  const photos = m.photos.length ? tn('There is {0} photo.', 'There are {0} photos.', m.photos.length) : '';
  void voice.readAloud([speakableText(m.text || m.subject, t('(a link)')), photos].filter(Boolean).join('\n'));
}

/* ───────── Photos ───────── */

/** The app stays on for days: only the latest photos are kept. */
const KEEP_PHOTOS = 40;
let loading = false;

/** Load what is missing of the opened email, one after the other. Quiet when offline. */
export async function loadPhotos(): Promise<void> {
  if (loading) return;
  loading = true;
  try {
    for (;;) {
      const m = openedMail(mail());
      const next = m?.photos.find((p) => !['ready', 'failed', 'format'].includes(mail().photos[photoKey(m.id, p.i)]?.state ?? ''));
      if (!m || !next) return;
      const key = photoKey(m.id, next.i);
      if (navigator.onLine === false) return setPhotos(Object.fromEntries(m.photos.map((p) => [photoKey(m.id, p.i), mail().photos[photoKey(m.id, p.i)]?.state === 'ready' ? mail().photos[photoKey(m.id, p.i)]! : { state: 'offline' as const }])));
      setPhotos({ [key]: { state: 'loading' } });
      const result = await loadPhoto(m.id, next.i);
      if (getApp().settings.reading === 'off') {
        if (result.state === 'ready') URL.revokeObjectURL(result.url);
        return;
      }
      setPhotos({ [key]: result });
      if (result.state === 'offline') return;
    }
  } finally {
    loading = false;
  }
}

async function loadPhoto(mailId: string, i: number): Promise<Photo> {
  let blob: Blob;
  try {
    const connection = await getConnection();
    if (!connection) return { state: 'failed' };
    blob = await gmail.photo(connection, mailId, i);
  } catch (err) {
    return { state: err instanceof SendError && (err.problem === 'offline' || err.problem === 'no-answer') ? 'offline' : 'failed' };
  }
  try {
    return { state: 'ready', url: URL.createObjectURL(await shrinkPhoto(blob)) };
  } catch {
    return { state: 'format' };
  }
}

function setPhotos(more: Record<string, Photo>): void {
  const all = Object.entries({ ...Object.fromEntries(Object.entries(mail().photos).filter(([k]) => !(k in more))), ...more });
  for (const [, p] of all.slice(0, -KEEP_PHOTOS)) if (p.state === 'ready') URL.revokeObjectURL(p.url);
  patch({ photos: Object.fromEntries(all.slice(-KEEP_PHOTOS)) });
}

export const showPhoto = (at: number): void => patch({ photoAt: at });

export function forgetMail(): void {
  for (const p of Object.values(mail().photos)) if (p.state === 'ready') URL.revokeObjectURL(p.url);
  getApp().updateSettings({ reading: 'off', readingAt: null, mailSeen: [] });
  patch(MAIL_START);
}

export function bootMail(): void {
  const due = () => {
    if (getApp().settings.reading === 'on') void checkMail();
  };
  due();
  setInterval(due, CHECK_EVERY_MS);
  window.addEventListener('online', () => {
    due();
    void loadPhotos();
  });
  window.addEventListener('offline', () => patch({ problem: getApp().settings.reading === 'on' ? 'offline' : null }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - (mail().checkedAt ?? 0) >= CHECK_EVERY_MS) due();
  });
}
