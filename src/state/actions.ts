import { getApp, type SettingsSection } from './store';
import { voice } from '../voice/VoiceManager';
import { input } from '../input/InputManager';
import { HeadPoseDriver } from '../input/drivers/HeadPoseDriver';
import { clearGazeCalibration, GazeDriver } from '../input/drivers/GazeDriver';
import { activatePosition, activePosition, deletePosition, renamePosition } from './gazePositions';
import { cancelGazeCalibration, runGazeCalibration } from './gazeCalibrationFlow';
import { clipForMessage } from './messageBank';
import { isMyVoiceBoard, MY_VOICE_ID } from '../messageBank/myVoiceBoard';
import { bumpUsage } from '../storage/db';
import { learnPhrase } from '../prediction/usage';
import { buttonActions, buttonText } from '../obf/validate';
import type { ObfBoard, ObfButton } from '../types/obf';
import type { InputMode } from '../types/input';

/* All user-visible behaviour lives here so every input mode triggers identical logic. */

let utteranceSpoken = false;

export function typeText(s: string): void {
  const { utterance, set } = getApp();
  // After speaking, the next keystroke starts a fresh utterance (no extra "Clear" needed).
  const base = utteranceSpoken ? '' : utterance;
  utteranceSpoken = false;
  set({ utterance: base + s });
}

export function setUtterance(s: string): void {
  utteranceSpoken = false;
  getApp().set({ utterance: s });
}

export function backspace(): void {
  utteranceSpoken = false;
  const { utterance, set } = getApp();
  set({ utterance: utterance.slice(0, -1) });
}

export function clearUtterance(): void {
  utteranceSpoken = false;
  getApp().set({ utterance: '' });
}

export function speakUtterance(): void {
  const text = getApp().utterance.trim();
  if (!text) return;
  utteranceSpoken = true;
  // If these exact words are banked, say them in the person's own recorded voice.
  void voice.say(text, clipForMessage(text));
  learnPhrase(text);
  void bumpUsage(text).catch(() => {});
}

export function stopSpeaking(): void {
  voice.stop();
}

export function currentBoard(): ObfBoard | undefined {
  const { boards, boardStack } = getApp();
  const id = boardStack[boardStack.length - 1];
  return id ? boards[id] : undefined;
}

function clipIdFor(board: ObfBoard, b: ObfButton): string | undefined {
  if (!b.sound_id) return undefined;
  return board.sounds.find((s) => s.id === b.sound_id)?.ext_ttg_clip_id;
}

export function hasAuthenticClip(board: ObfBoard, b: ObfButton): boolean {
  return !!clipIdFor(board, b);
}

/** A board tile was selected (by any input method). */
export function pressBoardButton(board: ObfBoard, b: ObfButton): void {
  if (b.load_board?.id) {
    openBoard(b.load_board.id);
    return;
  }
  const actions = buttonActions(b);
  if (actions.length) {
    for (const a of actions) runAction(a);
    return;
  }
  // Quick phrases speak immediately: no extra "Speak" selection for urgent needs.
  const text = buttonText(b);
  const clip = clipIdFor(board, b);
  if (text || clip) {
    void voice.say(text, clip);
    void bumpUsage(text).catch(() => {});
  }
}

export function runAction(a: string): void {
  if (a.startsWith('+')) return typeText(a.slice(1));
  switch (a) {
    case ':speak':
      return speakUtterance();
    case ':clear':
      return clearUtterance();
    case ':backspace':
      return backspace();
    case ':space':
      return typeText(' ');
    case ':home': {
      const { boardStack, set } = getApp();
      return set({ boardStack: boardStack.slice(0, 1) });
    }
    case 'ext_ttg_back':
      return goBack();
    case 'ext_ttg_snooze':
      return snooze();
    case 'ext_ttg_settings':
      return openSettings();
    case 'ext_ttg_message_bank':
      return openMessageBank();
  }
}

export function openBoard(id: string): void {
  const { boards, boardStack, set } = getApp();
  if (!boards[id]) {
    set({ notice: `Board "${id}" is not installed` });
    return;
  }
  set({ boardStack: [...boardStack, id], boardQuadrant: null });
}

export function goBack(): void {
  const { boardStack, set } = getApp();
  if (boardStack.length > 1) set({ boardStack: boardStack.slice(0, -1), boardQuadrant: null });
}

export function switchRootBoard(id: string): void {
  const { updateSettings, set } = getApp();
  updateSettings({ rootBoardId: id });
  set({ boardStack: [id], boardQuadrant: null });
}

/* ───────── Snooze / wake (Midas-touch protection) ───────── */

export const WAKE_CONFIRM_WINDOW_MS = 6000;

export function snooze(): void {
  voice.stop();
  cancelGazeCalibration();
  getApp().set({ snoozed: true, wakeArmedUntil: 0, settingsOpen: false, keyboardGroup: null, boardQuadrant: null });
  input.registry.popScope('settings');
  input.registry.pushScope('snooze');
}

/** Step 1: the long hold/dwell on the wake tile arms the confirm tile. */
export function armWake(): void {
  getApp().set({ wakeArmedUntil: Date.now() + WAKE_CONFIRM_WINDOW_MS });
}

/** Step 2: confirm within the window to resume. */
export function confirmWake(): void {
  if (Date.now() > getApp().wakeArmedUntil) return;
  input.registry.popScope('snooze');
  getApp().set({ snoozed: false, wakeArmedUntil: 0 });
}

/* ───────── Settings ───────── */

export function openSettings(section: SettingsSection = 'home'): void {
  input.registry.pushScope('settings');
  getApp().set({ settingsOpen: true, settingsSection: section });
}

export function closeSettings(): void {
  input.registry.popScope('settings');
  getApp().set({ settingsOpen: false, settingsSection: 'home' });
}

/** Camera consent is explicit and revocable; turning it off stops the camera at once. */
export function setCameraConsent(allow: boolean): void {
  if (!allow) {
    // Revoking consent also forgets everything learned from the camera this session.
    cancelGazeCalibration();
    clearGazeCalibration();
  }
  getApp().updateSettings({ cameraConsent: allow, cameraConsentAt: allow ? Date.now() : null });
}

/** Recalibrate the position in use (or the first one); closes Settings so the dots can be seen. */
export function calibrateGaze(): void {
  closeSettings();
  void runGazeCalibration('auto');
}

/** Calibrate a new position (e.g. "In bed") alongside the saved ones. */
export function addGazePosition(): void {
  closeSettings();
  void runGazeCalibration('new');
}

export function selectGazePosition(id: string): void {
  activatePosition(id);
  GazeDriver.active?.resetPointer();
}

export function nameGazePosition(id: string, name: string): void {
  renamePosition(id, name);
}

export function forgetGazePosition(id: string): void {
  deletePosition(id);
  // With nothing left, calibration starts by itself again when the face is seen.
  if (!activePosition()) GazeDriver.active?.allowAutoCalibration();
}

/** Re-centre the head pointer: the next steady second of looking at the middle becomes centre. */
export function recentreHead(): void {
  HeadPoseDriver.active?.recentre();
  getApp().set({ notice: 'Look at the middle of the screen for a moment' });
}

/**
 * Side tile: open the "My voice" board, or, if it is already showing, go back
 * to where the user was (same tile toggles, so it is easy to undo by gaze).
 */
export function toggleMyVoice(): void {
  const { boardStack, set } = getApp();
  const at = boardStack.findIndex(isMyVoiceBoard);
  if (at > 0) set({ boardStack: boardStack.slice(0, at), boardQuadrant: null });
  else openBoard(MY_VOICE_ID);
}

/** Open the message bank (from Settings → Voice). Closing it returns to Settings. */
export function openMessageBank(): void {
  input.registry.popScope('settings');
  input.registry.pushScope('bank');
  getApp().set({ settingsOpen: false, bankOpen: true });
}

export function closeMessageBank(): void {
  input.registry.popScope('bank');
  getApp().set({ bankOpen: false });
  openSettings('voice');
}

export function setInputMode(mode: InputMode): void {
  getApp().updateSettings({ inputMode: mode });
  getApp().set({ keyboardGroup: null, boardQuadrant: null });
}
