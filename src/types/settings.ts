import { msg } from '../i18n';
import type { Place, Show } from '../media/podcasts';
import type { Station } from '../media/radio';
import type { Person } from '../send/types';
import type { InputMode } from './input';
import type { VoiceEngineId } from './voice';

export type LegacyVoiceWish = 'delete-all' | 'keep-recordings' | 'keep-all' | 'decide-later';

export const LEGACY_WISH_LABELS: Record<LegacyVoiceWish, string> = {
  'delete-all': msg('Delete my voice and my recordings'),
  'keep-recordings': msg('Keep my real recordings for my family; delete the made voice'),
  'keep-all': msg('Keep my voice and my recordings for my family'),
  'decide-later': msg('I will decide later'),
};

export type GazeKeyboardStyle = 'quadrant' | 'zones';
export type KeyboardStyle = 'qwerty' | GazeKeyboardStyle;

export interface Settings {
  inputMode: InputMode;

  /* Dwell & Midas-touch protection */
  dwellMs: number; // 300–1500, default 500
  /** How long the wake tile must be dwelled/held before the confirm step appears. */
  wakeHoldMs: number;
  auditoryFeedback: boolean;

  /** Never let the screen go dark by itself (R-34). */
  keepScreenOn: boolean;

  /* Switch scanning */
  switchCount: 1 | 2;
  scanIntervalMs: number;
  /** Auto-scan loops through a group this many times before backing out. */
  scanLoops: number;
  /** Treat any mouse click as the select switch (for click-emulating switch adapters). */
  mouseAsSwitch: boolean;

  /* Keyboard geometry */
  gazeKeyboard: GazeKeyboardStyle;
  zoneCount: 4 | 6 | 8;

  /* Viewing geometry (used to size targets for the active input precision) */
  viewingDistanceCm: number;
  /** CSS pixels per physical centimetre on this screen (calibratable). */
  pxPerCm: number;

  /* Camera (head pointer, webcam gaze). Off until a person agrees (docs/PRIVACY.md). */
  cameraConsent: boolean;
  /** When consent was given (ms since epoch), for the record shown in Privacy. */
  cameraConsentAt: number | null;
  /** Head turn in degrees that reaches the screen edge: smaller = less movement needed. */
  headRangeDeg: number;
  /** Swap left/right for cameras or mounts that flip the image. */
  headInvertX: boolean;
  /** Head pointer smoothing: steadier = less jitter, a little more lag. */
  headSteadiness: import('../input/smoothing').Steadiness;
  /** Keyboard for head pointer and eye-tracker modes: compact, or larger keys in two steps. */
  pointerKeyboard: 'qwerty' | GazeKeyboardStyle;
  /**
   * What the person wants to happen to their voice after their death (R-22). A recorded
   * statement of wishes for family; the app cannot act on it. null = not decided yet.
   */
  legacyVoiceWish: LegacyVoiceWish | null;
  legacyVoiceWishAt: number | null;
  /** Prepare likely phrases in the offline voice while idle, so they play instantly (D-022). */
  preparePhrases: boolean;
  /** Fix obvious typing slips when a word is finished (never names already used). */
  autoCorrect: boolean;
  /** Words the person kept after undoing an auto-correction (names, own words); never corrected again. */
  myWords: string[];

  /** Webcam gaze: pause after this many seconds without usable gaze (0 = never). */
  gazeAutoPauseSec: number;
  /** Webcam gaze: calibration targets. 5 is quicker for tired days; 9 is more accurate. */
  gazeCalibrationPoints: 5 | 9;

  /** Message bank: how many recordings to suggest per day before resting (D-015). */
  bankDailyGoal: number;

  /** Language and region of the app, e.g. "de-AT"; null = not chosen yet (D-030). */
  locale: string | null;
  /** How the person speaks of themselves, where it changes the words (fatigué / fatiguée). */
  gender: 'm' | 'f';
  /** Volume of music and radio, separate from the voice. */
  mediaVolume: number;
  /** Radio uses the internet, so only after an informed yes (R-30); asked again on every device. */
  radioConsent: boolean;
  radioConsentAt: number | null;
  /** The country chosen for radio and podcasts, by app language ({ de: 'AT' }); otherwise the app's region (D-041). */
  mediaCountries: Record<string, string>;
  radioFavourites: Station[];
  /** Podcasts use another directory, so they need their own yes (D-032). */
  podcastConsent: boolean;
  podcastConsentAt: number | null;
  podcastShows: Show[];
  /** How far the person got in each episode, newest first. Private: stays on this device. */
  podcastPlaces: Place[];

  /** Sending messages as email from the person's own account (D-036). The link itself is with the keys. */
  sendConsent: boolean;
  sendConsentAt: number | null;
  sendPeople: Person[];
  /** Showing emails from those people here (D-037). Part of the standard set-up, and can be turned off. */
  reading: 'off' | 'on';
  readingAt: number | null;
  /** Emails opened here, newest last. */
  mailSeen: string[];

  /** When a backup was last saved from this device (D-026). */
  lastBackupAt: number | null;

  /* Voice */
  voiceEngine: VoiceEngineId;
  webVoiceURI: string | null;
  /** Offline voice to speak with: 'mine', a built-in voice name, or null = the person's own if made, else the standard voice. */
  offlineVoiceName: string | null;
  volume: number;
  rate: number;

  /* Boards */
  rootBoardId: string;

  /* Developer */
  simulateGazeError: boolean;
  simulatedErrorDeg: number;
  showPointer: boolean;
  showTargetGeometry: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  inputMode: 'touch',
  dwellMs: 500,
  wakeHoldMs: 1500,
  auditoryFeedback: false,
  keepScreenOn: true,
  switchCount: 1,
  scanIntervalMs: 1200,
  scanLoops: 2,
  mouseAsSwitch: false,
  gazeKeyboard: 'quadrant',
  zoneCount: 6,
  viewingDistanceCm: 60,
  pxPerCm: 37.8, // CSS reference pixel (96 dpi); calibrate per screen
  cameraConsent: false,
  cameraConsentAt: null,
  headRangeDeg: 20,
  headInvertX: false,
  headSteadiness: 'medium',
  pointerKeyboard: 'qwerty',
  autoCorrect: true,
  myWords: [],
  preparePhrases: true,
  legacyVoiceWish: null,
  legacyVoiceWishAt: null,
  gazeAutoPauseSec: 15,
  gazeCalibrationPoints: 9,
  bankDailyGoal: 10,
  lastBackupAt: null,
  mediaVolume: 0.5,
  locale: null,
  gender: 'm',
  radioConsent: false,
  radioConsentAt: null,
  mediaCountries: {},
  radioFavourites: [],
  podcastConsent: false,
  podcastConsentAt: null,
  podcastShows: [],
  podcastPlaces: [],
  sendConsent: false,
  sendConsentAt: null,
  sendPeople: [],
  reading: 'off',
  readingAt: null,
  mailSeen: [],
  voiceEngine: 'webspeech',
  webVoiceURI: null,
  offlineVoiceName: null,
  volume: 1,
  rate: 1,
  rootBoardId: 'ttg-daily-care',
  simulateGazeError: false,
  simulatedErrorDeg: 3.5,
  showPointer: true,
  showTargetGeometry: false,
};

export const DWELL_MIN_MS = 300;
export const DWELL_MAX_MS = 1500;

export const HEAD_RANGE_MIN_DEG = 5;
export const HEAD_RANGE_MAX_DEG = 30;
