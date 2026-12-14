import { useApp } from '../../state/store';
import { requiresCoarseKeyboard } from '../../input/geometry';
import { QwertyKeyboard } from './QwertyKeyboard';
import { QuadrantZoomKeyboard } from './QuadrantZoomKeyboard';
import { ZoneKeyboard } from './ZoneKeyboard';

/**
 * The only region whose contents adapt to input precision. A dense QWERTY is
 * never shown in webcam-gaze mode (~3.5° error needs ~7 cm targets at 60 cm).
 */
export function KeyboardArea() {
  const mode = useApp((s) => s.settings.inputMode);
  const style = useApp((s) => s.settings.gazeKeyboard);
  if (!requiresCoarseKeyboard(mode)) return <QwertyKeyboard />;
  return style === 'zones' ? <ZoneKeyboard /> : <QuadrantZoomKeyboard />;
}
