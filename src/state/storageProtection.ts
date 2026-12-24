import { protectStorage, storageProtection } from '../storage/persist';
import { listVoiceFiles } from '../storage/db';
import { getApp } from './store';

/** Something irreplaceable was just saved: ask the browser never to clear it by itself. */
export async function protectRecordings(): Promise<void> {
  if (getApp().storageProtection === 'protected') return;
  getApp().set({ storageProtection: await protectStorage() });
}

/** At start-up: ask again if there are recordings or a voice; otherwise only look, so nobody is asked needlessly. */
export async function bootStorageProtection(): Promise<void> {
  const voices = await listVoiceFiles().catch(() => []);
  if (getApp().bankClips.length || voices.length) await protectRecordings();
  else getApp().set({ storageProtection: await storageProtection() });
}
