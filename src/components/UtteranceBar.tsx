import { useApp } from '../state/store';
import { backspace, clearUtterance, goBack, speakUtterance, stopSpeaking } from '../state/actions';
import { Tile } from './Tile';

const G = { group: 'utterance', groupOrder: 100 } as const;

export function UtteranceBar() {
  const utterance = useApp((s) => s.utterance);
  const speaking = useApp((s) => s.speaking);
  const canGoBack = useApp((s) => s.boardStack.length > 1);

  return (
    <div className="flex min-h-0 gap-2">
      <Tile id="u-back" label="Back" {...G} order={0} disabled={!canGoBack} onActivate={goBack} className="w-[9%] text-xl" preview="back">
        <span className="text-xl">◀ Back</span>
      </Tile>
      <div
        className="flex min-w-0 flex-1 items-center overflow-hidden rounded-2xl bg-panel px-5 text-[clamp(1.4rem,3vw,2.6rem)] leading-tight"
        aria-live="polite"
        aria-label="Message"
        data-rest
      >
        <span className="truncate whitespace-pre">{utterance || ' '}</span>
        <span className="ml-0.5 inline-block h-[1.1em] w-[3px] shrink-0 animate-pulse bg-accent" aria-hidden />
      </div>
      <Tile id="u-backspace" label="Delete letter" {...G} order={1} onActivate={backspace} className="w-[9%] text-2xl" preview="delete">
        <span className="text-3xl">⌫</span>
      </Tile>
      <Tile id="u-clear" label="Clear message" {...G} order={2} onActivate={clearUtterance} className="w-[9%] text-xl" preview="clear">
        Clear
      </Tile>
      <Tile
        id="u-speak"
        label={speaking ? 'Stop speaking' : 'Speak message'}
        {...G}
        order={3}
        onActivate={speaking ? stopSpeaking : speakUtterance}
        className="w-[14%] text-2xl"
        bg={speaking ? '#5a2a2a' : '#2b4a3c'}
      >
        {speaking ? '■ Stop' : '🔊 Speak'}
      </Tile>
    </div>
  );
}
