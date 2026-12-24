import { useApp } from '../../state/store';
import { requiresCoarseKeyboard } from '../../input/geometry';
import { isTyping } from '../../state/boardEditor';
import { closeListen } from '../../state/listen';
import { closeSend } from '../../state/send';
import { ErrorBoundary } from '../ErrorBoundary';
import { ListenPanel } from '../ListenPanel';
import { SendPanel } from '../SendPanel';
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
  const listening = useApp((s) => s.listen.open);
  const sending = useApp((s) => s.send.open);
  if (editor && !isTyping(editor)) return <BoardEditorPanel e={editor} />;
  if (listening && !editor)
    return (
      <ErrorBoundary onError={closeListen}>
        <ListenPanel />
      </ErrorBoundary>
    );
  if (sending && !editor)
    return (
      <ErrorBoundary onError={closeSend}>
        <SendPanel />
      </ErrorBoundary>
    );
  // Head pointer and eye trackers may choose larger keys; coarse webcam gaze never gets QWERTY.
  const style = requiresCoarseKeyboard(mode) ? gazeStyle : mode === 'head' || mode === 'precision-dwell' ? pointerStyle : 'qwerty';
  if (style === 'qwerty') return <QwertyKeyboard />;
  return style === 'zones' ? <ZoneKeyboard /> : <QuadrantZoomKeyboard />;
}
