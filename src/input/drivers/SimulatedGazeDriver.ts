import { t } from '../../i18n';
import type { InputMode } from '../../types/input';
import { errorRadiusCm } from '../geometry';
import { gaussian } from '../smoothing';
import { PointerDwellDriver } from './PointerDwellDriver';

/**
 * Developer tool: the mouse, degraded to behave like a consumer webcam tracker.
 * Error = slowly wandering bias (drift / head-pose change) + per-frame jitter,
 * scaled so the mean radial error ≈ `errorDeg` at `distanceCm`, then EMA-smoothed
 * the way a real gaze pipeline would be. Lets you test the Quadrant Zoom and
 * zone keyboards with a mouse on day one.
 */
export class SimulatedGazeDriver extends PointerDwellDriver {
  private bias = { x: 0, y: 0 };
  private lastT = 0;
  readonly radiusPx: number;

  constructor(
    mode: InputMode,
    errorDeg: number,
    distanceCm: number,
    pxPerCm: number,
    private rand: () => number = Math.random,
  ) {
    super(mode, t('Simulated webcam gaze (±{0}° at {1} cm), using the mouse', errorDeg, distanceCm), {
      alpha: 0.3,
      deadzonePx: 1,
    });
    this.radiusPx = errorRadiusCm(errorDeg, distanceCm) * pxPerCm;
  }

  protected override transform(p: { x: number; y: number }, now: number): { x: number; y: number } {
    // Mean of a 2-D Rayleigh distribution is σ·√(π/2) ≈ 1.25σ.
    const sigma = this.radiusPx / 1.25;
    const dt = this.lastT ? Math.min(0.1, (now - this.lastT) / 1000) : 0.016;
    this.lastT = now;
    // Ornstein–Uhlenbeck bias: reverts to 0 over ~3 s, stationary sd ≈ 0.8σ.
    const theta = 1 / 3;
    const bSd = 0.8 * sigma;
    const k = Math.sqrt(2 * theta * dt) * bSd;
    this.bias.x += -theta * this.bias.x * dt + k * gaussian(this.rand);
    this.bias.y += -theta * this.bias.y * dt + k * gaussian(this.rand);
    const jitter = 0.6 * sigma;
    return {
      x: p.x + this.bias.x + jitter * gaussian(this.rand),
      y: p.y + this.bias.y + jitter * gaussian(this.rand),
    };
  }
}
