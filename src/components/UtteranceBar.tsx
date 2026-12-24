import { useApp } from '../state/store';
import { backspace, clearUtterance, goBack, speakUtterance, stopSpeaking } from '../state/actions';
import { confirmTyping, editorBack, isTyping, stopEditing, undoEdit, type EditorState } from '../state/boardEditor';
import { Tile } from './Tile';

const G = { group: 'utterance', groupOrder: 100 } as const;

export function UtteranceBar() {
  const editor = useApp((s) => s.editor);
  return editor ? <EditorBar e={editor} /> : <MessageBar />;
}

function MessageBar() {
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

const HINTS: Record<EditorState['step'], string> = {
  cells: 'Choose a button or an empty place',
  cell: 'What would you like to change?',
  recording: 'Choose a recording for this button',
  colour: 'Choose a colour',
  link: 'Which board should this button open?',
  move: 'Choose the new place. Two buttons swap.',
  board: 'This board',
  boards: 'Choose a board to edit',
  versions: 'Choose a version to bring back',
  share: 'Share with your recordings, or only the words?',
  delete: 'Delete this board? You can bring it back later.',
  words: 'Type what this button should say',
  name: 'Type a short name for the button',
  new: 'Type a name for the new board',
  rename: 'Type the new name of the board',
};

/** The message bar while editing a board: same places, so Back, delete and the green tile are where they always are. */
function EditorBar({ e }: { e: EditorState }) {
  const draft = useApp((s) => s.utterance);
  const name = useApp((s) => s.boards[e.boardId]?.name ?? 'Board');
  const typing = isTyping(e);
  return (
    <div className="flex min-h-0 gap-2">
      <Tile id="u-back" label="Back" {...G} order={0} disabled={e.step === 'cells'} onActivate={editorBack} className="w-[9%] text-xl" preview="back">
        <span className="text-xl">◀ Back</span>
      </Tile>
      <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden rounded-2xl bg-panel px-5 ring-2 ring-scan/60" aria-live="polite" data-rest>
        <span className="truncate text-base text-scan">{typing && draft ? HINTS[e.step] : `Editing “${name}”`}</span>
        <span className={`truncate whitespace-pre leading-tight ${typing && draft ? 'text-[clamp(1.2rem,2.6vw,2.2rem)]' : 'text-[clamp(1.1rem,2vw,1.7rem)]'}`}>{typing && draft ? draft : HINTS[e.step]}</span>
      </div>
      <Tile id="u-backspace" label="Delete letter" {...G} order={1} disabled={!typing || !draft} onActivate={backspace} className="w-[9%] text-2xl" preview="delete">
        <span className="text-3xl">⌫</span>
      </Tile>
      {typing ? (
        <Tile id="u-clear" label="Clear the words" {...G} order={2} disabled={!draft} onActivate={clearUtterance} className="w-[9%] text-xl" preview="clear">
          Clear
        </Tile>
      ) : (
        <Tile id="u-undo" label="Undo the last change" {...G} order={2} disabled={!e.undo} onActivate={() => void undoEdit()} className="w-[9%] text-xl" preview="undo">
          ↶ Undo
        </Tile>
      )}
      {typing ? (
        <Tile id="u-save" label="Save these words" {...G} order={3} disabled={!draft.trim()} onActivate={() => void confirmTyping()} className="w-[14%] text-2xl" bg="#2b4a3c" preview="save">
          ✓ Save
        </Tile>
      ) : (
        <Tile id="u-done" label="Done editing" {...G} order={3} onActivate={stopEditing} className="w-[14%] text-2xl" bg="#2b4a3c" preview="done">
          ✓ Done
        </Tile>
      )}
    </div>
  );
}
