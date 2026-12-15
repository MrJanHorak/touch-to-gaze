/**
 * Head pointer maths (R-03, D-010). Framework-free and unit-tested.
 *
 * MediaPipe's facial transformation matrix is a 4×4, column-major, in a
 * camera space with x to the right of the (unmirrored) image, y up and z
 * towards the camera. A face looking straight at the camera has its forward
 * axis (third column) pointing along +z.
 */

export interface HeadAngles {
  /** Degrees. Positive = nose towards the right of the raw camera image. */
  yaw: number;
  /** Degrees. Positive = nose up. */
  pitch: number;
}

const DEG = 180 / Math.PI;

/** Yaw and pitch of the face's forward axis, from a column-major 4×4 matrix. */
export function anglesFromMatrix(data: ArrayLike<number>): HeadAngles | null {
  if (data.length < 16) return null;
  // Third column = rotated forward vector (column-major: column j starts at 4j).
  const fx = data[8]!;
  const fy = data[9]!;
  const fz = data[10]!;
  if (!Number.isFinite(fx + fy + fz) || (fx === 0 && fy === 0 && fz === 0)) return null;
  return {
    yaw: Math.atan2(fx, fz) * DEG,
    pitch: Math.atan2(fy, Math.hypot(fx, fz)) * DEG,
  };
}

export interface HeadMapping {
  /** Head turn, in degrees from centre, that reaches the edge of the screen. */
  rangeDeg: number;
  /** Swap left/right, for cameras or mounts that flip the image. */
  invertX: boolean;
  width: number;
  height: number;
}

/**
 * Map head angles to a viewport point, relative to a calibrated centre.
 *
 * The camera faces the user, so when the user turns to *their* left their nose
 * moves to the right of the raw image (yaw > 0); the pointer should go left.
 * Vertical range is scaled by the screen's aspect so equal head movement
 * gives equal on-screen distance in both directions. Clamped to the viewport.
 */
export function mapHeadToScreen(a: HeadAngles, centre: HeadAngles, m: HeadMapping): { x: number; y: number } {
  const range = Math.max(1, m.rangeDeg);
  const dx = (a.yaw - centre.yaw) / range; // -1..1 across half the width
  const dy = (a.pitch - centre.pitch) / range;
  const half = m.width / 2;
  const sx = m.invertX ? 1 : -1;
  const x = half + sx * dx * half;
  const y = m.height / 2 - dy * half; // same px per degree as horizontal
  return { x: clamp(x, 0, m.width - 1), y: clamp(y, 0, m.height - 1) };
}

/**
 * Collects samples for automatic centring when tracking starts: the user is
 * asked to look at the middle of the screen, and the average of a short,
 * steady run of frames becomes the centre.
 */
export class CentreCalibrator {
  private samples: HeadAngles[] = [];
  constructor(
    readonly needed = 15,
    /** Max spread (degrees) allowed within the window for it to count as steady. */
    readonly maxSpreadDeg = 3,
  ) {}

  /** Returns the centre once enough steady samples are in, else null. */
  push(a: HeadAngles): HeadAngles | null {
    this.samples.push(a);
    if (this.samples.length > this.needed) this.samples.shift();
    if (this.samples.length < this.needed) return null;
    const ys = this.samples.map((s) => s.yaw);
    const ps = this.samples.map((s) => s.pitch);
    if (spread(ys) > this.maxSpreadDeg || spread(ps) > this.maxSpreadDeg) return null;
    return { yaw: mean(ys), pitch: mean(ps) };
  }

  reset(): void {
    this.samples = [];
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
function mean(v: number[]): number {
  return v.reduce((a, b) => a + b, 0) / v.length;
}
function spread(v: number[]): number {
  return Math.max(...v) - Math.min(...v);
}
