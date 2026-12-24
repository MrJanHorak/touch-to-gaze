import { formatDate, msg, t, tn } from '../i18n';
import type { SendProblem } from '../send/types';
import { allowReading, allowSending, choosePerson, chooseReading, closeSend, copyLinkForOtherDevice, copyScript, giveUp, goSend, openGuide, pasteLink, readMail, refreshPeople, sendNow, tryAgain, tryReading, turnReadingOff, turnSendingOff, type SendView } from '../state/send';
import { checkNow, isNew, openedMail } from '../state/mail';
import { useApp } from '../state/store';
import { MailView } from './MailView';
import { farPlace, menuSize, TileMenu, type MenuItem } from './TileMenu';

/** New emails, here and on the side tile. */
export const NEW_MAIL = '#28455f';

const READING_NOTE = () => t('Emails and photos from the people on the list appear here, large, and emails can be read aloud. For this, the script at Google may open the whole mailbox, but it passes on only recent emails from these people. Nothing of it is saved on this device.');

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
  const steps = (last: MenuItem): MenuItem[] => [
    { id: 'guide', label: t('1. Open the guide'), sub: t('In a new tab'), act: () => openGuide(view === 'readSetup') },
    { id: 'copy', label: t('2. Copy the script'), sub: t('To paste at Google'), act: () => void copyScript() },
    last,
  ];

  const items = ((): MenuItem[] => {
    switch (view) {
      case 'off':
        return [keyboard, people.length ? { id: 'start', label: t('Turn on sending ▸'), act: () => goSend('consent') } : { id: 'start', label: t('Set up sending ▸'), sub: t('For a helper, about 10 minutes, once'), act: () => goSend('consent') }];
      case 'consent':
        return [
          { id: 'no', label: t('Not now'), act: () => goSend('off') },
          { id: 'allow', label: t('✓ Turn on sending'), bg: green, act: () => void allowSending() },
        ];
      case 'choose':
        return [
          { id: 'only', label: t('Only send'), act: () => chooseReading(false) },
          { id: 'both', label: t('Send and read'), sub: t('With photos'), bg: green, act: () => chooseReading(true) },
          back('off'),
        ];
      case 'setup':
        return [
          back('choose'),
          ...steps({ id: 'paste', label: t('3. Paste the link'), sub: t('Copied from Google'), bg: green, act: () => void pasteLink() }),
        ];
      case 'people':
        return [...(reading === 'on' ? [{ id: 'inbox', label: t('✉ Read emails'), sub: fresh.length ? t('{0} new', fresh.length) : undefined, act: () => goSend('inbox') }] : []), ...people.map((p) => ({ id: `to-${p.id}`, label: p.name, disabled: !draft, act: (at: number) => choosePerson(p, at) })), { id: 'manage', label: t('People and settings…'), act: () => goSend('manage') }];
      case 'manage':
        return [
          back('people'),
          { id: 'refresh', label: t('↻ Get the list again'), sub: t('After changing the Google Sheet'), act: () => void refreshPeople() },
          reading === 'on' ? { id: 'read-off', label: t('Stop showing emails here'), act: turnReadingOff } : { id: 'read-on', label: t('Read emails here too ▸'), sub: t('For a helper, once'), act: () => goSend(reading === 'agreed' ? 'readSetup' : 'readConsent') },
          ...(reading === 'on' && !mail.canPhotos ? [{ id: 'photos-on', label: t('Show photos too ▸'), sub: t('For a helper, once'), act: () => goSend('readSetup') }] : []),
          { id: 'device', label: t('Use on another device too'), sub: t('Copies the private link'), act: () => void copyLinkForOtherDevice() },
          { id: 'new', label: t('Set up again…'), sub: t('With another account'), act: () => goSend('setup') },
          { id: 'off', label: t('Turn sending off'), act: turnSendingOff },
        ];
      case 'confirm': {
        // Not yet: where the eyes are. Yes: far away, so a look that stays too long never sends (R-08).
        const out: MenuItem[] = Array.from({ length: size }, () => ({ id: '', label: '', act: () => {} }));
        out[place] = { id: 'not-yet', label: t('Not yet'), act: () => goSend('people') };
        out[farPlace(place, size)] = { id: 'yes', label: t('✉ Yes, send'), bg: green, disabled: !draft, act: () => void sendNow() };
        return out;
      }
      case 'readConsent':
        return [
          { id: 'no', label: t('Not now'), act: () => goSend('manage') },
          { id: 'read-allow', label: t('✓ Show emails here'), bg: green, act: () => void allowReading() },
        ];
      case 'readSetup':
        return [back('manage'), ...steps({ id: 'try', label: t('3. Try it'), sub: t('When Google is done'), bg: green, act: () => void tryReading() })];
      case 'inbox':
        return [
          arrived ? { id: 'check', label: tn('Show {0} new email', 'Show {0} new emails', arrived), bg: green, act: () => goSend('inbox') } : { id: 'check', label: mail.checking ? t('Looking…') : t('↻ Look for new emails'), disabled: mail.checking, act: () => void checkNow() },
          ...(draft && !spoken ? [{ id: 'write', label: t('Send my message ▸'), act: () => goSend('people') }] : []),
          ...mail.shown.map((m) => ({ id: `m-${m.id}`, label: `${isNew(m, seen) ? '● ' : ''}${m.from.name}`, sub: `${when(m.at)} · ${m.subject || m.text.slice(0, 60)}`, bg: isNew(m, seen) ? NEW_MAIL : undefined, act: () => readMail(m.id) })),
          { id: 'manage', label: t('People and settings…'), act: () => goSend('manage') },
        ];
      case 'photo':
      case 'mail': // it is gone, for example because everything was deleted
        return [back('inbox')];
      case 'checking':
      case 'readTry':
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
    off: t('Send'),
    consent: t('Turn on sending?'),
    setup: t('Set up sending'),
    checking: t('Asking Google for the list…'),
    people: t('Who is it for?'),
    manage: t('People to write to'),
    confirm: t('Send this to {0}?', to?.name ?? ''),
    sending: t('Sending to {0}…', name),
    sent: t('✓ Sent to {0}', name),
    failed: t('Not sent to {0}', name),
    inbox: t('Emails from my people'),
    photo: t('Emails from my people'),
    choose: t('Read emails here too?'),
    mail: t('Emails from my people'),
    readConsent: t('Show emails here?'),
    readSetup: t('Set up reading emails'),
    readTry: t('Asking Google for emails…'),
  }[view];
  const line = {
    off: t('Send what you write as an email, by yourself, to the people you choose. A helper sets it up once with a Gmail account.'),
    consent: t('Messages go out as email from your own Gmail account, only when you choose a person and confirm. Google sees them, like every email. For anything urgent, use Help or call: an email may be read late.'),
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
    photo: ' ',
    choose: READING_NOTE(),
    readConsent: READING_NOTE(),
    readSetup: SETUP_NOTE(),
    readTry: ' ',
  }[view];

  return (
    <section aria-label={t('Send')} className="flex min-h-0 flex-col gap-2">
      <div className="flex shrink-0 flex-col rounded-2xl bg-panel px-4 py-1.5" role="status" data-rest>
        <span className="text-lg text-accent">{heading}</span>
        <span className={['consent', 'choose', 'readConsent', 'off', 'setup', 'readSetup'].includes(view) || view === 'failed' ? 'text-base leading-snug' : view === 'confirm' ? 'line-clamp-4 text-xl leading-snug' : 'line-clamp-2 text-lg leading-snug'}>{line || ' '}</span>
      </div>
      <div className="min-h-0 flex-1">
        <TileMenu name={heading} prefix="se" place={view} items={items} />
      </div>
    </section>
  );
}
