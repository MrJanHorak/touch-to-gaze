import { useApp } from '../state/store';
import { openSettings, snooze } from '../state/actions';
import { INPUT_MODE_LABELS } from '../types/input';
import { Tile } from './Tile';
import { CameraIndicator } from './CameraIndicator';

/** Persistent, oversized Pause tile plus Settings — same place in every mode. */
export function SideControls() {
  const mode = useApp((s) => s.settings.inputMode);
  const status = useApp((s) => s.driverStatus);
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
      <Tile id="side-settings" label="Settings" group="side" groupOrder={900} order={1} preview="settings" onActivate={() => openSettings()} className="flex-1 text-xl">
        <span className="pointer-events-none flex flex-col items-center gap-1">
          <span className="text-3xl">⚙</span>
          <span>Settings</span>
          <span className="text-sm font-normal text-muted">{INPUT_MODE_LABELS[mode]}</span>
        </span>
      </Tile>
      <CameraIndicator />
      <p className="line-clamp-3 px-1 text-xs text-muted" aria-live="polite">
        {status}
      </p>
    </aside>
  );
}
