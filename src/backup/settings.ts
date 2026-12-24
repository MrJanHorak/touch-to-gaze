import { checkedShow } from '../media/podcasts';
import { LOCALES } from '../i18n/packs';
import { checkedStation, isCountry } from '../media/radio';
import { DEFAULT_SETTINGS, DWELL_MAX_MS, DWELL_MIN_MS, HEAD_RANGE_MAX_DEG, HEAD_RANGE_MIN_DEG, LEGACY_WISH_LABELS, type Settings } from '../types/settings';

/*
 * Which settings travel in a backup, and how they are checked on the way back in.
 * A backup file may be damaged or edited, and a bad value (a dwell time of zero, an
 * unknown keyboard) could lock the person out, so only known, sensible values pass.
 */

/**
 * Settings that belong to one device: how the person is getting in *right now* (changing
 * it under them could lock them out), camera consent (always asked again), and the screen,
 * camera and system voices.
 */
export const DEVICE_SETTINGS = [
  'inputMode',
  'cameraConsent',
  'cameraConsentAt',
  'radioConsent',
  'radioConsentAt',
  'podcastConsent',
  'podcastConsentAt',
  'podcastPlaces',
  'sendConsent',
  'sendConsentAt',
  'sendPeople',
  'reading',
  'readingAt',
  'mailSeen',
  'headInvertX',
  'viewingDistanceCm',
  'pxPerCm',
  'webVoiceURI',
  'simulateGazeError',
  'simulatedErrorDeg',
  'showTargetGeometry',
  'lastBackupAt',
] as const satisfies readonly (keyof Settings)[];

const SWITCH_SETTINGS = ['switchCount', 'scanIntervalMs', 'scanLoops', 'mouseAsSwitch'] as const satisfies readonly (keyof Settings)[];

type Check = (v: unknown) => boolean;
const between = (lo: number, hi: number): Check => (v) => typeof v === 'number' && v >= lo && v <= hi;
const oneOf = (...xs: unknown[]): Check => (v) => xs.includes(v);
const bool: Check = (v) => typeof v === 'boolean';
const textOrNull: Check = (v) => v === null || typeof v === 'string';
const numberOrNull: Check = (v) => v === null || (typeof v === 'number' && Number.isFinite(v));

/** Every setting that travels must have a check here (the type enforces it). */
const CHECKS: Record<Exclude<keyof Settings, (typeof DEVICE_SETTINGS)[number]>, Check> = {
  dwellMs: between(DWELL_MIN_MS, DWELL_MAX_MS),
  wakeHoldMs: between(1000, 4000),
  auditoryFeedback: bool,
  keepScreenOn: bool,
  switchCount: oneOf(1, 2),
  scanIntervalMs: between(500, 4000),
  scanLoops: between(1, 10),
  mouseAsSwitch: bool,
  gazeKeyboard: oneOf('quadrant', 'zones'),
  zoneCount: oneOf(4, 6, 8),
  headRangeDeg: between(HEAD_RANGE_MIN_DEG, HEAD_RANGE_MAX_DEG),
  headSteadiness: oneOf('light', 'medium', 'strong'),
  pointerKeyboard: oneOf('qwerty', 'quadrant', 'zones'),
  legacyVoiceWish: oneOf(null, ...Object.keys(LEGACY_WISH_LABELS)),
  legacyVoiceWishAt: numberOrNull,
  preparePhrases: bool,
  autoCorrect: bool,
  myWords: (v) => Array.isArray(v) && v.length <= 500 && v.every((w) => typeof w === 'string' && w.length <= 60),
  gazeAutoPauseSec: between(0, 60),
  gazeCalibrationPoints: oneOf(5, 9),
  bankDailyGoal: between(1, 100),
  voiceEngine: oneOf('webspeech', 'local-wasm', 'elevenlabs-byok'),
  offlineVoiceName: textOrNull,
  volume: between(0.1, 1),
  rate: between(0.5, 2),
  rootBoardId: (v) => typeof v === 'string',
  showPointer: bool,
  mediaVolume: between(0.1, 1),
  locale: oneOf(null, ...LOCALES),
  gender: oneOf('m', 'f'),
  mediaCountries: (v) => typeof v === 'object' && v !== null && Object.entries(v).every(([l, c]) => /^[a-z]{2}$/.test(l) && isCountry(c)),
  podcastShows: (v) => Array.isArray(v) && v.length <= 40 && v.every((s) => checkedShow(s) !== null),
  radioFavourites: (v) => Array.isArray(v) && v.length <= 40 && v.every((s) => checkedStation(s) !== null),
};

/** The settings that go into a backup. Words the person kept are private speech: only with `includeSaid`. */
export function settingsForBackup(s: Settings, includeSaid: boolean): Partial<Settings> {
  const out: Partial<Settings> = { ...s };
  for (const k of DEVICE_SETTINGS) delete out[k];
  if (!includeSaid) delete out.myWords;
  return out;
}

/** Keep only known settings with sensible values. */
export function checkedSettings(raw: unknown): Partial<Settings> {
  if (typeof raw !== 'object' || raw === null) return {};
  const src = raw as Record<string, unknown>;
  return Object.fromEntries(Object.entries(CHECKS).filter(([k, ok]) => k in src && ok(src[k])).map(([k]) => [k, src[k]])) as Partial<Settings>;
}

/** This device's settings after a restore. */
export function mergeSettings(local: Settings, backup: Partial<Settings>): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS, ...local, ...backup };
  const put = <K extends keyof Settings>(k: K) => (out[k] = local[k]);
  DEVICE_SETTINGS.forEach(put);
  // Someone working the app by switch right now keeps the switch set-up that works for them.
  if (local.inputMode === 'switch') SWITCH_SETTINGS.forEach(put);
  // The most recent statement of wishes counts.
  if (local.legacyVoiceWish && (local.legacyVoiceWishAt ?? 0) >= (backup.legacyVoiceWishAt ?? 0)) {
    put('legacyVoiceWish');
    put('legacyVoiceWishAt');
  }
  out.myWords = [...new Set([...local.myWords, ...(backup.myWords ?? [])])].slice(-500);
  return out;
}
