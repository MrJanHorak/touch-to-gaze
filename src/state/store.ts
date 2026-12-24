import { create } from 'zustand';
import { DEFAULT_SETTINGS, type Settings } from '../types/settings';
import type { ObfBoard } from '../types/obf';
import type { MailState } from './mail';
import type { SendState } from './send';
import { SCRIPT_VERSION } from '../send/gmail';
import { INITIAL_OFFLINE_VOICE } from '../voice/engines/PocketEngine';

/** off → starting → on ⇄ no-face; denied / unavailable / error are terminal until retried. */
export type CameraState = 'off' | 'starting' | 'on' | 'no-face' | 'denied' | 'unavailable' | 'error';

export type SettingsSection = 'home' | 'input' | 'positions' | 'timing' | 'voice' | 'boards' | 'language' | 'developer' | 'privacy';

export interface AppState {
  settings: Settings;
  settingsLoaded: boolean;

  boards: Record<string, ObfBoard>;
  /** Navigation stack of board ids; last = current. */
  boardStack: string[];

  utterance: string;
  /** The message has been spoken: it is shown dimmed, and the next letter starts a new one (D-018). */
  utteranceSpoken: boolean;
  speaking: boolean;

  snoozed: boolean;
  /** Wake step 1 done: confirm tile is live until this time. */
  wakeArmedUntil: number;

  settingsOpen: boolean;
  settingsSection: SettingsSection;

  /** Gaze keyboards: currently expanded letter group (null = top level). */
  keyboardGroup: string | null;
  /** Webcam gaze: phrase-board quadrant zoomed to full size (null = overview). R-05a. */
  boardQuadrant: number | null;

  /* Input feedback (written by InputManager) */
  focusId: string | null;
  focusProgress: number;
  scanIds: string[];
  scanLevel: 'groups' | 'items';
  pointer: { x: number; y: number } | null;
  driverStatus: string;

  notice: string | null;

  /** Camera lifecycle, shown by the always-visible camera indicator. */
  camera: CameraState;
  /** Gaze calibration in progress: which target is showing (null = not calibrating). */
  calibration: { kind: 'full' | 'check'; index: number; total: number; x: number; y: number; collecting: boolean; eyesMissing: boolean } | null;
  /** Held-out calibration error in CSS px for this session (null = not calibrated). Memory only. */
  gazeAccuracyPx: number | null;
  /** Message bank (D-015): recordings (metadata only) and progress. */
  bankClips: import('./messageBank').ClipMeta[];
  bankProgress: import('../messageBank/planner').BankProgress;
  bankOpen: boolean;
  /** The step-by-step "Make my voice" screen; `start` = which step it opened on. */
  voiceStudio: { start: 'consent' | 'wishes' } | null;
  /** Editing a board on the main screen (D-027); null = normal use. */
  editor: import('./boardEditor').EditorState | null;
  /** The last automatic spelling fix, while it can still be undone (shown as "keep …" in the strip). */
  autoFix: { after: string; restore: string; original: string; fixed: string } | null;

  /** Saved gaze positions (names and accuracy only) and which one is in use. */
  gazeProfiles: import('../vision/gazeProfiles').ProfileSummary[];
  gazeProfileId: string | null;

  /** Offline voice (Pocket TTS) download / load state, voices, the person's own voice and the speed check. */
  offlineVoice: import('../voice/engines/PocketEngine').OfflineVoiceState;

  /** Phrases prepared ahead of time in the offline voice: how many of how many (D-022). */
  prepared: import('../voice/PhrasePreparer').PreparerProgress;

  /** Whether the browser promised not to clear this device's recordings by itself (null = not checked yet). */
  storageProtection: import('../storage/persist').StorageProtection | null;

  /** Music and radio (D-028). */
  listen: import('./listen').ListenState;
  /** Sending messages (D-036). */
  send: SendState;
  /** Emails from the people on the list (D-037). Memory only. */
  mail: MailState;

  /** The live stream while `camera` is 'on' or 'no-face' (for the on-screen preview only). */
  cameraStream: MediaStream | null;

  updateSettings: (patch: Partial<Settings>) => void;
  set: (patch: Partial<AppState>) => void;
}

export const useApp = create<AppState>()((set) => ({
  settings: DEFAULT_SETTINGS,
  settingsLoaded: false,
  boards: {},
  boardStack: [],
  utterance: '',
  utteranceSpoken: false,
  speaking: false,
  snoozed: false,
  wakeArmedUntil: 0,
  settingsOpen: false,
  settingsSection: 'home',
  keyboardGroup: null,
  boardQuadrant: null,
  focusId: null,
  focusProgress: 0,
  scanIds: [],
  scanLevel: 'groups',
  pointer: null,
  driverStatus: '',
  notice: null,
  camera: 'off',
  cameraStream: null,
  offlineVoice: INITIAL_OFFLINE_VOICE,
  prepared: { done: 0, total: 0, active: false },
  calibration: null,
  gazeAccuracyPx: null,
  bankClips: [],
  bankProgress: { skipped: [], later: [], days: {} },
  bankOpen: false,
  voiceStudio: null,
  autoFix: null,
  editor: null,
  storageProtection: null,
  listen: { open: false, view: 'home', now: null, state: 'stopped', tracks: [], found: { title: '', status: 'done', stations: [] }, shows: { title: '', status: 'done', list: [] }, episodes: { show: null, status: 'done', list: [], from: 'podcasts' } },
  send: { open: false, view: 'off', to: null, place: 0, message: null, problem: null, answering: null },
  mail: { list: [], shown: [], openId: null, checkedAt: null, checking: false, problem: null, version: SCRIPT_VERSION, media: {}, mediaAt: 0 },
  gazeProfiles: [],
  gazeProfileId: null,
  updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  set: (patch) => set(patch),
}));

export const getApp = useApp.getState;
