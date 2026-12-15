import type { InputContext, InputDriver } from '../../types/input';
import { faceTracker, type FaceFrame } from '../../vision/MediaPipeTracker';
import { extractGazeFeatures, gazeConfidence, usableEyes } from '../../vision/gazeFeatures';
import { fitGazeModel, GazeModel, leaveOnePointOutError, type CalibrationSample } from '../../vision/gazeCalibration';
import { deleteGazeCalibration, loadGazeCalibration, saveGazeCalibration } from '../../storage/db';
import { PointSmoother } from '../smoothing';

/** Keep the last good point through blinks and brief droops, so dwell carries on. */
export const GAZE_HOLD_MS = 400;
/** Minimum usable frames for one calibration target to count. */
export const MIN_SAMPLES_PER_TARGET = 8;

/** How much each dwell selection moves the drift correction towards the tile centre. */
export const SELECTION_LEARNING_RATE = 0.1;
/** Drift correction never exceeds this fraction of the shorter screen side. */
export const MAX_BIAS_FRACTION = 0.15;

interface Session {
  model: GazeModel;
  screen: { w: number; h: number };
  errorPx: number | null;
  bias: { x: number; y: number };
  points: number;
  createdAt: number;
  /** A saved model has been loaded and not yet confirmed by the start-up check. */
  needsCheck: boolean;
}

/**
 * The calibration in use. Saved on this device (numbers only, D-013) so the
 * user does not repeat the dots after every reload, and kept across driver
 * restarts. Deleted when camera consent ends and by the privacy wipe.
 */
let session: Session | null = null;
let loadStarted = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

export function clearGazeCalibration(): void {
  session = null;
  loadStarted = true; // nothing to load any more
  clearTimeout(saveTimer);
  void deleteGazeCalibration().catch(() => {});
}

export function hasGazeCalibration(): boolean {
  return session !== null;
}

/** Test helper: forget the in-memory state as if the page had reloaded. */
export function resetGazeSessionForTests(): void {
  session = null;
  loadStarted = false;
  clearTimeout(saveTimer);
}

function persist(delayMs = 0): void {
  const s = session;
  if (!s) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void saveGazeCalibration({
      version: 1,
      createdAt: s.createdAt,
      updatedAt: Date.now(),
      screen: s.screen,
      errorPx: s.errorPx,
      bias: s.bias,
      points: s.points,
      model: s.model.toJSON(),
    }).catch(() => {});
  }, delayMs);
}

/**
 * Webcam eye gaze (MediaPipe iris + eyeLook blendshapes + head pose, through a
 * per-user calibration). Handles the realities of ALS:
 * - one drooping eyelid: the model falls back to the open eye;
 * - blinks and brief losses: the last point is held for GAZE_HOLD_MS;
 * - longer losses: no point at all, and after `gazeAutoPauseSec` the app
 *   pauses, so returning gaze cannot select anything by accident;
 * - drift (new posture, moved camera, tiredness): a one-dot check at start-up
 *   and a small correction after every dwell selection.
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
  /** Saved calibration still loading: don't start a new one meanwhile. */
  private loading: Promise<void> | null = null;
  /** Recent output points, for learning from selections. */
  private recent: { x: number; y: number; t: number }[] = [];
  /** Target being collected during calibration. */
  private collecting: { point: number; x: number; y: number; count: number } | null = null;
  private samples: CalibrationSample[] = [];

  get status(): string {
    const s = this.ctx?.getSettings();
    if (s && !s.cameraConsent) return 'Webcam gaze needs the camera: Settings → Input → Allow camera';
    return session ? 'Webcam gaze' : 'Webcam gaze: calibration starts when your face is found';
  }

  start(ctx: InputContext): void {
    this.ctx = ctx;
    GazeDriver.active = this;
    if (!ctx.getSettings().cameraConsent) {
      clearGazeCalibration();
      ctx.emitPoint(null);
      return;
    }
    if (!session && !loadStarted) {
      loadStarted = true;
      const loading = loadGazeCalibration()
        .then((saved) => {
          const model = saved ? GazeModel.fromJSON(saved.model) : null;
          if (saved && model && !session) {
            session = { ...saved, model, bias: { ...saved.bias }, needsCheck: true };
          }
        })
        .catch(() => {}) // storage blocked: calibrate as if new
        .finally(() => {
          if (this.loading === loading) this.loading = null;
        });
      this.loading = loading;
    }
    this.unsubscribe = faceTracker.subscribe(this.onFrame);
  }

  /** Resolves once any saved calibration has been loaded (for tests and the flow). */
  ready(): Promise<void> {
    return this.loading ?? Promise.resolve();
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
    session = {
      model,
      screen: { w: window.innerWidth, h: window.innerHeight },
      errorPx,
      bias: { x: 0, y: 0 },
      points,
      createdAt: Date.now(),
      needsCheck: false,
    };
    persist();
    this.smoother.reset();
    this.lastGood = null;
    this.recent = [];
    this.ctx?.setStatus(this.status);
    return { ok: true, errorPx, points };
  }

  /**
   * Start-up check: how far the saved model's prediction (without drift
   * correction) lands from the dot the user looked at. Null if the eyes were
   * not seen well enough to tell.
   */
  finishCheck(x: number, y: number): { x: number; y: number } | null {
    const samples = this.samples;
    this.samples = [];
    if (!session || samples.length < MIN_SAMPLES_PER_TARGET) return null;
    const preds = samples.map((s) => this.predictRaw(s.features)).filter((p): p is { x: number; y: number } => !!p);
    if (preds.length < MIN_SAMPLES_PER_TARGET) return null;
    return { x: x - median(preds.map((p) => p.x)), y: y - median(preds.map((p) => p.y)) };
  }

  /** The check passed: use its offset as the new drift correction. */
  acceptCheck(offset: { x: number; y: number }): void {
    if (!session) return;
    session.bias = this.clampBias(offset);
    session.needsCheck = false;
    this.smoother.reset();
    persist();
  }

  /** The check could not run (eyes not seen): keep the saved calibration as it is. */
  skipCheck(): void {
    if (session) session.needsCheck = false;
  }

  savedAccuracyPx(): number | null {
    return session?.errorPx ?? null;
  }

  /**
   * After a dwell selection the user was, on average, looking at that tile.
   * Nudge the drift correction a little towards its centre. Small steps and a
   * hard cap mean a wrong selection cannot throw the pointer off.
   */
  noteSelection(rect: { left: number; top: number; width: number; height: number }): void {
    if (!session || this.collecting || !this.recent.length) return;
    const end = this.recent[this.recent.length - 1]!.t;
    const pts = this.recent.filter((p) => end - p.t <= 400);
    if (pts.length < 3) return;
    const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    session.bias = this.clampBias({
      x: session.bias.x + SELECTION_LEARNING_RATE * (cx - mx),
      y: session.bias.y + SELECTION_LEARNING_RATE * (cy - my),
    });
    this.recent = [];
    persist(2000);
  }

  /** Model prediction scaled to the current viewport, without drift correction. */
  private predictRaw(g: ReturnType<typeof extractGazeFeatures>): { x: number; y: number } | null {
    if (!session || !g) return null;
    const p = session.model.predict(g);
    if (!p) return null;
    return { x: (p.x * window.innerWidth) / session.screen.w, y: (p.y * window.innerHeight) / session.screen.h };
  }

  private clampBias(b: { x: number; y: number }): { x: number; y: number } {
    const max = MAX_BIAS_FRACTION * Math.min(window.innerWidth, window.innerHeight);
    return { x: clamp(b.x, -max, max), y: clamp(b.y, -max, max) };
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

    if (this.loading) {
      ctx.emitPoint(null);
      return;
    }

    if (!session || session.needsCheck) {
      ctx.emitPoint(null);
      // Someone who can only use their eyes cannot open Settings, so calibration
      // (or the one-dot check of a saved calibration) starts by itself.
      if (g && !this.calibrationAsked) {
        this.calibrationAsked = true;
        ctx.requestCalibration(session ? 'check' : 'full');
      }
      return;
    }

    const raw = this.predictRaw(g);
    if (raw && g) {
      const x = clamp(raw.x + session.bias.x, 0, window.innerWidth - 1);
      const y = clamp(raw.y + session.bias.y, 0, window.innerHeight - 1);
      const p = this.smoother.push(x, y);
      this.lastGood = { ...p, t: now };
      this.recent.push({ ...p, t: now });
      if (this.recent.length > 30) this.recent.shift();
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

function median(v: number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
