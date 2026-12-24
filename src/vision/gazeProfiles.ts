import { msg, t } from '../i18n';
/**
 * Saved gaze calibrations per position (D-014). Pure logic, unit-tested.
 *
 * People with ALS spend the day in different positions (wheelchair, bed,
 * recliner) and the camera sees the face differently in each. One saved
 * calibration per position, and the one-dot start-up check picks whichever
 * fits, so moving between them needs no recalibration.
 */

/** Keep the list short enough to choose from by gaze on one Settings row. */
export const MAX_PROFILES = 4;

/** Names a caregiver can pick without typing. */
export const POSITION_NAMES = [msg('Sitting up'), msg('Wheelchair'), msg('In bed'), msg('Recliner'), msg('Usual position')] as const;

export interface ProfileSummary {
  id: string;
  name: string;
  errorPx: number | null;
  lastUsedAt: number;
}

export interface CheckCandidate {
  id: string;
  /** How far this profile's prediction was from the start-up dot, px. */
  offset: { x: number; y: number };
  errorPx: number | null;
}

/**
 * Pick the saved position that best explains the start-up dot: the smallest
 * offset relative to what that profile is allowed. Null if none fits, which
 * means the user is in a new position and needs a full calibration.
 */
export function pickProfile(candidates: CheckCandidate[], tolerancePx: (errorPx: number | null) => number): CheckCandidate | null {
  let best: CheckCandidate | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const score = Math.hypot(c.offset.x, c.offset.y) / Math.max(1, tolerancePx(c.errorPx));
    if (score <= 1 && score < bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

/** Name for a newly calibrated position, until a caregiver picks a better one. */
export function newProfileName(existing: string[]): string {
  if (!existing.length) return msg('Usual position');
  for (let n = 2; ; n++) {
    const name = t('Position {0}', n);
    if (!existing.includes(name)) return name;
  }
}

/** When the list is full, the position used longest ago makes room. */
export function profileToReplace(profiles: ProfileSummary[], max = MAX_PROFILES): string | null {
  if (profiles.length < max) return null;
  return [...profiles].sort((a, b) => a.lastUsedAt - b.lastUsedAt)[0]?.id ?? null;
}
