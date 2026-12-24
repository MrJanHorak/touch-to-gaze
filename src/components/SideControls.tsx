import { toggleListen } from '../state/listen';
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
  const onMyVoice = useApp((s) => s.boardStack.some(isMyVoiceBoard));
  return (
    <aside className="flex min-h-0 w-[15vw] min-w-40 flex-col gap-2">
      <Tile
        id="side-snooze"
        label="Pause gaze"
        group="side"
        groupOrder={900}
        order={0}
        preview="pause"
        onActivate={snooze}
        className="h-[22vh] min-h-32 text-2xl"
        bg="#3b3550"
      >
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span className="text-4xl">⏸</span>
          <span>Pause gaze</span>
        </span>
      </Tile>
      {/* Same place in every mode and on every board: the person's own recordings, one look away. */}
      <Tile
        id="side-my-voice"
        label={onMyVoice ? 'Leave My voice' : `My voice, ${recordings} recordings`}
        group="side"
        groupOrder={900}
        order={1}
        preview="my voice"
        selected={onMyVoice}
        disabled={editing}
        onActivate={toggleMyVoice}
        className="h-[18vh] min-h-24 text-xl"
        bg={onMyVoice ? undefined : '#2c4a3e'}
      >
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span>{onMyVoice ? '◂ Back' : '● My voice'}</span>
          <span className="text-sm font-normal text-muted">{onMyVoice ? 'to my board' : recordings ? `${recordings} recordings` : 'none yet'}</span>
        </span>
      </Tile>
      <Tile id="side-settings" label="Settings" group="side" groupOrder={900} order={2} disabled={editing} preview="settings" onActivate={() => openSettings()} className="flex-1 text-xl">
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span className="text-3xl">⚙</span>
          <span>Settings</span>
          <span className="text-sm font-normal text-muted">{INPUT_MODE_LABELS[mode]}</span>
        </span>
      </Tile>
      {/* Below Settings, so nothing that was here before has moved. */}
      <Tile
        id="side-listen"
        label={listen.open ? 'Back to the keyboard' : 'Listen to music or radio'}
        group="side"
        groupOrder={900}
        order={3}
        preview="listen"
        selected={listen.open}
        disabled={editing}
        onActivate={toggleListen}
        className="h-[16vh] min-h-24 text-xl"
      >
        <span className="pointer-events-none flex min-w-0 flex-col items-center gap-1 px-1">
          <span>{listen.open ? '⌨ Keyboard' : '♪ Listen'}</span>
          {listen.now && <span className="line-clamp-1 text-sm font-normal text-muted">{listen.state === 'playing' ? listen.now.title : 'Paused'}</span>}
        </span>
      </Tile>
      <CameraIndicator />
      <p className="line-clamp-3 px-1 text-xs text-muted" aria-live="polite">
        {status}
      </p>
    </aside>
  );
}
