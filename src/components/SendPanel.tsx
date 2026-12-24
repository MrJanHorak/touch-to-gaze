import { formatDate, msg, t, tn } from '../i18n';
import type { SendProblem } from '../send/types';
import { allowMessages, choosePerson, closeSend, connectNow, copyLinkForOtherDevice, copyScript, giveUp, goSend, openGuide, readMail, refreshPeople, sendNow, tryAgain, turnMessagesOff, turnReadingOff, type SendView } from '../state/send';
import { checkNow, isNew, openedMail, scriptIsOld } from '../state/mail';
import { useApp } from '../state/store';
import { MailView } from './MailView';
import { farPlace, menuSize, TileMenu, type MenuItem } from './TileMenu';

/** New emails, here and on the side tile. */
export const NEW_MAIL = '#28455f';

/** Said before it happens, so the warning doesn't frighten anyone; and when it should. */
const SETUP_NOTE = () => t('For a helper: the guide shows each step. On the way, Google warns that it hasn’t checked this app. That is expected with a script you add to your own account, and you can go on: you copied it here yourself.');

const PROBLEMS: Record<SendProblem, string> = {
  offline: msg('There is no internet right now, so it was not sent. The message is still here.'),
  'no-answer': msg('No answer, so it is not certain that it was sent. Trying again will not send it twice.'),
  limit: msg('Gmail’s limit for today is reached. It works again tomorrow. The message is still here.'),
  person: msg('This person is no longer on the list, so it was not sent.'),
  old: msg('The connection to Gmail needs a helper: its script has changed. The message is still here.'),
  failed: msg('Gmail could not send it. The message is still here.'),
};

/**
 * Send (D-036), in the keyboard's place: who to, then a confirm far from the name that was
 * just chosen. The board, the message and Pause stay where they are.
 */
export function SendPanel() {
  const { view, to, place, message, problem } = useApp((s) => s.send);
  const people = useApp((s) => s.settings.sendPeople);
  const draft = useApp((s) => s.utterance.trim());
  const spoken = useApp((s) => s.utteranceSpoken);
  const reading = useApp((s) => s.settings.reading);
  const seen = useApp((s) => s.settings.mailSeen);
  const mail = useApp((s) => s.mail);
  const consented = useApp((s) => s.settings.sendConsent);
  const old = reading === 'on' && scriptIsOld(mail);
  const size = menuSize(useApp((s) => s.settings.inputMode));

  const keyboard: MenuItem = { id: 'close', label: t('⌨ Keyboard'), act: closeSend };
  const back = (v: SendView): MenuItem => ({ id: 'back', label: t('◀ Back'), act: () => goSend(v) });
  const green = '#2b4a3c';
  const opened = openedMail(mail);
  if (view === 'mail' && opened) return <MailView mail={opened} />;

  const fresh = mail.list.filter((m) => isNew(m, seen));
  const arrived = fresh.filter((m) => !mail.shown.some((x) => x.id === m.id)).length;
  const time = (at: number) => formatDate(at, { timeStyle: 'short' });
  const when = (at: number) => (new Date(at).toDateString() === new Date().toDateString() ? time(at) : formatDate(at, { weekday: 'short', day: 'numeric', month: 'short' }));

  const items = ((): MenuItem[] => {
    switch (view) {
      case 'off':
        return [keyboard, people.length ? { id: 'start', label: t('Turn on messages ▸'), act: () => goSend('consent') } : { id: 'start', label: t('Set up messages ▸'), sub: t('For a helper, about 10 minutes, once'), act: () => goSend('consent') }];
      case 'consent':
        return [
          { id: 'no', label: t('Not now'), act: () => goSend(people.length && consented ? 'manage' : 'off') },
          { id: 'allow', label: t('✓ Turn on messages'), bg: green, act: () => void allowMessages() },
        ];
      case 'setup': // one way for everyone: the first time, with another account, and for a newer script
        return [
          back(people.length ? 'manage' : 'off'),
          { id: 'guide', label: t('1. Open the guide'), sub: t('In a new tab'), act: openGuide },
          { id: 'copy', label: t('2. Copy the script'), sub: t('To paste at Google'), act: () => void copyScript() },
          { id: 'connect', label: t('3. Connect'), sub: t('With the link copied at Google'), bg: green, act: () => void connectNow() },
        ];
      case 'people':
        return [...(reading === 'on' ? [{ id: 'inbox', label: t('✉ Read emails'), sub: fresh.length ? t('{0} new', fresh.length) : undefined, act: () => goSend('inbox') }] : []), ...people.map((p) => ({ id: `to-${p.id}`, label: p.name, disabled: !draft, act: (at: number) => choosePerson(p, at) })), { id: 'manage', label: t('People and settings…'), act: () => goSend('manage') }];
      case 'manage':
        return [
          back('people'),
          { id: 'refresh', label: t('↻ Get the list again'), sub: t('After changing the Google Sheet'), act: () => void refreshPeople() },
          ...(old ? [{ id: 'newer', label: t('A newer script ▸'), sub: t('For photos and videos'), bg: NEW_MAIL, act: () => goSend('setup') }] : []),
          reading === 'on' ? { id: 'read-off', label: t('Stop showing emails here'), act: turnReadingOff } : { id: 'read-on', label: t('Show emails here ▸'), act: () => goSend('consent') },
          { id: 'device', label: t('Use on another device too'), sub: t('Copies the private link'), act: () => void copyLinkForOtherDevice() },
          { id: 'new', label: t('Set up again…'), sub: t('With another account'), act: () => goSend('setup') },
          { id: 'off', label: t('Turn messages off'), act: turnMessagesOff },
        ];
      case 'confirm': {
        // Not yet: where the eyes are. Yes: far away, so a look that stays too long never sends (R-08).
        const out: MenuItem[] = Array.from({ length: size }, () => ({ id: '', label: '', act: () => {} }));
        out[place] = { id: 'not-yet', label: t('Not yet'), act: () => goSend('people') };
        out[farPlace(place, size)] = { id: 'yes', label: t('✉ Yes, send'), bg: green, disabled: !draft, act: () => void sendNow() };
        return out;
      }
      case 'inbox':
        return [
          arrived ? { id: 'check', label: tn('Show {0} new email', 'Show {0} new emails', arrived), bg: green, act: () => goSend('inbox') } : { id: 'check', label: mail.checking ? t('Looking…') : t('↻ Look for new emails'), disabled: mail.checking, act: () => void checkNow() },
          ...(draft && !spoken ? [{ id: 'write', label: t('Send my message ▸'), act: () => goSend('people') }] : []),
          ...mail.shown.map((m) => ({ id: `m-${m.id}`, label: `${isNew(m, seen) ? '● ' : ''}${m.from.name}`, sub: `${when(m.at)} · ${m.subject || m.text.slice(0, 60)}`, bg: isNew(m, seen) ? NEW_MAIL : undefined, act: () => readMail(m.id) })),
          { id: 'manage', label: t('People and settings…'), act: () => goSend('manage') },
        ];
      case 'media':
      case 'mail': // it is gone, for example because everything was deleted
        return [back('inbox')];
      case 'checking':
      case 'sending':
        return [keyboard];
      case 'sent':
        return [keyboard, { id: 'also', label: t('Send to someone else too'), act: () => goSend('people') }];
      case 'failed':
        return problem === 'person'
          ? [{ id: 'give-up', label: t('⌨ Keyboard'), act: giveUp }, { id: 'refresh', label: t('↻ Get the list again'), act: () => void refreshPeople() }]
          : [{ id: 'give-up', label: t('⌨ Keyboard'), act: giveUp }, { id: 'again', label: t('↻ Try again'), bg: green, act: () => void tryAgain() }];
    }
  })();

  const name = message?.to.name ?? '';
  const heading = {
    off: t('Messages'),
    consent: t('Turn on messages?'),
    setup: t('Set up messages'),
    checking: t('Asking Google…'),
    people: t('Who is it for?'),
    manage: t('People to write to'),
    confirm: t('Send this to {0}?', to?.name ?? ''),
    sending: t('Sending to {0}…', name),
    sent: t('✓ Sent to {0}', name),
    failed: t('Not sent to {0}', name),
    inbox: t('Emails from my people'),
    mail: t('Emails from my people'),
    media: t('Emails from my people'),
  }[view];
  const line = {
    off: t('Write emails to your people, and see their emails, photos and videos here. A helper sets it up once with a Gmail account.'),
    consent: t('What you write goes out from your own Gmail, only when you choose a person and confirm. Emails, photos and videos from the people on the list appear here. For this, a script at Google may open the whole mailbox, but it passes on only recent emails from these people. They are not saved on this device. For anything urgent, use Help or call: an email may be read late.'),
    setup: SETUP_NOTE(),
    checking: ' ',
    people: draft || t('Write a message first, then choose Send.'),
    manage: people.map((p) => p.name).join(', '),
    confirm: draft,
    sending: message?.text,
    sent: message?.text,
    failed: problem ? t(PROBLEMS[problem]) : '',
    inbox: mail.problem === 'offline' ? t('No internet right now. New emails come by themselves when it is back.') : mail.problem ? t('Gmail is not answering right now. The app keeps trying.') : !mail.shown.length ? t('No emails from the last two weeks.') : mail.checkedAt ? t('Last looked at {0}', time(mail.checkedAt)) : '',
    mail: ' ',
    media: ' ',
  }[view];

  return (
    <section aria-label={t('Messages')} className="flex min-h-0 flex-col gap-2">
      <div className="flex shrink-0 flex-col rounded-2xl bg-panel px-4 py-1.5" role="status" data-rest>
        <span className="text-lg text-accent">{heading}</span>
        <span className={['consent', 'off', 'setup'].includes(view) || view === 'failed' ? 'text-base leading-snug' : view === 'confirm' ? 'line-clamp-4 text-xl leading-snug' : 'line-clamp-2 text-lg leading-snug'}>{line || ' '}</span>
      </div>
      <div className="min-h-0 flex-1">
        <TileMenu name={heading} prefix="se" place={view} items={items} />
      </div>
    </section>
  );
}
