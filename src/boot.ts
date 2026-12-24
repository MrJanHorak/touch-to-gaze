import { t } from './i18n';
import { getApp, useApp } from './state/store';
import { listBoards, loadSettings, putBoard, saveSettings } from './storage/db';
import { getContent } from './i18n/content';
import { localeFor } from './i18n/packs';
import { isStarter } from './state/boardEditor';
import { activateLanguage, homeBoardFor, isDraft } from './state/language';
import { checkBoards, parseObf } from './obf/validate';
import { loadKeptWords } from './prediction/usage';
import { DEFAULT_SETTINGS } from './types/settings';
import { input } from './input/InputManager';
import { snooze } from './state/actions';
import { runGazeCalibration, runQuickCheck } from './state/gazeCalibrationFlow';
import { loadMessageBank, relinkRecordings } from './state/messageBank';
import { bootOfflineVoice } from './state/voiceActions';
import { bootPreparation } from './state/preparation';
import { bootListen } from './state/listen';
import { bootMail } from './state/mail';
import { initKeepAwake, keepAwake } from './util/keepAwake';
import { bootStorageProtection } from './state/storageProtection';
import type { ObfBoard } from './types/obf';

/** A damaged built-in board was replaced: put the person's recordings back on it, and say what happened. */
async function repairAfterDamage(damaged: string[]): Promise<void> {
  await relinkRecordings();
  const lost = damaged.filter((id) => !isStarter(id));
  getApp().set({
    notice: lost.length ? t('{0} saved board(s) are damaged and were left out. Restoring a backup may bring them back.', lost.length) : t('A damaged board was repaired.'),
  });
}

/** The saved language, or English if its files can't be loaded (then the person can still speak). */
async function startLanguage(): Promise<void> {
  const { locale, gender } = getApp().settings;
  try {
    await activateLanguage({ locale: locale ?? 'en-US', gender });
  } catch (err) {
    console.warn('[boot] language not available', err);
    // For now only: the choice stays saved, so the next start tries again.
    await activateLanguage({ locale: 'en-US', gender });
  }
}

/** Load persisted state, seed starter boards, start input. Works with no network. */
export async function boot(): Promise<void> {
  let boards: ObfBoard[] = [];
  let damaged: string[] = [];
  try {
    const saved = await loadSettings();
    // A first start follows the browser's language; people already using the app keep English until they choose.
    const stored = await listBoards();
    const locale = saved.locale ?? (stored.length ? 'en-US' : localeFor(navigator.languages));
    getApp().updateSettings({ ...DEFAULT_SETTINGS, ...saved, locale });
    await startLanguage();
    if (!saved.locale && isDraft(getApp().settings.locale)) getApp().set({ notice: t('This language is a first draft. Please tell us what sounds wrong.') });
    const checked = checkBoards(stored);
    boards = checked.good;
    damaged = checked.damaged;
    for (const starter of getContent().boards) {
      // Missing, or damaged and so replaced by a fresh copy.
      if (!boards.some((b) => b.id === starter.id)) {
        const b = parseObf(starter); // starter boards pass through the same validator as imports
        await putBoard(b);
        boards.push(b);
      }
    }
    loadKeptWords(getApp().settings.myWords);
  } catch (err) {
    // Storage blocked (e.g. some private modes): run from built-in boards, nothing persisted.
    console.warn('[boot] storage unavailable', err);
    if (!getApp().settings.locale) {
      getApp().updateSettings({ locale: localeFor(navigator.languages) });
      await startLanguage();
    }
    boards = getContent().boards.map((b) => parseObf(b));
    getApp().set({ notice: t('Storage unavailable: changes will not be saved on this device.') });
  }

  const byId = Object.fromEntries(boards.map((b) => [b.id, b]));
  const root = homeBoardFor(getApp().settings.rootBoardId, byId);
  getApp().updateSettings({ rootBoardId: root });
  void saveSettings(getApp().settings).catch(() => {}); // a first start's language is kept
  getApp().set({ boards: byId, boardStack: [root], settingsLoaded: true });
  // After boards are in the store, so new recordings can link to their buttons.
  await loadMessageBank();
  if (damaged.length) await repairAfterDamage(damaged);
  void bootStorageProtection();
  initKeepAwake();
  keepAwake(getApp().settings.keepScreenOn);
  // In the background: the device voice speaks until the offline voice is ready.
  bootOfflineVoice();
  bootPreparation();
  void bootListen();
  bootMail();
  // The English word list (for spelling help) loads after the first screen.

  // Persist settings on change (debounced).
  let timer: ReturnType<typeof setTimeout> | undefined;
  useApp.subscribe((s, prev) => {
    if (s.settings === prev.settings) return;
    if (s.settings.keepScreenOn !== prev.settings.keepScreenOn) keepAwake(s.settings.keepScreenOn);
    clearTimeout(timer);
    timer = setTimeout(() => void saveSettings(s.settings).catch(() => {}), 300);
  });

  input.hooks = { pause: snooze, calibrate: (kind) => void (kind === 'check' ? runQuickCheck() : runGazeCalibration()) };
  input.init();
}
