import { msg, t } from '../i18n';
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
  const spoken = useApp((s) => s.utteranceSpoken && !s.speaking);
  const canGoBack = useApp((s) => s.boardStack.length > 1);

  return (
    <div className="flex min-h-0 gap-2">
      <Tile id="u-back" label={t('Back')} {...G} order={0} disabled={!canGoBack} onActivate={goBack} className="w-[9%] text-xl" preview={t('back')}>
        <span className="text-xl">{t('◀ Back')}</span>
      </Tile>
      <div
        className="flex min-w-0 flex-1 items-center overflow-hidden rounded-2xl bg-panel px-5 text-[clamp(1.4rem,3vw,2.6rem)] leading-tight"
        role="group"
        aria-live="polite"
        aria-label={t('Message')}
        data-rest
      >
        <span className={`truncate whitespace-pre ${spoken ? 'text-muted' : ''}`}>{utterance || ' '}</span>
        <span className="ml-0.5 inline-block h-[1.1em] w-[3px] shrink-0 animate-pulse bg-accent" aria-hidden />
      </div>
      <Tile id="u-backspace" label={t('Delete letter')} {...G} order={1} onActivate={backspace} className="w-[9%] text-2xl" preview={t('delete')}>
        <span className="text-3xl">⌫</span>
      </Tile>
      <Tile id="u-clear" label={t('Clear message')} {...G} order={2} onActivate={clearUtterance} className="w-[9%] text-xl" preview={t('clear')}>
        {t('Clear')}
      </Tile>
      <Tile
        id="u-speak"
        label={speaking ? t('Stop speaking') : t('Speak message')}
        {...G}
        order={3}
        onActivate={speaking ? stopSpeaking : speakUtterance}
        className="w-[14%] text-2xl"
        bg={speaking ? '#5a2a2a' : '#2b4a3c'}
      >
        {speaking ? t('■ Stop') : t('🔊 Speak')}
      </Tile>
    </div>
  );
}

const HINTS: Record<EditorState['step'], string> = {
  cells: msg('Choose a button or an empty place'),
  cell: msg('What would you like to change?'),
  recording: msg('Choose a recording for this button'),
  colour: msg('Choose a colour'),
  link: msg('Which board should this button open?'),
  move: msg('Choose the new place. Two buttons swap.'),
  board: msg('This board'),
  boards: msg('Choose a board to edit'),
  versions: msg('Choose a version to bring back'),
  share: msg('Share with your recordings, or only the words?'),
  delete: msg('Delete this board? You can bring it back later.'),
  words: msg('Type what this button should say'),
  name: msg('Type a short name for the button'),
  new: msg('Type a name for the new board'),
  rename: msg('Type the new name of the board'),
};

/** The message bar while editing a board: same places, so Back, delete and the green tile are where they always are. */
function EditorBar({ e }: { e: EditorState }) {
  const draft = useApp((s) => s.utterance);
  const name = useApp((s) => s.boards[e.boardId]?.name ?? t('Board'));
  const typing = isTyping(e);
  return (
    <div className="flex min-h-0 gap-2">
      <Tile id="u-back" label={t('Back')} {...G} order={0} disabled={e.step === 'cells'} onActivate={editorBack} className="w-[9%] text-xl" preview={t('back')}>
        <span className="text-xl">{t('◀ Back')}</span>
      </Tile>
      <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden rounded-2xl bg-panel px-5 ring-2 ring-scan/60" aria-live="polite" data-rest>
        <span className="truncate text-base text-scan">{typing && draft ? t(HINTS[e.step]) : t('Editing “{0}”', name)}</span>
        <span className={`truncate whitespace-pre leading-tight ${typing && draft ? 'text-[clamp(1.2rem,2.6vw,2.2rem)]' : 'text-[clamp(1.1rem,2vw,1.7rem)]'}`}>{typing && draft ? draft : t(HINTS[e.step])}</span>
      </div>
      <Tile id="u-backspace" label={t('Delete letter')} {...G} order={1} disabled={!typing || !draft} onActivate={backspace} className="w-[9%] text-2xl" preview={t('delete')}>
        <span className="text-3xl">⌫</span>
      </Tile>
      {typing ? (
        <Tile id="u-clear" label={t('Clear the words')} {...G} order={2} disabled={!draft} onActivate={clearUtterance} className="w-[9%] text-xl" preview={t('clear')}>
          {t('Clear')}
        </Tile>
      ) : (
        <Tile id="u-undo" label={t('Undo the last change')} {...G} order={2} disabled={!e.undo} onActivate={() => void undoEdit()} className="w-[9%] text-xl" preview={t('undo')}>
          {t('↶ Undo')}
        </Tile>
      )}
      {typing ? (
        <Tile id="u-save" label={t('Save these words')} {...G} order={3} disabled={!draft.trim()} onActivate={() => void confirmTyping()} className="w-[14%] text-2xl" bg="#2b4a3c" preview={t('save')}>
          {t('✓ Save')}
        </Tile>
      ) : (
        <Tile id="u-done" label={t('Done editing')} {...G} order={3} onActivate={stopEditing} className="w-[14%] text-2xl" bg="#2b4a3c" preview={t('done')}>
          {t('✓ Done')}
        </Tile>
      )}
    </div>
  );
}
