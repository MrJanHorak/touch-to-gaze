import { t } from '../i18n';
import { input } from '../input/InputManager';
import type { TargetScope } from '../input/targets';
import { cancelGazeCalibration } from './gazeCalibrationFlow';
import { stopEditing } from './boardEditor';
import { closeListen } from './listen';
import { closeSend } from './send';
import { getApp } from './store';

/*
 * After a display error: put the app back in a state where the person can speak
 * (D-025). Closing a broken screen must also release its input scope, or every
 * tile underneath would stay unselectable.
 */

export type ScreenId = 'settings' | 'bank' | 'voice' | 'snooze' | 'calibration';

const SCOPES: Record<ScreenId, TargetScope> = { settings: 'settings', bank: 'bank', voice: 'voice', snooze: 'snooze', calibration: 'calibration' };

export function closeBrokenScreen(screen: ScreenId): void {
  if (screen === 'calibration') cancelGazeCalibration();
  input.registry.popScope(SCOPES[screen]);
  getApp().set({
    ...(screen === 'settings' ? { settingsOpen: false, settingsSection: 'home' as const } : {}),
    ...(screen === 'bank' ? { bankOpen: false } : {}),
    ...(screen === 'voice' ? { voiceStudio: null } : {}),
    ...(screen === 'snooze' ? { snoozed: false, wakeArmedUntil: 0 } : {}),
    ...(screen === 'calibration' ? { calibration: null } : {}),
    notice: t('That screen had a problem, so it was closed. You can keep talking.'),
  });
}

/** "Try again" from the safe board: back to the home board with nothing half-open. The message is kept. */
export function resetWorkspaceView(): void {
  closeListen();
  closeSend();
  stopEditing(); // changes are already saved; this brings the person's message back
  const { settings, boards, set } = getApp();
  const root = boards[settings.rootBoardId] ? settings.rootBoardId : Object.keys(boards)[0];
  set({ boardStack: root ? [root] : [], keyboardGroup: null, boardQuadrant: null, autoFix: null });
}
