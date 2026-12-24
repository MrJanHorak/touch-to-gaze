import { DAILY_CARE_BOARD } from '../obf/starterBoards';
import { buttonText } from '../obf/validate';
import { resetWorkspaceView } from '../state/recovery';
import { snooze } from '../state/actions';
import { useApp } from '../state/store';
import { voice } from '../voice/VoiceManager';
import { Tile } from './Tile';

/**
 * Shown if the main screen fails to draw (D-025): the built-in daily-care phrases,
 * in their usual rows and order, usable by touch, switch, head and gaze. It uses only
 * the built-in board, so a damaged saved board cannot break it too.
 */
export function SafeBoard({ onRetry }: { onRetry: () => void }) {
  const message = useApp((s) => s.utterance.trim());
  const buttons = new Map(DAILY_CARE_BOARD.buttons.map((b) => [b.id, b]));
  const retry = () => {
    resetWorkspaceView();
    onRetry();
  };
  return (
    <div className="flex h-dvh w-screen flex-col gap-2 p-2" role="region" aria-label="Safe board">
      <div className="flex h-[13vh] gap-2">
        <div data-rest className="flex min-w-0 flex-1 flex-col justify-center rounded-2xl bg-panel px-4" role="status">
          <span className="text-xl font-semibold">Something on the main screen stopped working.</span>
          <span className="truncate text-lg text-muted">You can still speak with these. {message && `Your message is kept: “${message}”`}</span>
        </div>
        <Tile id="safe-retry" label="Try the main screen again" group="safe-top" groupOrder={90} order={0} onActivate={retry} className="w-[16vw] text-xl" bg="#2b4a3c">
          ↻ Try again
        </Tile>
        <Tile id="safe-pause" label="Pause gaze" group="safe-top" groupOrder={90} order={1} onActivate={snooze} className="w-[15vw] text-xl" bg="#3b3550">
          ⏸ Pause gaze
        </Tile>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-4 gap-2">
        {DAILY_CARE_BOARD.grid.order.flatMap((row, r) =>
          row.map((id, c) => {
            const b = id ? buttons.get(id) : undefined;
            const speak = b?.action === ':speak';
            // Moving to other boards and the pause cell aren't available here; pause is at the top.
            if (!b || b.load_board || (b.action && !speak)) return <div key={`${r}-${c}`} />;
            const text = speak ? message : buttonText(b);
            return (
              <Tile key={b.id} id={`safe-${b.id}`} label={b.label ?? text} group={`safe-r${r}`} groupOrder={r} order={c} disabled={!text} onActivate={() => void voice.say(text)} className="text-[clamp(1.1rem,2.4vw,2rem)]" bg={b.background_color} />
            );
          }),
        )}
      </div>
    </div>
  );
}
