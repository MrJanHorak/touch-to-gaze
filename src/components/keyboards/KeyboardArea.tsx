import { useApp } from '../../state/store';
import { requiresCoarseKeyboard } from '../../input/geometry';
import { isTyping } from '../../state/boardEditor';
import { BoardEditorPanel } from '../BoardEditorPanel';
import { QwertyKeyboard } from './QwertyKeyboard';
import { QuadrantZoomKeyboard } from './QuadrantZoomKeyboard';
import { ZoneKeyboard } from './ZoneKeyboard';

/**
 * The only region whose contents adapt to input precision. A dense QWERTY is
 * never shown in webcam-gaze mode (~3.5° error needs ~7 cm targets at 60 cm).
 */
export function KeyboardArea() {
  const mode = useApp((s) => s.settings.inputMode);
  const gazeStyle = useApp((s) => s.settings.gazeKeyboard);
  const pointerStyle = useApp((s) => s.settings.pointerKeyboard);
  const editor = useApp((s) => s.editor);
  if (editor && !isTyping(editor)) return <BoardEditorPanel e={editor} />;
  // Head pointer and eye trackers may choose larger keys; coarse webcam gaze never gets QWERTY.
  const style = requiresCoarseKeyboard(mode) ? gazeStyle : mode === 'head' || mode === 'precision-dwell' ? pointerStyle : 'qwerty';
  if (style === 'qwerty') return <QwertyKeyboard />;
  return style === 'zones' ? <ZoneKeyboard /> : <QuadrantZoomKeyboard />;
}
