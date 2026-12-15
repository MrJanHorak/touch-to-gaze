import { FaceLandmarker, FilesetResolver, type FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import { getApp, type CameraState } from '../state/store';

/**
 * One camera + one MediaPipe FaceLandmarker, shared by every camera-based
 * input (head pointer now, webcam gaze next). Everything runs in this tab:
 * frames, landmarks and blendshapes are never stored or sent anywhere
 * (docs/PRIVACY.md rule 1).
 *
 * The raw, unmirrored <video> goes to detectForVideo(); only the on-screen
 * preview is mirrored with CSS, so Left/Right blendshapes keep their meaning
 * (R-20, PRIVACY rule 2).
 */

export interface FaceFrame {
  timestamp: number;
  /** Column-major 4×4 facial transformation matrix (translation in cm). */
  matrix: number[] | null;
  /** 478 normalized landmarks (468 face + 10 iris) in raw image coordinates. */
  landmarks: { x: number; y: number; z: number }[] | null;
  /** Blendshape scores by name, e.g. eyeBlinkLeft, eyeLookInRight. */
  blendshapes: Record<string, number>;
}

type FrameListener = (f: FaceFrame | null) => void;

const BASE = import.meta.env.BASE_URL;
const WASM_PATH = `${BASE}mediapipe`; // self-hosted by scripts/copy-vision-assets.mjs (D-009)
const MODEL_PATH = `${BASE}models/face_landmarker.task`;

export class MediaPipeTracker {
  private listeners = new Set<FrameListener>();
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private landmarker: FaceLandmarker | null = null;
  private running = false;
  private frameHandle = 0;
  private lastVideoTime = -1;
  /** Bumped on every stop so a slow start can tell it was cancelled. */
  private generation = 0;

  /** Subscribe to frames; the camera starts with the first subscriber and stops with the last. */
  subscribe(fn: FrameListener): () => void {
    this.listeners.add(fn);
    if (this.listeners.size === 1) void this.start();
    return () => {
      this.listeners.delete(fn);
      if (this.listeners.size === 0) this.stop();
    };
  }

  private setState(camera: CameraState, stream: MediaStream | null = this.stream): void {
    getApp().set({ camera, cameraStream: camera === 'on' || camera === 'no-face' ? stream : null });
  }

  private async start(): Promise<void> {
    const gen = ++this.generation;
    if (!getApp().settings.cameraConsent) {
      this.setState('off');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.setState('unavailable');
      return;
    }
    this.setState('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
        audio: false,
      });
      if (gen !== this.generation) return stopStream(stream);
      this.stream = stream;

      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      if (gen !== this.generation) return;
      this.video = video;

      const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
      this.landmarker = await createLandmarker(fileset);
      if (gen !== this.generation) {
        this.landmarker.close();
        this.landmarker = null;
        return;
      }
      this.running = true;
      this.setState('no-face', stream);
      this.loop();
    } catch (err) {
      if (gen !== this.generation) return;
      const name = err instanceof DOMException ? err.name : '';
      console.warn('[camera]', name || err);
      this.teardown();
      this.setState(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' ? 'unavailable' : 'error');
    }
  }

  private loop = (): void => {
    if (!this.running || !this.video || !this.landmarker) return;
    const v = this.video;
    // Only run the model on new frames: the camera is ~30 fps, the screen may be 60–120.
    if (v.readyState >= 2 && v.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = v.currentTime;
      const now = performance.now();
      let result: FaceLandmarkerResult | null = null;
      try {
        result = this.landmarker.detectForVideo(v, now);
      } catch (err) {
        console.warn('[camera] detect failed', err);
      }
      const frame = result ? toFrame(result, now) : null;
      const state = getApp().camera;
      if (frame && state !== 'on') this.setState('on');
      if (!frame && state === 'on') this.setState('no-face');
      for (const fn of this.listeners) fn(frame);
    }
    this.frameHandle = requestAnimationFrame(this.loop);
  };

  stop(): void {
    this.generation++;
    this.teardown();
    this.setState('off');
    for (const fn of this.listeners) fn(null);
  }

  private teardown(): void {
    this.running = false;
    cancelAnimationFrame(this.frameHandle);
    this.landmarker?.close();
    this.landmarker = null;
    if (this.video) {
      this.video.pause();
      this.video.srcObject = null;
    }
    this.video = null;
    if (this.stream) stopStream(this.stream);
    this.stream = null;
    this.lastVideoTime = -1;
  }
}

async function createLandmarker(fileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>): Promise<FaceLandmarker> {
  const options = (delegate: 'GPU' | 'CPU') => ({
    baseOptions: { modelAssetPath: MODEL_PATH, delegate },
    runningMode: 'VIDEO' as const,
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  });
  try {
    return await FaceLandmarker.createFromOptions(fileset, options('GPU'));
  } catch (err) {
    // Older laptops and some Android browsers have no usable WebGL: CPU is slower but works.
    console.warn('[camera] GPU delegate unavailable, using CPU', err);
    return FaceLandmarker.createFromOptions(fileset, options('CPU'));
  }
}

function toFrame(r: FaceLandmarkerResult, timestamp: number): FaceFrame | null {
  const landmarks = r.faceLandmarks[0];
  if (!landmarks?.length) return null;
  const blendshapes: Record<string, number> = {};
  for (const c of r.faceBlendshapes[0]?.categories ?? []) blendshapes[c.categoryName] = c.score;
  return {
    timestamp,
    matrix: r.facialTransformationMatrixes[0]?.data ?? null,
    landmarks,
    blendshapes,
  };
}

function stopStream(s: MediaStream): void {
  for (const t of s.getTracks()) t.stop();
}

/** The app's single tracker. */
export const faceTracker = new MediaPipeTracker();
