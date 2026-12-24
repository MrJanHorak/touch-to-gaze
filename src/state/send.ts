import { t } from '../i18n';
import { checkedLink, gmail } from '../send/gmail';
import script from '../send/gmailScript.gs?raw';
import { SendError, type OutgoingMessage, type Person, type SendProblem } from '../send/types';
import { getSecret, putSecret } from '../storage/db';
import { closeListen } from './listen';
import { getApp } from './store';

/* Send (R-28, D-036): the person sends what they wrote, by themselves, to someone they chose. */

export type SendView = 'off' | 'consent' | 'setup' | 'checking' | 'people' | 'manage' | 'confirm' | 'sending' | 'sent' | 'failed';

export interface SendState {
  open: boolean;
  view: SendView;
  /** Who was chosen, and in which place of the menu: the confirm goes far away from it. */
  to: Person | null;
  place: number;
  /** What is being sent, or was sent last. Kept as it was, even if the person writes on. */
  message: OutgoingMessage | null;
  problem: SendProblem | null;
}
export const SEND_START: SendState = { open: false, view: 'off', to: null, place: 0, message: null, problem: null };

const SECRET = 'gmail-script';
export const GUIDE_URL = 'https://github.com/MrJanHorak/touch-to-gaze/blob/main/docs/EMAIL-SETUP.md';

const state = () => getApp().send;
const patch = (p: Partial<SendState>): void => getApp().set({ send: { ...state(), ...p } });
const notice = (text: string): void => getApp().set({ notice: text });

/* ───────── Opening and closing ───────── */

const start = (): SendView => {
  const { sendConsent, sendPeople } = getApp().settings;
  return !sendConsent ? 'off' : sendPeople.length ? 'people' : 'setup';
};

export function toggleSend(): void {
  if (state().open) return closeSend();
  closeListen();
  // A message on its way, or one that did not get through, is shown again.
  const { view } = state();
  patch({ open: true, view: view === 'sending' || view === 'failed' || view === 'checking' ? view : start() });
}
export const closeSend = (): void => patch({ open: false });
export const goSend = (view: SendView): void => patch({ view });

/* ───────── Sending ───────── */

export function choosePerson(to: Person, place: number): void {
  if (getApp().utterance.trim()) getApp().set({ notice: null, send: { ...state(), view: 'confirm', to, place } }); // a notice could cover “Yes, send”
}

/** After the confirm: send exactly what is on the screen now. */
export async function sendNow(): Promise<void> {
  const { to } = state();
  const text = getApp().utterance.trim();
  if (!to || !text) return goSend('people');
  await deliver({ to, text, id: crypto.randomUUID() });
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
    const link = getApp().settings.sendConsent ? await getSecret(SECRET) : undefined;
    if (!link) throw new SendError('failed');
    await gmail.send(link, message);
    if (state().message !== message) return; // everything was deleted meanwhile
    // As after Speak: the next letter starts a new message, unless the person already wrote on.
    if (getApp().utterance.trim() === message.text) getApp().set({ utteranceSpoken: true, autoFix: null });
    patch({ view: 'sent' });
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
  const link = await getSecret(SECRET).catch(() => undefined);
  if (link) await connect(link);
  else goSend('setup');
}

export function turnSendingOff(): void {
  getApp().updateSettings({ sendConsent: false, sendConsentAt: null });
  patch({ ...SEND_START, open: state().open });
  notice(t('Sending is off. It can be turned on again without setting it up.'));
}

/** Browsers open a page and use the clipboard only after a real tap or click, so these are for a helper. */
export function openGuide(): void {
  window.open(GUIDE_URL, '_blank', 'noopener');
}
export async function copyScript(): Promise<void> {
  try {
    await navigator.clipboard.writeText(script);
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
  await connect(link);
}
export async function refreshPeople(): Promise<void> {
  const link = await getSecret(SECRET).catch(() => undefined);
  if (link) await connect(link);
  else goSend('setup');
}

/** Ask the script who is on the list; keep the link only if it answers. */
async function connect(link: string): Promise<void> {
  if (!getApp().settings.sendConsent) return goSend('consent');
  patch({ view: 'checking' });
  const back = (view: SendView): void => {
    if (state().view === 'checking') patch({ view });
  };
  try {
    const people = await gmail.people(link);
    if (!getApp().settings.sendConsent) return;
    await putSecret(SECRET, link);
    getApp().updateSettings({ sendPeople: people });
    back(people.length ? 'people' : 'setup');
    if (!people.length) notice(t('Connected, but the list is empty. Write names and email addresses in the Google Sheet, then try again.'));
  } catch (err) {
    back(getApp().settings.sendPeople.length ? 'manage' : 'setup');
    notice(err instanceof SendError && err.problem === 'offline' ? t('There is no internet right now.') : t('Google did not answer. Check that “Who has access” is set to “Anyone”, then try again.'));
  }
}

/** Part of "Delete all personal data"; the link itself is deleted with the other keys. */
export function afterKeysWiped(): void {
  getApp().updateSettings({ sendConsent: false, sendConsentAt: null, sendPeople: [] });
  patch(SEND_START);
}
