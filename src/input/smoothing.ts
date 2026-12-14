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
