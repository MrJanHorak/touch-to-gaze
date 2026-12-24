import { t, tn } from '../i18n';
import { gmail, SCRIPT_VERSION } from '../send/gmail';
import { speakableText } from '../send/mailText';
import { SendError, type Mail, type MediaRef, type SendProblem } from '../send/types';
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
  /** Of the script at Google; an earlier one can do less. */
  version: number;
  /** Photos and videos of opened emails, by mediaKey. */
  media: Record<string, Media>;
  /** Which one of the opened email is shown large. */
  mediaAt: number;
}
/** `offline`: comes when the internet is back; `format`: a kind this browser can't show. */
export type Media = { state: 'loading'; done?: number } | { state: 'offline' | 'failed' | 'format' } | { state: 'ready'; url: string; kind: MediaRef['kind'] };
export const mediaKey = (mailId: string, i: number): string => `${mailId}/${i}`;
export const MAIL_START: MailState = { list: [], shown: [], openId: null, checkedAt: null, checking: false, problem: null, version: SCRIPT_VERSION, media: {}, mediaAt: 0 };
export const scriptIsOld = (m: MailState): boolean => m.version < SCRIPT_VERSION;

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
  if (getApp().settings.reading !== 'on') return false;
  if (navigator.onLine === false) {
    patch({ problem: 'offline' });
    return false;
  }
  patch({ checking: true });
  try {
    const connection = await getConnection();
    if (!connection) throw new SendError('old');
    // After a new script was set up, emails with files are fetched afresh: more of them can be shown now.
    const had = scriptIsOld(mail()) ? mail().list.filter((m) => !m.files) : mail().list;
    const { mails: list, version } = await gmail.mail(connection, had);
    if (getApp().settings.reading !== 'on') return false; // turned off, or everything deleted, meanwhile
    patch({ list, version, checkedAt: Date.now(), problem: null });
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
  void loadMedia();
  const { settings, updateSettings } = getApp();
  if (!settings.mailSeen.includes(id)) updateSettings({ mailSeen: [...settings.mailSeen, id].slice(-300) });
}
export const openedMail = (s: MailState): Mail | undefined => s.shown.find((m) => m.id === s.openId);

export function hearMail(m: Mail): void {
  if (getApp().speaking) return voice.stop();
  const n = (kind: MediaRef['kind']) => m.media.filter((x) => x.kind === kind).length;
  const photos = n('photo') ? tn('There is {0} photo.', 'There are {0} photos.', n('photo')) : '';
  const videos = n('video') ? tn('There is {0} video.', 'There are {0} videos.', n('video')) : '';
  void voice.readAloud([speakableText(m.text || m.subject, t('(a link)')), photos, videos].filter(Boolean).join('\n'));
}

/* ───────── Photos and videos ───────── */

/** The app stays on for days: only the latest are kept. */
const KEEP = { photo: 40, video: 3 } as const;
const DONE = ['ready', 'failed', 'format'];
let loading = false;

/** What to load next of the opened email: what is on the screen, then its photos. A video, being large, only when it is opened. */
function nextMedia(): { mailId: string; ref: MediaRef } | null {
  const m = openedMail(mail());
  if (!m) return null;
  const { open, view } = getApp().send;
  const onScreen = open && view === 'media' ? m.media[mail().mediaAt] : undefined;
  const ref = [...(onScreen ? [onScreen] : []), ...m.media.filter((x) => x.kind === 'photo')].find((x) => !DONE.includes(mail().media[mediaKey(m.id, x.i)]?.state ?? ''));
  return ref ? { mailId: m.id, ref } : null;
}

/** One after the other. Quiet when offline. */
export async function loadMedia(): Promise<void> {
  if (loading) return;
  loading = true;
  try {
    for (let next = nextMedia(); next; next = nextMedia()) {
      const { mailId, ref } = next;
      const key = mediaKey(mailId, ref.i);
      if (navigator.onLine === false) {
        const m = openedMail(mail())!;
        return setMedia(Object.fromEntries(m.media.map((x) => mediaKey(m.id, x.i)).filter((k) => !DONE.includes(mail().media[k]?.state ?? '')).map((k) => [k, { state: 'offline' as const }])));
      }
      setMedia({ [key]: { state: 'loading' } });
      const result = await loadOne(mailId, ref, (done) => {
        if (mail().media[key]?.state === 'loading') setMedia({ [key]: { state: 'loading', done } });
      });
      if (getApp().settings.reading !== 'on') {
        if (result.state === 'ready') URL.revokeObjectURL(result.url);
        return;
      }
      setMedia({ [key]: result });
      if (result.state === 'offline') return;
    }
  } finally {
    loading = false;
  }
}

async function loadOne(mailId: string, ref: MediaRef, progress: (done: number) => void): Promise<Media> {
  let blob: Blob;
  try {
    const connection = await getConnection();
    if (!connection) return { state: 'failed' };
    blob = await gmail.media(connection, mailId, ref, progress);
  } catch (err) {
    return { state: err instanceof SendError && (err.problem === 'offline' || err.problem === 'no-answer') ? 'offline' : 'failed' };
  }
  try {
    return { state: 'ready', kind: ref.kind, url: URL.createObjectURL(ref.kind === 'photo' ? await shrinkPhoto(blob) : blob) };
  } catch {
    return { state: 'format' };
  }
}

function setMedia(more: Record<string, Media>): void {
  const all = Object.entries({ ...Object.fromEntries(Object.entries(mail().media).filter(([k]) => !(k in more))), ...more });
  for (const kind of ['photo', 'video'] as const) {
    const ready = all.filter(([, m]) => m.state === 'ready' && m.kind === kind);
    for (const old of ready.slice(0, -KEEP[kind])) {
      if (old[1].state === 'ready') URL.revokeObjectURL(old[1].url);
      all.splice(all.indexOf(old), 1);
    }
  }
  patch({ media: Object.fromEntries(all) });
}

/** The browser could not play it after all. */
export function cannotPlay(mailId: string, i: number): void {
  const had = mail().media[mediaKey(mailId, i)];
  if (had?.state === 'ready') URL.revokeObjectURL(had.url);
  setMedia({ [mediaKey(mailId, i)]: { state: 'format' } });
}

export const showMedia = (at: number): void => patch({ mediaAt: at });

export function forgetMail(): void {
  for (const p of Object.values(mail().media)) if (p.state === 'ready') URL.revokeObjectURL(p.url);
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
    void loadMedia();
  });
  window.addEventListener('offline', () => patch({ problem: getApp().settings.reading === 'on' ? 'offline' : null }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - (mail().checkedAt ?? 0) >= CHECK_EVERY_MS) due();
  });
}
