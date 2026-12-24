import { msg } from '../../i18n';
import type { InputDriver } from '../../types/input';

/** Direct selection: tiles handle taps/clicks themselves via InputManager.activate(). */
export class TouchDriver implements InputDriver {
  readonly mode = 'touch' as const;
  readonly status = msg('Tap a tile to select');
  start(): void {}
  stop(): void {}
}
