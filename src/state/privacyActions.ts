import { t } from '../i18n';
import { deleteAllVoiceClipsAndKeys, deletePreparedWhere, deleteUsage } from '../storage/db';
import { clearGazeCalibration } from '../input/drivers/GazeDriver';
import { forgetLearned } from '../prediction/usage';
import { voice } from '../voice/VoiceManager';
import { afterRecordingsWiped } from './messageBank';
import { afterKeysWiped } from './send';
import { preparedTextsToKeep, preparer } from './preparation';
import { afterVoiceFilesWiped } from './voiceActions';
import { getApp } from './store';

/** Forget what the person has said, in memory and in settings (storage is cleared by the caller). */
function forgetInMemory(): void {
  forgetLearned();
  getApp().updateSettings({ myWords: [] });
}

/**
 * "Forget what I've said": the messages kept for suggestions, words kept from
 * auto-correct, and the audio prepared ahead of time for those messages.
 * Recordings, the person's voice, boards and other settings stay.
 */
export async function forgetSpokenMessages(): Promise<boolean> {
  try {
    await deleteUsage();
    forgetInMemory();
    // Stop the phrase being prepared now (it may be one of those messages), then remove their audio.
    preparer.reset();
    const keep = preparedTextsToKeep();
    await deletePreparedWhere((p) => !keep.has(p.text));
    getApp().set({ notice: t('Forgotten. Suggestions start fresh from here.') });
    return true;
  } catch {
    getApp().set({ notice: t('Could not delete: storage unavailable.') });
    return false;
  } finally {
    // Look at storage again: what was known to be prepared may be gone.
    preparer.reset();
    preparer.kick();
  }
}

/** The one-confirm privacy wipe: recordings, voice, spoken messages, keys and gaze calibration. */
export async function wipePersonalData(): Promise<boolean> {
  voice.stop();
  try {
    const r = await deleteAllVoiceClipsAndKeys();
    forgetInMemory();
    clearGazeCalibration();
    getApp().updateSettings({ podcastPlaces: [] });
    await afterRecordingsWiped();
    afterVoiceFilesWiped();
    afterKeysWiped();
    getApp().set({
      notice: t('Deleted {0} voice clip(s), {1} voice file(s), {2} remembered message(s), {3} key(s){4} from this device.', r.clips, r.voices, r.messages, r.keys, r.calibration ? t(' and the gaze calibration') : ''),
    });
    return true;
  } catch {
    getApp().set({ notice: t('Could not delete: storage unavailable.') });
    return false;
  }
}
