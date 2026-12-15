import type { InputContext, InputDriver } from '../../types/input';
import { faceTracker, type FaceFrame } from '../../vision/MediaPipeTracker';
import { extractGazeFeatures, gazeConfidence, usableEyes } from '../../vision/gazeFeatures';
import { fitGazeModel, leaveOnePointOutError, type CalibrationSample, type GazeModel } from '../../vision/gazeCalibration';
import { PointSmoother } from '../smoothing';

/** Keep the last good point through blinks and brief droops, so dwell carries on. */
export const GAZE_HOLD_MS = 400;
/** Minimum usable frames for one calibration target to count. */
export const MIN_SAMPLES_PER_TARGET = 8;

/**
 * The calibrated model for this session. Kept in memory only, never stored or
 * sent (docs/PRIVACY.md rule 1), and kept across driver restarts so changing a
 * setting does not force a new calibration. Cleared when camera consent ends.
 */
let sessionModel: GazeModel | null = null;

export function clearGazeCalibration(): void {
  sessionModel = null;
}

export function hasGazeCalibration(): boolean {
  return sessionModel !== null;
}

/**
 * Webcam eye gaze (MediaPipe iris + eyeLook blendshapes + head pose, through a
 * per-user calibration). Handles the realities of ALS:
 * - one drooping eyelid: the model falls back to the open eye;
 * - blinks and brief losses: the last point is held for GAZE_HOLD_MS;
 * - longer losses: no point at all, and after `gazeAutoPauseSec` the app
 *   pauses, so returning gaze cannot select anything by accident.
 */
export class GazeDriver implements InputDriver {
  readonly mode = 'webcam-gaze' as const;
  static active: GazeDriver | null = null;

  private ctx: InputContext | null = null;
  private unsubscribe: (() => void) | null = null;
  private smoother = new PointSmoother(0.25, 4);
  private lastGood: { x: number; y: number; t: number } | null = null;
  private lostSince: number | null = null;
  private pauseRequested = false;
  private calibrationAsked = false;
  /** Target being collected during calibration. */
  private collecting: { point: number; x: number; y: number; count: number } | null = null;
  private samples: CalibrationSample[] = [];

  get status(): string {
    const s = this.ctx?.getSettings();
    if (s && !s.cameraConsent) return 'Webcam gaze needs the camera: Settings → Input → Allow camera';
    return sessionModel ? 'Webcam gaze' : 'Webcam gaze: calibration starts when your face is found';
  }

  start(ctx: InputContext): void {
    this.ctx = ctx;
    GazeDriver.active = this;
    if (!ctx.getSettings().cameraConsent) {
      clearGazeCalibration();
      ctx.emitPoint(null);
      return;
    }
    this.unsubscribe = faceTracker.subscribe(this.onFrame);
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.ctx?.emitPoint(null);
    this.ctx = null;
    this.collecting = null;
    if (GazeDriver.active === this) GazeDriver.active = null;
  }

  /* ───────── calibration (driven by state/gazeCalibrationFlow.ts) ───────── */

  beginCalibration(): void {
    this.samples = [];
    this.collecting = null;
  }

  beginTarget(point: number, x: number, y: number): void {
    this.collecting = { point, x, y, count: 0 };
  }

  /** Stop collecting for the current target; returns how many usable frames it got. */
  endTarget(): number {
    const n = this.collecting?.count ?? 0;
    if (this.collecting && n < MIN_SAMPLES_PER_TARGET) {
      const p = this.collecting.point;
      this.samples = this.samples.filter((s) => s.point !== p);
    }
    this.collecting = null;
    return n;
  }

  /** Fit the model from the collected samples. Returns the held-out error in px, or null on failure. */
  finishCalibration(): { ok: boolean; errorPx: number | null; points: number } {
    const points = new Set(this.samples.map((s) => s.point)).size;
    const model = points >= 4 ? fitGazeModel(this.samples) : null;
    const errorPx = model ? leaveOnePointOutError(this.samples) : null;
    this.samples = [];
    if (!model) return { ok: false, errorPx: null, points };
    sessionModel = model;
    this.smoother.reset();
    this.lastGood = null;
    this.ctx?.setStatus(this.status);
    return { ok: true, errorPx, points };
  }

  cancelCalibration(): void {
    this.samples = [];
    this.collecting = null;
  }

  /* ───────── frames ───────── */

  private onFrame = (f: FaceFrame | null): void => {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = f?.timestamp ?? performance.now();
    const g = f ? extractGazeFeatures(f) : null;

    if (this.collecting) {
      if (g && usableEyes(g)) {
        this.samples.push({ point: this.collecting.point, x: this.collecting.x, y: this.collecting.y, features: g });
        this.collecting.count++;
      }
      ctx.emitPoint(null);
      return;
    }

    if (!sessionModel) {
      ctx.emitPoint(null);
      // Someone who can only use their eyes cannot open Settings, so calibration starts by itself.
      if (g && !this.calibrationAsked) {
        this.calibrationAsked = true;
        ctx.requestCalibration();
      }
      return;
    }

    const raw = g ? sessionModel.predict(g) : null;
    if (raw && g) {
      const x = clamp(raw.x, 0, window.innerWidth - 1);
      const y = clamp(raw.y, 0, window.innerHeight - 1);
      const p = this.smoother.push(x, y);
      this.lastGood = { ...p, t: now };
      this.lostSince = null;
      this.pauseRequested = false;
      ctx.setStatus('Webcam gaze');
      ctx.emitPoint({ x: p.x, y: p.y, timestamp: now, confidence: gazeConfidence(g) });
      return;
    }

    // No usable gaze this frame: blink, drooping lids, looking away or no face.
    this.lostSince ??= now;
    if (this.lastGood && now - this.lastGood.t <= GAZE_HOLD_MS) {
      ctx.emitPoint({ x: this.lastGood.x, y: this.lastGood.y, timestamp: now, confidence: 1 });
      return;
    }
    ctx.emitPoint(null);
    this.smoother.reset();
    ctx.setStatus(f ? 'Can’t see your eyes' : 'Can’t see your face');
    const limit = ctx.getSettings().gazeAutoPauseSec * 1000;
    if (limit > 0 && !this.pauseRequested && now - this.lostSince >= limit) {
      this.pauseRequested = true;
      ctx.requestPause();
    }
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
