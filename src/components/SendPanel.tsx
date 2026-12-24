import { msg, t } from '../i18n';
import type { SendProblem } from '../send/types';
import { allowSending, choosePerson, closeSend, copyScript, giveUp, goSend, openGuide, pasteLink, refreshPeople, sendNow, tryAgain, turnSendingOff, type SendView } from '../state/send';
import { useApp } from '../state/store';
import { farPlace, menuSize, TileMenu, type MenuItem } from './TileMenu';

const PROBLEMS: Record<SendProblem, string> = {
  offline: msg('There is no internet right now, so it was not sent. The message is still here.'),
  'no-answer': msg('No answer, so it is not certain that it was sent. Trying again will not send it twice.'),
  limit: msg('Gmail’s limit for today is reached. It works again tomorrow. The message is still here.'),
  person: msg('This person is no longer on the list, so it was not sent.'),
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
  const size = menuSize(useApp((s) => s.settings.inputMode));

  const keyboard: MenuItem = { id: 'close', label: t('⌨ Keyboard'), act: closeSend };
  const back = (v: SendView): MenuItem => ({ id: 'back', label: t('◀ Back'), act: () => goSend(v) });
  const green = '#2b4a3c';

  const items = ((): MenuItem[] => {
    switch (view) {
      case 'off':
        return [keyboard, people.length ? { id: 'start', label: t('Turn on sending ▸'), act: () => goSend('consent') } : { id: 'start', label: t('Set up sending ▸'), sub: t('For a helper, about 10 minutes, once'), act: () => goSend('consent') }];
      case 'consent':
        return [
          { id: 'no', label: t('Not now'), act: () => goSend('off') },
          { id: 'allow', label: t('✓ Turn on sending'), bg: green, act: () => void allowSending() },
        ];
      case 'setup':
        return [
          back('off'),
          { id: 'guide', label: t('1. Open the guide'), sub: t('In a new tab'), act: openGuide },
          { id: 'copy', label: t('2. Copy the script'), sub: t('To paste at Google'), act: () => void copyScript() },
          { id: 'paste', label: t('3. Paste the link'), sub: t('Copied from Google'), bg: green, act: () => void pasteLink() },
        ];
      case 'people':
        return [...people.map((p) => ({ id: `to-${p.id}`, label: p.name, disabled: !draft, act: (at: number) => choosePerson(p, at) })), { id: 'manage', label: t('Change the list…'), act: () => goSend('manage') }];
      case 'manage':
        return [
          back('people'),
          { id: 'refresh', label: t('↻ Get the list again'), sub: t('After changing the Google Sheet'), act: () => void refreshPeople() },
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
  }[view];
  const line = {
    off: t('Send what you write as an email, by yourself, to the people you choose. A helper sets it up once with a Gmail account.'),
    consent: t('Messages go out as email from your own Gmail account, only when you choose a person and confirm. Google sees them, like every email. For anything urgent, use Help or call: an email may be read late.'),
    setup: t('For a helper: the guide shows each step.'),
    checking: ' ',
    people: draft || t('Write a message first, then choose Send.'),
    manage: people.map((p) => p.name).join(', '),
    confirm: draft,
    sending: message?.text,
    sent: message?.text,
    failed: problem ? t(PROBLEMS[problem]) : '',
  }[view];

  return (
    <section aria-label={t('Send')} className="flex min-h-0 flex-col gap-2">
      <div className="flex shrink-0 flex-col rounded-2xl bg-panel px-4 py-1.5" role="status" data-rest>
        <span className="text-lg text-accent">{heading}</span>
        <span className={view === 'consent' || view === 'off' || view === 'failed' ? 'text-base leading-snug' : view === 'confirm' ? 'line-clamp-4 text-xl leading-snug' : 'line-clamp-2 text-lg leading-snug'}>{line || ' '}</span>
      </div>
      <div className="min-h-0 flex-1">
        <TileMenu name={heading} prefix="se" place={view} items={items} />
      </div>
    </section>
  );
}
