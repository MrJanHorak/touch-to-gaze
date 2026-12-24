import { msg } from '../../i18n';
import type { InputContext, InputDriver } from '../../types/input';

/**
 * 1- and 2-switch access. Most USB switch interfaces emulate Space / Enter.
 *  - 1 switch: any switch press = select; the InputManager auto-scans.
 *  - 2 switches: Space = step, Enter = select.
 * Key repeat is ignored and presses closer than `debounceMs` are dropped
 * (tremor / spasticity guard).
 */
export class SwitchDriver implements InputDriver {
  readonly mode = 'switch' as const;
  private ctx: InputContext | null = null;
  private lastPress = 0;
  private debounceMs = 180;

  get status(): string {
    const s = this.ctx?.getSettings();
    return s?.switchCount === 2 ? 'Space = next, Enter = select' : msg('Press your switch to start / select');
  }

  start(ctx: InputContext): void {
    this.ctx = ctx;
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    window.addEventListener('pointerdown', this.onPointer, true);
  }

  stop(): void {
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    window.removeEventListener('pointerdown', this.onPointer, true);
    this.ctx = null;
  }

  private isSwitchKey(e: KeyboardEvent): boolean {
    return e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter';
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.ctx || !this.isSwitchKey(e)) return;
    // Stop the browser from also "clicking" the focused button.
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    const now = performance.now();
    if (now - this.lastPress < this.debounceMs) return;
    this.lastPress = now;
    const two = this.ctx.getSettings().switchCount === 2;
    if (two && e.code === 'Space') this.ctx.scanStep();
    else this.ctx.scanSelect();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (this.isSwitchKey(e)) e.preventDefault();
  };

  private onPointer = (e: PointerEvent) => {
    if (!this.ctx?.getSettings().mouseAsSwitch) return;
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    if (now - this.lastPress < this.debounceMs) return;
    this.lastPress = now;
    this.ctx.scanSelect();
  };
}
