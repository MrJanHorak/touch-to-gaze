/** Exponential moving average with a tremor deadzone, for head/gaze pointers. */
export class PointSmoother {
  private x: number | null = null;
  private y: number | null = null;

  /**
   * @param alpha 0–1, weight of the newest sample (lower = smoother, laggier)
   * @param deadzonePx movements smaller than this are ignored (tremor)
   */
  constructor(
    public alpha = 0.35,
    public deadzonePx = 0,
  ) {}

  push(x: number, y: number): { x: number; y: number } {
    if (this.x === null || this.y === null) {
      this.x = x;
      this.y = y;
    } else {
      const nx = this.x + this.alpha * (x - this.x);
      const ny = this.y + this.alpha * (y - this.y);
      if (Math.hypot(nx - this.x, ny - this.y) >= this.deadzonePx) {
        this.x = nx;
        this.y = ny;
      }
    }
    return { x: this.x, y: this.y };
  }

  reset(): void {
    this.x = null;
    this.y = null;
  }
}

/** Box–Muller standard normal. `rand` is injectable for deterministic tests. */
export function gaussian(rand: () => number = Math.random): number {
  let u = 0;
  while (u === 0) u = rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * One Euro filter (Casiez, Roussel & Vogel, CHI 2012): a low-pass filter whose
 * cut-off rises with speed. Nearly still → heavy smoothing (no jitter on a key);
 * moving on purpose → little lag. The standard choice for head and gaze pointers.
 */
export class OneEuroFilter {
  private x: number | null = null;
  private dx = 0;
  private t: number | null = null;

  /**
   * @param minCutoff Hz at rest: lower = steadier, laggier.
   * @param beta how fast the cut-off rises with speed (per unit/s).
   * @param dCutoff Hz for smoothing the speed estimate.
   */
  constructor(
    public minCutoff = 1,
    public beta = 0.01,
    public dCutoff = 1,
  ) {}

  private static alpha(cutoff: number, dt: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  /** @param t timestamp in ms */
  filter(value: number, t: number): number {
    if (this.x === null || this.t === null) {
      this.x = value;
      this.t = t;
      return value;
    }
    const dt = Math.max(1e-3, (t - this.t) / 1000);
    this.t = t;
    const rawDx = (value - this.x) / dt;
    this.dx += OneEuroFilter.alpha(this.dCutoff, dt) * (rawDx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += OneEuroFilter.alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }

  reset(): void {
    this.x = null;
    this.t = null;
    this.dx = 0;
  }
}

/** One Euro filter on both axes. */
export class OneEuroPoint {
  private fx: OneEuroFilter;
  private fy: OneEuroFilter;
  constructor(minCutoff = 1, beta = 0.01) {
    this.fx = new OneEuroFilter(minCutoff, beta);
    this.fy = new OneEuroFilter(minCutoff, beta);
  }
  configure(minCutoff: number, beta: number): void {
    this.fx.minCutoff = this.fy.minCutoff = minCutoff;
    this.fx.beta = this.fy.beta = beta;
  }
  push(x: number, y: number, t: number): { x: number; y: number } {
    return { x: this.fx.filter(x, t), y: this.fy.filter(y, t) };
  }
  reset(): void {
    this.fx.reset();
    this.fy.reset();
  }
}

export type Steadiness = 'light' | 'medium' | 'strong';

/** One Euro settings per steadiness level, for pointer positions in CSS px. */
export const STEADINESS: Record<Steadiness, { minCutoff: number; beta: number }> = {
  light: { minCutoff: 1.5, beta: 0.02 },
  medium: { minCutoff: 0.6, beta: 0.01 },
  strong: { minCutoff: 0.25, beta: 0.006 },
};

/**
 * Sticky targets: while dwelling on a target, a pointer that wobbles a little past
 * its edge stays on it. Margin = a quarter of the target's smaller side, 6–40 px.
 */
export function stickyMargin(w: number, h: number): number {
  return Math.max(6, Math.min(40, Math.min(w, h) * 0.25));
}

export function insideWithMargin(r: { left: number; top: number; right: number; bottom: number }, x: number, y: number, m: number): boolean {
  return x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
}
