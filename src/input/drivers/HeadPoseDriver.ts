import { msg } from '../../i18n';
import type { InputContext, InputDriver, ScreenPoint } from '../../types/input';
import { faceTracker, type FaceFrame } from '../../vision/MediaPipeTracker';
import { anglesFromMatrix, CentreCalibrator, mapHeadToScreen, type HeadAngles } from '../../vision/headPose';
import { OneEuroPoint, STEADINESS } from '../smoothing';

/**
 * Head pointer (R-03): head turn → pointer, via MediaPipe's facial
 * transformation matrix (D-010). Centres itself on the first steady second of
 * tracking; "Centre head pointer" in Settings re-centres at any time.
 *
 * Emits null when no face is found, so dwell's dropout grace covers brief
 * losses and longer ones simply stop the pointer.
 */
export class HeadPoseDriver implements InputDriver {
  readonly mode = 'head' as const;
  /** The running driver, so Settings can ask it to re-centre. */
  static active: HeadPoseDriver | null = null;

  private ctx: InputContext | null = null;
  private unsubscribe: (() => void) | null = null;
  private centre: HeadAngles | null = null;
  private calibrator = new CentreCalibrator();
  // Adaptive smoothing: steady when nearly still (dwell), responsive when moving on purpose.
  private smoother = new OneEuroPoint();

  get status(): string {
    return this.ctx?.getSettings().cameraConsent === false
      ? msg('Head pointer needs the camera: Settings → Input → Allow camera')
      : msg('Head pointer: look at the middle of the screen to centre');
  }

  start(ctx: InputContext): void {
    this.ctx = ctx;
    HeadPoseDriver.active = this;
    if (!ctx.getSettings().cameraConsent) {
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
    if (HeadPoseDriver.active === this) HeadPoseDriver.active = null;
    this.recentre();
  }

  /** Forget the centre; the next steady second of frames sets a new one. */
  recentre(): void {
    this.centre = null;
    this.calibrator.reset();
    this.smoother.reset();
  }

  private onFrame = (f: FaceFrame | null): void => {
    if (!this.ctx) return;
    const angles = f?.matrix ? anglesFromMatrix(f.matrix) : null;
    if (!angles || !f) {
      this.ctx.emitPoint(null);
      return;
    }
    if (!this.centre) {
      this.centre = this.calibrator.push(angles);
      // Hold the pointer still in the middle while centring, so nothing is dwelled on.
      this.ctx.emitPoint(null);
      return;
    }
    const s = this.ctx.getSettings();
    const p = mapHeadToScreen(angles, this.centre, {
      rangeDeg: s.headRangeDeg,
      invertX: s.headInvertX,
      width: window.innerWidth,
      height: window.innerHeight,
    });
    const level = STEADINESS[s.headSteadiness] ?? STEADINESS.medium;
    this.smoother.configure(level.minCutoff, level.beta);
    const smoothed = this.smoother.push(p.x, p.y, f.timestamp);
    const point: ScreenPoint = { x: smoothed.x, y: smoothed.y, timestamp: f.timestamp, confidence: 1 };
    this.ctx.emitPoint(point);
  };
}
