import { t } from '../i18n';
import { gmail } from '../send/gmail';
import { speakableText } from '../send/mailText';
import { SendError, type Mail, type SendProblem } from '../send/types';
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
}
export const MAIL_START: MailState = { list: [], shown: [], openId: null, checkedAt: null, checking: false, problem: null };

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
    const list = await gmail.mail(connection, mail().list);
    if (getApp().settings.reading === 'off') return false; // turned off, or everything deleted, meanwhile
    patch({ list, checkedAt: Date.now(), problem: null });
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
  const { settings, updateSettings } = getApp();
  if (!settings.mailSeen.includes(id)) updateSettings({ mailSeen: [...settings.mailSeen, id].slice(-300) });
}
export const openedMail = (s: MailState): Mail | undefined => s.shown.find((m) => m.id === s.openId);

export function hearMail(m: Mail): void {
  if (getApp().speaking) voice.stop();
  else void voice.readAloud(speakableText(m.text || m.subject, t('(a link)')));
}

export function forgetMail(): void {
  getApp().updateSettings({ reading: 'off', readingAt: null, mailSeen: [] });
  patch(MAIL_START);
}

export function bootMail(): void {
  const due = () => {
    if (getApp().settings.reading === 'on') void checkMail();
  };
  due();
  setInterval(due, CHECK_EVERY_MS);
  window.addEventListener('online', due);
  window.addEventListener('offline', () => patch({ problem: getApp().settings.reading === 'on' ? 'offline' : null }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - (mail().checkedAt ?? 0) >= CHECK_EVERY_MS) due();
  });
}
