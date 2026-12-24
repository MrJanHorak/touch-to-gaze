import { loadDictionary } from './prediction/dictionary';
import { getApp, useApp } from './state/store';
import { listBoards, loadSettings, putBoard, saveSettings } from './storage/db';
import { STARTER_BOARDS } from './obf/starterBoards';
import { parseObf } from './obf/validate';
import { loadUsage, loadKeptWords } from './prediction/usage';
import { DEFAULT_SETTINGS } from './types/settings';
import { input } from './input/InputManager';
import { snooze } from './state/actions';
import { runGazeCalibration, runQuickCheck } from './state/gazeCalibrationFlow';
import { loadMessageBank } from './state/messageBank';
import { bootOfflineVoice } from './state/voiceActions';
import { bootPreparation } from './state/preparation';
import { bootStorageProtection } from './state/storageProtection';
import type { ObfBoard } from './types/obf';

/** Load persisted state, seed starter boards, start input. Works with no network. */
export async function boot(): Promise<void> {
  let boards: ObfBoard[] = [];
  try {
    const saved = await loadSettings();
    getApp().updateSettings({ ...DEFAULT_SETTINGS, ...saved });
    boards = await listBoards();
    for (const starter of STARTER_BOARDS) {
      if (!boards.some((b) => b.id === starter.id)) {
        const b = parseObf(starter); // starter boards pass through the same validator as imports
        await putBoard(b);
        boards.push(b);
      }
    }
    await loadUsage();
    loadKeptWords(getApp().settings.myWords);
  } catch (err) {
    // Storage blocked (e.g. some private modes): run from built-in boards, nothing persisted.
    console.warn('[boot] storage unavailable', err);
    boards = STARTER_BOARDS.map((b) => parseObf(b));
    getApp().set({ notice: 'Storage unavailable: changes will not be saved on this device.' });
  }

  const byId = Object.fromEntries(boards.map((b) => [b.id, b]));
  const root = byId[getApp().settings.rootBoardId] ? getApp().settings.rootBoardId : DEFAULT_SETTINGS.rootBoardId;
  getApp().set({ boards: byId, boardStack: [root], settingsLoaded: true });
  // After boards are in the store, so new recordings can link to their buttons.
  await loadMessageBank();
  void bootStorageProtection();
  // In the background: the device voice speaks until the offline voice is ready.
  bootOfflineVoice();
  bootPreparation();
  // The English word list (for spelling help) loads after the first screen.
  void loadDictionary();

  // Persist settings on change (debounced).
  let t: ReturnType<typeof setTimeout> | undefined;
  useApp.subscribe((s, prev) => {
    if (s.settings === prev.settings) return;
    clearTimeout(t);
    t = setTimeout(() => void saveSettings(s.settings).catch(() => {}), 300);
  });

  input.hooks = { pause: snooze, calibrate: (kind) => void (kind === 'check' ? runQuickCheck() : runGazeCalibration()) };
  input.init();
}
