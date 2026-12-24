import { currentLanguage, t } from '../i18n';
import { checkedLink, gmail, keyInLink, linkForOtherDevice, scriptFor } from '../send/gmail';
import { guideUrl } from '../send/guides';
import { SendError, type Connection, type Mail, type OutgoingMessage, type Person, type SendProblem } from '../send/types';
import { getConnection, keyForScript, saveConnection, withKey } from './connection';
import { closeListen } from './listen';
import { checkMail, checkWhenOpened, forgetMail, isNew, loadPhotos, openMail, showNewest, showPhoto } from './mail';
import { getApp } from './store';

/* Send (R-28, D-036): the person sends what they wrote, by themselves, to someone they chose. */

export type SendView = 'off' | 'consent' | 'setup' | 'checking' | 'people' | 'manage' | 'confirm' | 'sending' | 'sent' | 'failed' | 'inbox' | 'mail' | 'readConsent' | 'readSetup' | 'readTry' | 'photo' | 'choose';

export interface SendState {
  open: boolean;
  view: SendView;
  /** Who was chosen, and in which place of the menu: the confirm goes far away from it. */
  to: Person | null;
  place: number;
  /** What is being sent, or was sent last. Kept as it was, even if the person writes on. */
  message: OutgoingMessage | null;
  problem: SendProblem | null;
  /** The email being answered, until the answer is sent or someone else is chosen. */
  answering: Mail | null;
}
export const SEND_START: SendState = { open: false, view: 'off', to: null, place: 0, message: null, problem: null, answering: null };


const state = () => getApp().send;
const patch = (p: Partial<SendState>): void => getApp().set({ send: { ...state(), ...p } });
const notice = (text: string): void => getApp().set({ notice: text });

/* ───────── Opening and closing ───────── */

const start = (): SendView => {
  const { settings, utterance, utteranceSpoken, mail } = getApp();
  if (!settings.sendConsent) return 'off';
  if (!settings.sendPeople.length) return 'setup';
  if (settings.reading !== 'on') return 'people';
  // Someone who has written something wants to send it; otherwise they come to read.
  const draft = !!utterance.trim();
  return !draft || (utteranceSpoken && mail.list.some((m) => isNew(m, settings.mailSeen))) ? 'inbox' : 'people';
};

export function toggleSend(): void {
  if (state().open) return closeSend();
  closeListen();
  // A message on its way, or one that did not get through, is shown again.
  const { view, answering } = state();
  if (view === 'sending' || view === 'failed' || view === 'checking' || view === 'readTry') return patch({ open: true });
  checkWhenOpened();
  getApp().set({ notice: null }); // it could cover a tile of the menu
  // An answer has its person already: straight to the confirm.
  if (answering && getApp().utterance.trim()) return patch({ open: true, view: 'confirm', to: answering.from, place: 0 });
  showNewest();
  patch({ open: true, view: start() });
}
export const closeSend = (): void => patch({ open: false });
export const goSend = (view: SendView): void => {
  if (view === 'inbox') showNewest();
  patch({ view });
};
export function readMail(id: string): void {
  openMail(id);
  goSend('mail');
}
/** Large, with Help and Pause still there. */
export function openPhoto(at: number): void {
  showPhoto(at);
  goSend('photo');
  void loadPhotos();
}
/** Back to the keyboard to write; choosing the tile again leads to "Send this to …?". */
export function answerMail(m: Mail): void {
  patch({ open: false, answering: m });
}

/* ───────── Sending ───────── */

export function choosePerson(to: Person, place: number): void {
  if (getApp().utterance.trim()) getApp().set({ notice: null, send: { ...state(), view: 'confirm', to, place } }); // a notice could cover “Yes, send”
}

/** After the confirm: send exactly what is on the screen now. */
export async function sendNow(): Promise<void> {
  const { to } = state();
  const text = getApp().utterance.trim();
  if (!to || !text) return goSend('people');
  const { answering } = state();
  await deliver({ to, text, id: crypto.randomUUID(), ...(answering?.from.id === to.id ? { re: answering.id } : {}) });
}

/** The same message with the same id, so a message whose answer got lost is not sent twice. */
export async function tryAgain(): Promise<void> {
  const { message } = state();
  if (message) await deliver(message);
}

/** The person has seen that it did not get through; the words are still in the message. */
export function giveUp(): void {
  patch({ open: false, view: start(), message: null, problem: null });
}

async function deliver(message: OutgoingMessage): Promise<void> {
  if (state().view === 'sending') return;
  patch({ view: 'sending', message, problem: null });
  try {
    const connection = getApp().settings.sendConsent ? await getConnection() : null;
    if (!connection) throw new SendError('failed');
    await gmail.send(connection, message);
    if (state().message !== message) return; // everything was deleted meanwhile
    // As after Speak: the next letter starts a new message, unless the person already wrote on.
    if (getApp().utterance.trim() === message.text) getApp().set({ utteranceSpoken: true, autoFix: null });
    patch({ view: 'sent', answering: null });
    if (!state().open) notice(t('✓ Sent to {0}', message.to.name));
  } catch (err) {
    if (state().message !== message) return;
    patch({ view: 'failed', problem: err instanceof SendError ? err.problem : 'failed' });
    if (!state().open) notice(t('Your message to {0} may not have been sent. Choose Send to see it.', message.to.name));
  }
}

/* ───────── Setting up, once, by a helper ───────── */

/** Nothing goes to the internet before this has been answered with yes. */
export async function allowSending(): Promise<void> {
  getApp().updateSettings({ sendConsent: true, sendConsentAt: Date.now() });
  // Turned off earlier and back on: nothing to set up again.
  const c = await getConnection();
  if (c) await connect(c);
  else goSend('choose');
}
/** Asked before the script is copied, so one script and one visit to Google are enough. */
export function chooseReading(also: boolean): void {
  getApp().updateSettings(also ? { reading: 'agreed', readingAt: Date.now() } : { reading: 'off', readingAt: null });
  goSend('setup');
}

export function turnSendingOff(): void {
  forgetMail();
  getApp().updateSettings({ sendConsent: false, sendConsentAt: null });
  patch({ ...SEND_START, open: state().open });
  notice(t('Sending is off. It can be turned on again without setting it up.'));
}

/** Browsers open a page and use the clipboard only after a real tap or click, so these are for a helper. */
export function openGuide(reading = false): void {
  window.open(guideUrl(currentLanguage(), reading), '_blank', 'noopener');
}
export async function copyScript(): Promise<void> {
  try {
    const script = keyForScript().then((key) => scriptFor(key, getApp().settings.reading !== 'off'));
    // Some browsers allow the clipboard only straight after the click, so the text may come a moment later.
    if (typeof ClipboardItem === 'function' && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': script.then((s) => new Blob([s], { type: 'text/plain' })) })]);
    else await navigator.clipboard.writeText(await script);
    notice(t('Copied. Now paste it in Google’s Apps Script window.'));
  } catch {
    notice(t('The browser did not allow that. A helper can tap or click this button.'));
  }
}
export async function pasteLink(): Promise<void> {
  let pasted: string;
  try {
    pasted = await navigator.clipboard.readText();
  } catch {
    return notice(t('The browser did not allow that. A helper can tap or click this button.'));
  }
  const link = checkedLink(pasted);
  if (!link) return notice(t('That is not the link from Google. It begins with https://script.google.com and ends with /exec.'));
  const key = keyInLink(pasted);
  await connect(key ? { link, key } : await withKey(link));
}
export async function refreshPeople(): Promise<void> {
  const c = await getConnection();
  if (c) await connect(c);
  else goSend('setup');
}
export async function copyLinkForOtherDevice(): Promise<void> {
  const c = await getConnection();
  try {
    if (!c) throw new Error('not set up');
    await navigator.clipboard.writeText(linkForOtherDevice(c));
    notice(t('Copied. On the other device, choose “Set up sending” and “Paste the link”. Share it with nobody else.'));
  } catch {
    notice(t('The browser did not allow that. A helper can tap or click this button.'));
  }
}

/** Ask the script who is on the list; keep the link only if it answers. */
async function connect(connection: Connection): Promise<void> {
  if (!getApp().settings.sendConsent) return goSend('consent');
  patch({ view: 'checking' });
  const back = (view: SendView): void => {
    if (state().view === 'checking') patch({ view });
  };
  try {
    const people = await gmail.people(connection);
    if (!getApp().settings.sendConsent) return;
    await saveConnection(connection);
    getApp().updateSettings({ sendPeople: people });
    if (getApp().settings.reading === 'agreed') await checkMail();
    back(people.length ? 'people' : 'setup');
    if (!people.length) notice(t('Connected, but the list is empty. Write names and email addresses in the Google Sheet, then try again.'));
  } catch (err) {
    back(getApp().settings.sendPeople.length ? 'manage' : 'setup');
    notice(whyNot(err instanceof SendError ? err.problem : 'failed'));
  }
}

const whyNot = (p: SendProblem | null): string =>
  p === 'offline'
    ? t('There is no internet right now.')
    : p === 'old'
      ? t('Google still has an earlier script. Copy it again, then deploy it as a new version, as the guide shows.')
      : t('Google did not answer. Check that “Who has access” is set to “Anyone”, then try again.');

/* ───────── Reading, once, by a helper (D-037) ───────── */

export async function allowReading(): Promise<void> {
  getApp().updateSettings({ reading: 'agreed', readingAt: Date.now() });
  // Turned off earlier and back on: it may simply work again.
  await tryReading(true);
}
export async function tryReading(firstTry = false): Promise<void> {
  patch({ view: 'readTry' });
  const works = await checkMail();
  if (state().view !== 'readTry') return;
  // Working, but without photos: the helper came here to change that.
  const done = works && (firstTry || getApp().mail.canPhotos);
  goSend(done ? 'inbox' : 'readSetup');
  if (!done && !firstTry) {
    const problem = works ? 'old' : getApp().mail.problem;
    // An earlier script doesn't know the question and answers "failed".
    notice(problem === 'no-answer' ? t('Google did not answer. Check that you ran “allowReading” and gave permission, as the guide shows, then try again.') : whyNot(problem === 'failed' ? 'old' : problem));
  }
}
export function turnReadingOff(): void {
  forgetMail();
  patch({ view: 'people', answering: null });
  notice(t('Emails are no longer shown here. Sending still works.'));
}

/** Part of "Delete all personal data"; the link itself is deleted with the other keys. */
export function afterKeysWiped(): void {
  getApp().updateSettings({ sendConsent: false, sendConsentAt: null, sendPeople: [] });
  forgetMail();
  patch(SEND_START);
}
