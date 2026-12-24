import { t } from '../i18n';
import { getApp } from './store';
import { GazeModel, type SavedGazeCalibration } from '../vision/gazeCalibration';
import { deleteGazeCalibration, listGazeCalibrations, saveGazeCalibration } from '../storage/db';
import { newProfileName, profileToReplace, type ProfileSummary } from '../vision/gazeProfiles';

/**
 * Saved gaze calibrations, one per position (wheelchair, bed, …), D-013/D-014.
 * Numbers only, on this device only; removed when camera consent ends and by
 * the privacy wipe. The store mirrors names and accuracy for Settings.
 */

export interface GazePosition {
  id: string;
  name: string;
  model: GazeModel;
  /** Viewport the model was fitted on; predictions scale if it changes. */
  screen: { w: number; h: number };
  errorPx: number | null;
  /** Drift correction, px. */
  bias: { x: number; y: number };
  points: number;
  createdAt: number;
  lastUsedAt: number;
}

const positions = new Map<string, GazePosition>();
let activeId: string | null = null;
/** Loaded from storage and not yet confirmed by the one-dot start-up check. */
let needsCheck = false;
let loadPromise: Promise<void> | null = null;
let loaded = false;
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const activePosition = (): GazePosition | null => (activeId ? (positions.get(activeId) ?? null) : null);
export const allPositions = (): GazePosition[] => [...positions.values()];
export const positionsNeedCheck = (): boolean => needsCheck && activeId !== null;
export const positionsLoading = (): boolean => loadPromise !== null && !loaded;

/** Load saved positions once per page. Safe to call repeatedly. */
export function loadPositions(): Promise<void> {
  loadPromise ??= listGazeCalibrations()
    .then((rows) => {
      if (positions.size) return; // calibrated while loading: keep the fresh one
      for (const { id, calibration: c } of rows) {
        const model = GazeModel.fromJSON(c.model);
        if (!model) continue; // damaged record: ignore, a new calibration will replace it
        positions.set(id, {
          id,
          name: c.name ?? t('Usual position'), // saved before positions existed
          model,
          screen: c.screen,
          errorPx: c.errorPx,
          bias: { ...c.bias },
          points: c.points,
          createdAt: c.createdAt,
          lastUsedAt: c.lastUsedAt ?? c.updatedAt,
        });
      }
      const recent = allPositions().sort((a, b) => b.lastUsedAt - a.lastUsedAt)[0];
      activeId = recent?.id ?? null;
      needsCheck = activeId !== null;
    })
    .catch(() => {}) // storage blocked: calibrate as if new
    .finally(() => {
      loaded = true;
      publish();
    });
  return loadPromise;
}

/** A new position from a full calibration. Replaces the least-used one when the list is full. */
export function addPosition(model: GazeModel, errorPx: number | null, points: number): GazePosition {
  const evict = profileToReplace(summaries());
  if (evict) deletePosition(evict, { quiet: true });
  const now = Date.now();
  const p: GazePosition = {
    id: `pos-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    name: newProfileName(allPositions().map((q) => q.name)),
    model,
    screen: { w: window.innerWidth, h: window.innerHeight },
    errorPx,
    bias: { x: 0, y: 0 },
    points,
    createdAt: now,
    lastUsedAt: now,
  };
  positions.set(p.id, p);
  activeId = p.id;
  needsCheck = false;
  persist(p.id);
  publish();
  return p;
}

/** Recalibrate the position in use: new model, same name. Falls back to adding one. */
export function replaceActiveModel(model: GazeModel, errorPx: number | null, points: number): GazePosition {
  const p = activePosition();
  if (!p) return addPosition(model, errorPx, points);
  Object.assign(p, { model, errorPx, points, screen: { w: window.innerWidth, h: window.innerHeight }, bias: { x: 0, y: 0 }, lastUsedAt: Date.now() });
  needsCheck = false;
  persist(p.id);
  publish();
  return p;
}

/** Switch to a saved position (start-up check or Settings), optionally with a fresh drift correction. */
export function activatePosition(id: string, bias?: { x: number; y: number }): void {
  const p = positions.get(id);
  if (!p) return;
  activeId = id;
  needsCheck = false;
  p.lastUsedAt = Date.now();
  if (bias) p.bias = bias;
  persist(id);
  publish();
}

/** The start-up check could not run: carry on with the position already chosen. */
export function markChecked(): void {
  needsCheck = false;
}

export function setActiveBias(bias: { x: number; y: number }, delayMs = 0): void {
  const p = activePosition();
  if (!p) return;
  p.bias = bias;
  persist(p.id, delayMs);
}

export function renamePosition(id: string, name: string): void {
  const p = positions.get(id);
  if (!p) return;
  p.name = name;
  persist(id);
  publish();
}

export function deletePosition(id: string, opts: { quiet?: boolean } = {}): void {
  positions.delete(id);
  clearTimeout(saveTimers.get(id));
  void deleteGazeCalibration(id).catch(() => {});
  if (activeId === id) {
    activeId = allPositions().sort((a, b) => b.lastUsedAt - a.lastUsedAt)[0]?.id ?? null;
  }
  if (!opts.quiet) publish();
}

/** Camera consent ended or privacy wipe: forget every position. */
export function clearAllPositions(): void {
  positions.clear();
  activeId = null;
  needsCheck = false;
  loaded = true;
  loadPromise = Promise.resolve();
  for (const t of saveTimers.values()) clearTimeout(t);
  saveTimers.clear();
  void deleteGazeCalibration().catch(() => {});
  publish();
}

/** Test helper: forget in-memory state as if the page had reloaded. */
export function resetPositionsForTests(): void {
  positions.clear();
  activeId = null;
  needsCheck = false;
  loadPromise = null;
  loaded = false;
  for (const t of saveTimers.values()) clearTimeout(t);
  saveTimers.clear();
}

function summaries(): ProfileSummary[] {
  return allPositions().map((p) => ({ id: p.id, name: p.name, errorPx: p.errorPx, lastUsedAt: p.lastUsedAt }));
}

function publish(): void {
  getApp().set({
    gazeProfiles: summaries().sort((a, b) => a.name.localeCompare(b.name)),
    gazeProfileId: activeId,
    gazeAccuracyPx: activePosition()?.errorPx ?? null,
  });
}

function persist(id: string, delayMs = 0): void {
  clearTimeout(saveTimers.get(id));
  saveTimers.set(
    id,
    setTimeout(() => {
      const p = positions.get(id);
      if (!p) return;
      const record: SavedGazeCalibration = {
        version: 1,
        createdAt: p.createdAt,
        updatedAt: Date.now(),
        screen: p.screen,
        errorPx: p.errorPx,
        bias: p.bias,
        points: p.points,
        model: p.model.toJSON(),
        name: p.name,
        lastUsedAt: p.lastUsedAt,
      };
      void saveGazeCalibration(id, record).catch(() => {});
    }, delayMs),
  );
}
