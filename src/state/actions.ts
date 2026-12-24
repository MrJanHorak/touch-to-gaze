import { YES_NO } from '../obf/edit';
import { otherAddress } from '../i18n/content';
import { currentLanguage, currentLocale, t } from '../i18n';
import { getApp, type SettingsSection } from './store';
import { voice } from '../voice/VoiceManager';
import { input } from '../input/InputManager';
import { HeadPoseDriver } from '../input/drivers/HeadPoseDriver';
import { clearGazeCalibration, GazeDriver } from '../input/drivers/GazeDriver';
import { activatePosition, activePosition, deletePosition, renamePosition } from './gazePositions';
import { cancelGazeCalibration, runGazeCalibration } from './gazeCalibrationFlow';
import { clipForMessage, isOwnVoice } from './messageBank';
import { isMyVoiceBoard, MY_VOICE_ID } from '../messageBank/myVoiceBoard';
import { bumpUsage } from '../storage/db';
import { getVocabulary, keepWord, learnPhrase, learnedPhrases } from '../prediction/usage';
import { autoCorrectWord } from '../prediction/autocorrect';
import { matchesInitials } from '../prediction/abbreviation';
import { getContent } from '../i18n/content';
import { buttonActions, buttonText } from '../obf/validate';
import type { ObfBoard, ObfButton } from '../types/obf';
import type { InputMode } from '../types/input';

/* All user-visible behaviour lives here so every input mode triggers identical logic. */

/** The last automatic spelling fix, so an immediate backspace can undo it. */

/** All words on the installed boards (e.g. names on a family board), so they count as known words. */
export function boardWords(): string[] {
  const out: string[] = [];
  for (const b of Object.values(getApp().boards)) for (const btn of b.buttons) out.push(btn.vocalization ?? btn.label ?? '');
  return out;
}

type AppFix = ReturnType<typeof getApp>['autoFix'];

/** Fix an obvious slip in the word at the end of `text`, if auto-correct is on. */
function correctLastWord(text: string): { text: string; original: string; fixed: string } | null {
  if (!getApp().settings.autoCorrect) return null;
  const m = /([\p{L}']+)$/u.exec(text);
  if (!m?.[1]) return null;
  const word = m[1];
  // A compact abbreviation such as "inw" is not a misspelling.
  if (word.length <= 6 && [...learnedPhrases, ...getContent().phrases].some((p) => matchesInitials(word.toLowerCase(), p))) return null;
  const fixed = autoCorrectWord(word, getVocabulary(boardWords()));
  if (!fixed || fixed === word) return null;
  return { text: text.slice(0, text.length - word.length) + fixed, original: word, fixed };
}

export function typeText(s: string): void {
  const { utterance, set } = getApp();
  // After speaking, the next keystroke starts a fresh utterance (no extra "Clear" needed).
  let base = getApp().utteranceSpoken ? '' : utterance;
  getApp().set({ utteranceSpoken: false });
  let autoFix: AppFix = null;
  if (s === ' ') {
    const fix = correctLastWord(base);
    if (fix) {
      autoFix = { after: fix.text + s, restore: base + s, original: fix.original, fixed: fix.fixed };
      base = fix.text;
    }
  }
  set({ utterance: base + s, autoFix });
}

/** Put whole words at the end of the message, with spaces around them. */
function addWords(words: string): void {
  const { utterance, utteranceSpoken, set } = getApp();
  const base = utteranceSpoken ? '' : utterance;
  set({ utterance: `${base}${base && !/\s$/.test(base) ? ' ' : ''}${words.trim()} `, utteranceSpoken: false, autoFix: null });
}

export function setUtterance(s: string): void {
  getApp().set({ utteranceSpoken: false });
  getApp().set({ utterance: s, autoFix: null });
}

export function backspace(): void {
  getApp().set({ utteranceSpoken: false });
  const { utterance, set, autoFix } = getApp();
  // Backspace right after an automatic fix puts back exactly what was typed (without
  // the space), and remembers that word so it is not "fixed" again.
  if (autoFix && utterance === autoFix.after) {
    undoAutoFix();
    set({ utterance: getApp().utterance.replace(/ $/, '') });
    return;
  }
  set({ utterance: utterance.slice(0, -1), autoFix: null });
}

/**
 * "Keep <word>": undo the last automatic fix and remember the word for good
 * (saved on this device), so it is never changed again.
 */
export function undoAutoFix(): void {
  const { utterance, autoFix, settings, updateSettings, set } = getApp();
  if (!autoFix || utterance !== autoFix.after) return;
  const word = autoFix.original.toLowerCase();
  keepWord(word);
  if (!settings.myWords.includes(word)) updateSettings({ myWords: [...settings.myWords, word].slice(-500) });
  set({ utterance: autoFix.restore, autoFix: null });
}

export function clearUtterance(): void {
  getApp().set({ utteranceSpoken: false });
  getApp().set({ utterance: '', autoFix: null });
}

export function speakUtterance(): void {
  let text = getApp().utterance.trim();
  if (!text) return;
  // A last word left unfinished (no space yet) gets the same slip check before it is spoken.
  const fix = correctLastWord(text);
  if (fix) {
    text = fix.text;
    getApp().set({ utterance: text });
  }
  getApp().set({ autoFix: null });
  getApp().set({ utteranceSpoken: true });
  // If these exact words are banked, say them in the person's own recorded voice.
  void voice.say(text, clipForMessage(text));
  // Said politely this once: suggestions still start from du / tu (D-031).
  const other = otherAddress(text);
  const usual = other && !other.polite ? other.text : text;
  learnPhrase(usual);
  void bumpUsage(usual, currentLanguage()).catch(() => {});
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
  const id = clipIdFor(board, b);
  const clip = id && getApp().bankClips.find((c) => c.id === id);
  return !!id && (!clip || isOwnVoice(clip));
}

/** Same language as the app: use the app's region. Otherwise the board's own. */
export function spokenLocale(board: ObfBoard): string {
  const own = board.locale?.replace('_', '-');
  return own && own.slice(0, 2) !== currentLanguage() ? own : currentLocale();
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
  // On a board of sentence parts the words go into the message. Yes, No and the person's own recordings always speak.
  if (board.ext_ttg_tiles_to_message && text && !clip && !YES_NO.has(b.id) && !YES_NO.has(text.toLowerCase())) return addWords(text);
  if (text || clip) {
    // A board in another language is spoken in that language.
    const locale = spokenLocale(board);
    void voice.say(text, clip, locale);
    void bumpUsage(text, locale.slice(0, 2)).catch(() => {});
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
    set({ notice: t('Board "{0}" is not installed', id) });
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
  getApp().set({ notice: t('Look at the middle of the screen for a moment') });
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
