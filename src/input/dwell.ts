/**
 * Dwell selection state machine (pure, time-injected, unit tested).
 *
 * - Progress accumulates while the pointer stays on one target.
 * - Brief dropouts (blink, ptosis, lost frame) shorter than `graceMs` do not reset progress.
 * - After a selection the same target cannot fire again until the pointer leaves it
 *   (prevents repeated "Midas touch" activations while the user keeps looking).
 */
export interface DwellConfig {
  dwellMs: number;
  graceMs: number;
}

export interface DwellState {
  targetId: string | null;
  progress: number; // 0–1
}

export interface DwellResult extends DwellState {
  fired: string | null;
}

export class DwellController {
  private current: string | null = null;
  private startedAt = 0;
  private lastSeenAt = 0;
  private lockedId: string | null = null;
  private inDropout = false;

  constructor(public config: DwellConfig) {}

  /** Override the dwell duration for one specific target (e.g. the long wake hold). */
  durationFor: (targetId: string) => number = () => this.config.dwellMs;

  update(targetId: string | null, now: number): DwellResult {
    if (targetId !== null && targetId === this.lockedId) {
      this.current = null;
      return { targetId, progress: 0, fired: null };
    }
    if (targetId !== this.lockedId) this.lockedId = null;

    if (targetId === null) {
      if (this.current !== null && now - this.lastSeenAt <= this.config.graceMs) {
        // Hold progress through a short dropout, but do not advance it.
        this.inDropout = true;
        return { targetId: this.current, progress: this.progressAt(this.lastSeenAt), fired: null };
      }
      this.current = null;
      this.inDropout = false;
      return { targetId: null, progress: 0, fired: null };
    }

    if (targetId !== this.current) {
      this.current = targetId;
      this.startedAt = now;
    } else if (this.inDropout) {
      // Back on the same target within the grace window: pause the clock for the gap.
      this.startedAt += now - this.lastSeenAt;
    }
    this.inDropout = false;
    this.lastSeenAt = now;

    const progress = this.progressAt(now);
    if (progress >= 1) {
      this.lockedId = targetId;
      this.current = null;
      return { targetId, progress: 1, fired: targetId };
    }
    return { targetId, progress, fired: null };
  }

  /** Treat `id` as just selected (e.g. by a click) so dwell cannot fire it again until exit. */
  lock(id: string): void {
    this.lockedId = id;
    this.current = null;
  }

  reset(): void {
    this.current = null;
    this.lockedId = null;
    this.inDropout = false;
  }

  private progressAt(t: number): number {
    if (this.current === null) return 0;
    const d = Math.max(1, this.durationFor(this.current));
    return Math.min(1, Math.max(0, (t - this.startedAt) / d));
  }
}
