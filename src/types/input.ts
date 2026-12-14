/**
 * Input abstraction. Every access method is an InputDriver that feeds the same
 * InputManager, which owns targets, dwell, scanning and the activation gate.
 * Drivers never touch the UI directly: that is what keeps the layout invariant.
 */

export type InputMode = 'touch' | 'switch' | 'head' | 'webcam-gaze' | 'precision-dwell';

export const INPUT_MODES: readonly InputMode[] = ['touch', 'switch', 'head', 'webcam-gaze', 'precision-dwell'];

export const INPUT_MODE_LABELS: Record<InputMode, string> = {
  touch: 'Touch',
  switch: 'Switch scan',
  head: 'Head pointer',
  'webcam-gaze': 'Webcam gaze',
  'precision-dwell': 'Eye tracker / dwell',
};

/** A point in CSS pixels relative to the viewport. */
export interface ScreenPoint {
  x: number;
  y: number;
  /** 0–1 tracker confidence (e.g. face found, eyes open). Absent = 1. */
  confidence?: number;
  timestamp: number;
}

export type ActivationSource = 'click' | 'dwell' | 'switch';

/** What a driver can do. Pointer-style drivers emit points; scan drivers step/select. */
export interface InputContext {
  /** Pointer-style drivers: report where the user is pointing (or null when lost). */
  emitPoint(point: ScreenPoint | null): void;
  /** Switch drivers: advance the scan highlight. */
  scanStep(): void;
  /** Switch drivers: select the highlighted group/item. */
  scanSelect(): void;
  /** Live settings snapshot. */
  getSettings(): Readonly<import('./settings').Settings>;
}

export interface InputDriver {
  readonly mode: InputMode;
  /** Human-readable status for the UI ("Using mouse as stand-in", "Camera ready"). */
  readonly status: string;
  start(ctx: InputContext): void | Promise<void>;
  stop(): void;
}

/** Coarse gaze source (MediaPipe iris, WebEyeTrack, …). Implemented in Stage 2. */
export interface GazeProvider {
  readonly id: string;
  init(video: HTMLVideoElement): Promise<void>;
  /** Returns a viewport point or null when the eyes are not trackable this frame. */
  estimate(timestampMs: number): ScreenPoint | null;
  calibrate?(samples: { screen: ScreenPoint; features: number[] }[]): void;
  dispose(): void;
}
