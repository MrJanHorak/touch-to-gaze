import { t } from '../i18n';
import { toggleListen } from '../state/listen';
import { toggleSend } from '../state/send';
import { isNew } from '../state/mail';
import { NEW_MAIL } from './SendPanel';
import { useApp } from '../state/store';
import { openSettings, snooze, toggleMyVoice } from '../state/actions';
import { isOwnVoice } from '../state/messageBank';
import { isMyVoiceBoard } from '../messageBank/myVoiceBoard';
import { INPUT_MODE_LABELS } from '../types/input';
import { Tile } from './Tile';
import { CameraIndicator } from './CameraIndicator';

/** Persistent, oversized Pause tile, My voice and Settings — same place in every mode. */
export function SideControls() {
  const mode = useApp((s) => s.settings.inputMode);
  const status = useApp((s) => s.driverStatus);
  const recordings = useApp((s) => s.bankClips.filter(isOwnVoice).length);
  const editing = useApp((s) => s.editor !== null);
  const listen = useApp((s) => s.listen);
  const send = useApp((s) => s.send);
  const reading = useApp((s) => s.settings.reading === 'on');
  const fresh = useApp((s) => s.mail.list.filter((m) => isNew(m, s.settings.mailSeen)).length);
  const from = useApp((s) => s.mail.list.find((m) => isNew(m, s.settings.mailSeen))?.from.name);
  const news = !fresh ? '' : fresh === 1 ? t('New from {0}', from ?? '') : t('{0} new', fresh);
  const sendSub = send.view === 'sending' ? t('Sending…') : news || (send.answering ? t('Answer to {0}', send.answering.from.name) : '');
  const onMyVoice = useApp((s) => s.boardStack.some(isMyVoiceBoard));
  return (
    <aside className="flex min-h-0 w-[15vw] min-w-40 flex-col gap-2">
      <Tile
        id="side-snooze"
        label={t('Pause gaze')}
        group="side"
        groupOrder={900}
        order={0}
        preview={t('pause')}
        onActivate={snooze}
        className="h-[22vh] min-h-32 text-2xl"
        bg="#3b3550"
      >
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span className="text-4xl">⏸</span>
          <span>{t('Pause gaze')}</span>
        </span>
      </Tile>
      {/* Same place in every mode and on every board: the person's own recordings, one look away. */}
      <Tile
        id="side-my-voice"
        label={onMyVoice ? t('Leave My voice') : t('My voice, {0} recordings', recordings)}
        group="side"
        groupOrder={900}
        order={1}
        preview={t('my voice')}
        selected={onMyVoice}
        disabled={editing}
        onActivate={toggleMyVoice}
        className="h-[18vh] min-h-24 text-xl"
        bg={onMyVoice ? undefined : '#2c4a3e'}
      >
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span>{onMyVoice ? t('◂ Back') : t('● My voice')}</span>
          <span className="text-sm font-normal text-muted">{onMyVoice ? t('to my board') : recordings ? t('{0} recordings', recordings) : t('none yet')}</span>
        </span>
      </Tile>
      <Tile id="side-settings" label={t('Settings')} group="side" groupOrder={900} order={2} disabled={editing} preview={t('settings')} onActivate={() => openSettings()} className="flex-1 text-xl">
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span className="text-3xl">⚙</span>
          <span>{t('Settings')}</span>
          <span className="text-sm font-normal text-muted">{t(INPUT_MODE_LABELS[mode])}</span>
        </span>
      </Tile>
      {/* Taken from the tall Settings tile, so nothing else has moved. Far from Speak: saying and sending must not be mixed up (D-036). */}
      <Tile
        id="side-send"
        label={send.open ? t('Back to the keyboard') : `${reading ? t('Messages') : t('Send this message to someone')}${sendSub ? `, ${sendSub}` : ''}`}
        group="side"
        groupOrder={900}
        order={3}
        preview={t('send')}
        selected={send.open}
        disabled={editing}
        onActivate={toggleSend}
        bg={news && !send.open ? NEW_MAIL : undefined}
        className="h-[15vh] min-h-20 text-xl"
      >
        <span className="pointer-events-none flex min-w-0 flex-col items-center gap-1 px-1">
          <span>{send.open ? t('⌨ Keyboard') : reading ? t('✉ Messages') : t('✉ Send')}</span>
          {!send.open && sendSub && <span className={`line-clamp-1 text-sm font-normal ${news ? 'text-text' : 'text-muted'}`}>{sendSub}</span>}
        </span>
      </Tile>
      <Tile
        id="side-listen"
        label={listen.open ? t('Back to the keyboard') : t('Listen to music, radio or podcasts')}
        group="side"
        groupOrder={900}
        order={4}
        preview={t('listen')}
        selected={listen.open}
        disabled={editing}
        onActivate={toggleListen}
        className="h-[16vh] min-h-24 text-xl"
      >
        <span className="pointer-events-none flex min-w-0 flex-col items-center gap-1 px-1">
          <span>{listen.open ? t('⌨ Keyboard') : t('♪ Listen')}</span>
          {listen.now && <span className="line-clamp-1 text-sm font-normal text-muted">{listen.state === 'playing' ? listen.now.title : t('Paused')}</span>}
        </span>
      </Tile>
      <span className="sr-only" role="status">
        {news}
      </span>
      <CameraIndicator />
      <p className="line-clamp-3 px-1 text-xs text-muted" aria-live="polite">
        {t(status)}
      </p>
    </aside>
  );
}
