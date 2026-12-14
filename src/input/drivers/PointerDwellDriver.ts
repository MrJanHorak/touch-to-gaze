import type { InputContext, InputDriver, InputMode, ScreenPoint } from '../../types/input';
import { PointSmoother } from '../smoothing';

/**
 * Dwell selection driven by the system pointer. Used for `precision-dwell`
 * (external IR eye trackers / OS eye-tracking cursors move the mouse pointer),
 * and as a mouse stand-in for camera modes until Stage 2 wires MediaPipe.
 *
 * Re-emits the last point every animation frame so dwell progresses while
 * the pointer is perfectly still (which an eye tracker's cursor may be).
 */
export class PointerDwellDriver implements InputDriver {
  private ctx: InputContext | null = null;
  private last: { x: number; y: number } | null = null;
  private raf = 0;
  protected smoother: PointSmoother | null;

  constructor(
    readonly mode: InputMode,
    readonly status: string,
    smoothing?: { alpha: number; deadzonePx: number },
  ) {
    this.smoother = smoothing ? new PointSmoother(smoothing.alpha, smoothing.deadzonePx) : null;
  }

  start(ctx: InputContext): void {
    this.ctx = ctx;
    window.addEventListener('pointermove', this.onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.onLeave);
    const loop = () => {
      this.tick();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onMove);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    this.ctx?.emitPoint(null);
    this.ctx = null;
    this.last = null;
    this.smoother?.reset();
  }

  /** Hook for subclasses (e.g. simulated tracker error). */
  protected transform(p: { x: number; y: number }, _now: number): { x: number; y: number } {
    return p;
  }

  private tick(): void {
    if (!this.ctx) return;
    if (!this.last) {
      this.ctx.emitPoint(null);
      return;
    }
    const now = performance.now();
    let p = this.transform(this.last, now);
    if (this.smoother) p = this.smoother.push(p.x, p.y);
    const point: ScreenPoint = { x: p.x, y: p.y, timestamp: now };
    this.ctx.emitPoint(point);
  }

  private onMove = (e: PointerEvent) => {
    this.last = { x: e.clientX, y: e.clientY };
  };

  private onLeave = () => {
    this.last = null;
  };
}
