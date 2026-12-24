import { useEffect, useRef, useState } from 'react';
import { allowed, BUTTON_COLOURS, buttonAt } from '../obf/edit';
import { buttonText } from '../obf/validate';
import {
  boardName,
  chooseColour,
  chooseLink,
  chooseRecording,
  deleteBoard,
  earlierVersions,
  editableBoards,
  editBoard,
  goTo,
  isStarter,
  makeHome,
  openShared,
  removeChosen,
  shareBoard,
  stopEditing,
  useVersion as bringBack,
  type EditorState,
} from '../state/boardEditor';
import { isOwnVoice } from '../state/messageBank';
import { useApp } from '../state/store';
import type { BoardVersion } from '../storage/db';
import { voice } from '../voice/VoiceManager';
import { TileMenu, type MenuItem } from './TileMenu';

/** The board editor's menus, in the keyboard's place (D-027). */
export function BoardEditorPanel({ e }: { e: EditorState }) {
  const file = useRef<HTMLInputElement>(null);
  const items = useItems(e).map((it) =>
    // Browsers open a file picker only from a real tap or click, so this one is for a helper.
    it.id === 'open-file' ? { ...it, act: () => file.current?.click() } : it,
  );
  return (
    <div className="min-h-0">
      <input
        ref={file}
        type="file"
        accept=".obf,.obz,application/json,application/zip"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(ev) => {
          const f = ev.target.files?.[0];
          ev.target.value = '';
          if (f) void openShared(f);
        }}
      />
      <TileMenu name="Edit the board" prefix="ed" place={`${e.step}|${e.boardId}|${String(e.cell)}`} items={items} />
    </div>
  );
}

function useItems(e: EditorState): MenuItem[] {
  const boards = useApp((s) => s.boards);
  const clips = useApp((s) => s.bankClips);
  const home = useApp((s) => s.settings.rootBoardId);
  const [versions, setVersions] = useState<BoardVersion[]>([]);
  useEffect(() => {
    if (e.step === 'versions') void earlierVersions().then(setVersions);
  }, [e.step]);

  const board = boards[e.boardId];
  if (!board) return [];
  const b = e.cell && buttonAt(board, e.cell);
  const can = allowed(board, b);
  const sound = b?.sound_id ? board.sounds.find((s) => s.id === b.sound_id)?.ext_ttg_clip_id : undefined;

  switch (e.step) {
    case 'cells':
      return [
        { id: 'board', label: 'This board…', sub: 'Name, home board, share, delete', act: () => goTo('board') },
        { id: 'boards', label: 'Another board…', sub: `${editableBoards(boards).length} boards`, act: () => goTo('boards') },
        { id: 'new', label: '＋ New board', act: () => goTo('new') },
        { id: 'versions', label: 'Earlier versions…', sub: 'Bring back a board', act: () => goTo('versions') },
      ];
    case 'board':
      return [
        { id: 'rename', label: 'Rename this board', act: () => goTo('rename') },
        { id: 'home', label: home === e.boardId ? 'This is the home board' : 'Make it the home board', selected: home === e.boardId, disabled: home === e.boardId, act: makeHome },
        { id: 'share', label: 'Share this board…', sub: 'For a therapist or another app', act: () => goTo('share') },
        { id: 'open-file', label: 'Open a shared board', sub: 'For a helper to choose the file', act: () => {} },
        // The starter boards hold the urgent needs, so they can be changed but not deleted.
        { id: 'delete', label: 'Delete this board…', sub: isStarter(e.boardId) ? 'Built-in boards stay' : undefined, disabled: isStarter(e.boardId), bg: '#5a2a2a', act: () => goTo('delete') },
      ];
    case 'boards':
      return editableBoards(boards).map((x) => ({ id: `to-${x.id}`, label: boardName(x), sub: x.id === home ? 'Home board' : undefined, selected: x.id === e.boardId, act: () => editBoard(x.id) }));
    case 'versions':
      return versions.length
        ? versions.map((v) => ({ id: `v-${v.key}`, label: boardName(v.board), sub: `${boards[v.boardId] ? 'As it was' : 'Deleted'} ${new Date(v.savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`, act: () => void bringBack(v) }))
        : [{ id: 'none', label: 'No earlier versions yet', sub: 'They are kept when a board changes', disabled: true, act: () => {} }];
    case 'share':
      return [
        { id: 'share-plain', label: 'Without recordings', sub: 'Words and layout only', act: () => void shareBoard(false) },
        { id: 'share-voice', label: 'With my recordings', sub: 'Anyone with the file can hear them', act: () => void shareBoard(true) },
      ];
    case 'delete':
      // Keep takes the place just looked at; the delete tile sits elsewhere (D-004).
      return [
        { id: 'keep', label: 'Keep it', act: () => goTo('board') },
        { id: 'delete-yes', label: `Yes, delete “${boardName(board)}”`, bg: '#7a2e2e', act: () => void deleteBoard() },
      ];
    case 'cell':
      return [
        { id: 'words', label: b && !b.load_board ? 'Change the words' : 'Type words', sub: b && !b.load_board ? `Says: ${buttonText(b)}` : undefined, disabled: !can.words, act: () => goTo('words') },
        { id: 'recording', label: sound ? 'Change the recording' : 'Use a recording', sub: sound ? 'Now: a recording' : clips.length ? `${clips.length} to choose from` : 'None recorded yet', disabled: !can.recording || !clips.length, act: () => goTo('recording') },
        { id: 'link', label: 'Open a board…', sub: b?.load_board ? `Now: ${b.load_board.name ?? 'a board'}` : undefined, disabled: !can.place, act: () => goTo('link') },
        { id: 'name', label: 'Short name', sub: 'Shown on the button', disabled: !b || !can.words, act: () => goTo('name') },
        { id: 'colour', label: 'Colour', disabled: !b || !can.colour, act: () => goTo('colour') },
        { id: 'move', label: 'Move', sub: 'Then choose the new place', disabled: !b || !can.place, act: () => goTo('move') },
        { id: 'hear', label: '🔊 Hear it', disabled: !b || !!b.load_board || !buttonText(b), act: () => b && void voice.say(buttonText(b), sound) },
        { id: 'remove', label: 'Remove', sub: 'Undo brings it back', bg: '#5a2a2a', disabled: !b || !can.place, act: () => void removeChosen() },
      ];
    case 'recording':
      return [
        ...[...clips]
          .sort((x, y) => y.createdAt - x.createdAt)
          .map((c) => ({
            id: `clip-${c.id}`,
            label: c.text,
            sub: !isOwnVoice(c) ? 'Came with a shared board' : c.kind === 'yours' ? 'Own words' : undefined,
            selected: c.id === sound,
            // Heard as it is chosen, so nobody has to guess which recording it was.
            act: () => {
              void chooseRecording(c);
              void voice.say(c.text, c.id);
            },
          })),
        ...(sound ? [{ id: 'clip-none', label: 'No recording', sub: 'Use the speaking voice', act: () => void chooseRecording(null) }] : []),
      ];
    case 'colour':
      return BUTTON_COLOURS.map((c) => ({ id: `colour-${c.name.toLowerCase()}`, label: c.name, bg: c.value, selected: b?.background_color === c.value, act: () => void chooseColour(c.value) }));
    case 'link':
      return [
        { id: 'link-new', label: '＋ A new board', sub: 'Make it and open it from here', act: () => goTo('new') },
        ...editableBoards(boards)
          .filter((x) => x.id !== e.boardId)
          .map((x) => ({ id: `link-${x.id}`, label: boardName(x), selected: b?.load_board?.id === x.id, act: () => void chooseLink(x) })),
      ];
    case 'move':
      return [{ id: 'move-stay', label: 'Leave it where it is', act: () => goTo('cell') }];
    default:
      return [{ id: 'stop', label: 'Done', act: stopEditing }];
  }
}
