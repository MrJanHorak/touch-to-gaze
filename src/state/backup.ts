import { chooseLanguage } from './language';
import { t } from '../i18n';
import { BackupError, mergeProgress, readBackup, writeBackup, type BackupData } from '../backup/format';
import { mergeSettings, settingsForBackup } from '../backup/settings';
import { relinkBoards } from '../messageBank/linking';
import { isMyVoiceBoard } from '../messageBank/myVoiceBoard';
import { dayKey } from '../messageBank/planner';
import { loadKeptWords, loadUsage } from '../prediction/usage';
import { listClips, listUsage, listVoiceFiles, restoreAll } from '../storage/db';
import type { ObfBoard } from '../types/obf';
import { downloadBlob } from '../util/download';
import { loadMessageBank, wishesNote } from './messageBank';
import { getApp } from './store';
import { protectRecordings } from './storageProtection';
import { bootOfflineVoice } from './voiceActions';

/* Backup and restore (D-026): one file, made and read on this device. Nothing is uploaded. */

const newest = <T extends { createdAt: number }>(xs: T[]): T | null => [...xs].sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;

/** Boards worth saving ("My voice" is rebuilt from the recordings). */
const ownBoards = (): ObfBoard[] => Object.values(getApp().boards).filter((b) => !isMyVoiceBoard(b.id));

/** Gather everything, build the file, and read it back to prove it can be restored. */
export async function makeBackup(includeSaid: boolean): Promise<Blob> {
  const { settings, bankProgress } = getApp();
  const data: BackupData = {
    createdAt: Date.now(),
    boards: ownBoards(),
    clips: await listClips(),
    voice: newest(await listVoiceFiles()),
    bank: bankProgress,
    settings: settingsForBackup(settings, includeSaid),
    said: includeSaid ? await listUsage() : null,
  };
  const blob = await writeBackup(data, wishesNote(settings.legacyVoiceWish, settings.legacyVoiceWishAt));
  // A backup that turns out to be unreadable months later is worse than none.
  const back = await readBackup(blob);
  if (back.clips.length !== data.clips.length || back.boards.length !== data.boards.length || !back.voice !== !data.voice) throw new BackupError(t('The backup did not pass its check. Please try again.'));
  return blob;
}

export async function saveBackup(includeSaid: boolean): Promise<boolean> {
  try {
    const at = Date.now();
    const blob = await makeBackup(includeSaid);
    downloadBlob(blob, `${t('Touch to Gaze backup')} ${dayKey()}.zip`);
    getApp().updateSettings({ lastBackupAt: at });
    getApp().set({ notice: t('Backup made and checked. Look in Downloads, then copy it to a USB stick or another computer.') });
    return true;
  } catch (err) {
    console.warn('[backup] failed', err);
    getApp().set({ notice: err instanceof BackupError ? err.message : t('Could not make the backup. This device may be out of space or memory.') });
    return false;
  }
}

/** Open a chosen file and check all of it. Nothing on the device changes. */
export async function openBackup(file: Blob): Promise<{ ok: true; data: BackupData } | { ok: false; message: string }> {
  try {
    return { ok: true, data: await readBackup(file) };
  } catch (err) {
    console.warn('[backup] could not read', err);
    return { ok: false, message: err instanceof BackupError ? err.message : t('That file could not be opened.') };
  }
}

/**
 * Add a checked backup to this device, all or nothing. Recordings and a voice already
 * here are kept; boards and settings come from the backup, except the settings that
 * belong to this device (see backup/settings.ts).
 */
export async function restoreBackup(d: BackupData): Promise<boolean> {
  const app = getApp();
  try {
    const [localClips, localVoice] = [await listClips(), newest(await listVoiceFiles())];
    const have = new Set(localClips.map((c) => c.id));
    const clips = d.clips.filter((c) => !have.has(c.id));
    const byId = new Map([...ownBoards(), ...d.boards.filter((b) => !isMyVoiceBoard(b.id))].map((b) => [b.id, b]));
    // Recordings from both places answer on every board that has their words.
    const boards = relinkBoards([...byId.values()], [...localClips, ...clips]);
    const settings = mergeSettings(app.settings, d.settings);
    if (!byId.has(settings.rootBoardId)) settings.rootBoardId = app.settings.rootBoardId;
    // On a new device, everything here now is in that backup already.
    if (!localClips.length) settings.lastBackupAt = Math.max(settings.lastBackupAt ?? 0, d.createdAt);
    const voice = localVoice ? null : d.voice;
    const bank = mergeProgress(app.bankProgress, d.bank);

    // Boards about to be replaced by a different one stay available under Earlier versions (D-027).
    const now = JSON.stringify;
    const earlier = ownBoards().filter((b) => now(boards.find((x) => x.id === b.id)) !== now(b));

    await restoreAll({ boards, earlier, clips, voice, bank, settings, said: d.said ?? [] });

    // Saved. Now show it, without a reload that would interrupt a conversation.
    getApp().set({
      settings,
      boards: Object.fromEntries(boards.map((b) => [b.id, b])),
      boardStack: [settings.rootBoardId],
      boardQuadrant: null,
      keyboardGroup: null,
    });
    await loadMessageBank();
    await loadUsage();
    loadKeptWords(settings.myWords);
    void protectRecordings();
    bootOfflineVoice();
    // Its language, with the boards, keyboard and voice that belong to it.
    if (settings.locale) await chooseLanguage({ locale: settings.locale });
    const keptOwn = localVoice && d.voice && localVoice.id !== d.voice.id;
    getApp().set({ notice: t('Restored. {0} recording(s) added.{1}', clips.length, keptOwn ? t(' This device already had a voice, so that one was kept.') : '') });
    return true;
  } catch (err) {
    console.warn('[backup] restore failed', err);
    getApp().set({ notice: t('Could not restore, so nothing was changed. This device may be out of space.') });
    return false;
  }
}

/** Recordings made since the last backup (all of them if there never was one). */
export function recordingsSinceBackup(clips: { createdAt: number }[], lastBackupAt: number | null): number {
  return clips.filter((c) => c.createdAt > (lastBackupAt ?? -Infinity)).length;
}
