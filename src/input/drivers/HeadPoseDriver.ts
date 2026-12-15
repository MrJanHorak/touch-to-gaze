import type { InputContext, InputDriver, ScreenPoint } from '../../types/input';
import { faceTracker, type FaceFrame } from '../../vision/MediaPipeTracker';
import { anglesFromMatrix, CentreCalibrator, mapHeadToScreen, type HeadAngles } from '../../vision/headPose';
import { PointSmoother } from '../smoothing';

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
  // Light smoothing plus a tremor deadzone; dwell needs the pointer to sit still.
  private smoother = new PointSmoother(0.35, 3);

  get status(): string {
    return this.ctx?.getSettings().cameraConsent === false
      ? 'Head pointer needs the camera: Settings → Input → Allow camera'
      : 'Head pointer: look at the middle of the screen to centre';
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
    const smoothed = this.smoother.push(p.x, p.y);
    const point: ScreenPoint = { x: smoothed.x, y: smoothed.y, timestamp: f.timestamp, confidence: 1 };
    this.ctx.emitPoint(point);
  };
}
