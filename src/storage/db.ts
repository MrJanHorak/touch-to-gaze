import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ObfBoard } from '../types/obf';
import type { MessageClip } from '../types/voice';
import type { Settings } from '../types/settings';

/*
 * Everything is stored on this device only. Nothing here is ever sent to a server.
 * Secrets (BYOK API keys) live in their own store so "Delete all voice clips & keys"
 * can wipe them without touching boards or settings.
 */

interface TtgDB extends DBSchema {
  boards: { key: string; value: ObfBoard };
  clips: { key: string; value: MessageClip };
  settings: { key: string; value: Partial<Settings> };
  secrets: { key: string; value: { id: string; value: string; consentedAt: number } };
  usage: { key: string; value: { text: string; count: number; lastUsed: number } };
}

const DB_NAME = 'touch-to-gaze';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<TtgDB>> | null = null;

export function db(): Promise<IDBPDatabase<TtgDB>> {
  dbPromise ??= openDB<TtgDB>(DB_NAME, DB_VERSION, {
    upgrade(d) {
      d.createObjectStore('boards', { keyPath: 'id' });
      d.createObjectStore('clips', { keyPath: 'id' });
      d.createObjectStore('settings');
      d.createObjectStore('secrets', { keyPath: 'id' });
      d.createObjectStore('usage', { keyPath: 'text' });
    },
  });
  return dbPromise;
}

/* Settings */
export async function loadSettings(): Promise<Partial<Settings>> {
  return (await (await db()).get('settings', 'settings')) ?? {};
}
export async function saveSettings(s: Settings): Promise<void> {
  await (await db()).put('settings', s, 'settings');
}

/* Boards */
export async function getBoard(id: string): Promise<ObfBoard | undefined> {
  return (await db()).get('boards', id);
}
export async function putBoard(b: ObfBoard): Promise<void> {
  await (await db()).put('boards', b);
}
export async function listBoards(): Promise<ObfBoard[]> {
  return (await db()).getAll('boards');
}

/* Message bank clips */
export async function getClip(id: string): Promise<MessageClip | undefined> {
  return (await db()).get('clips', id);
}
export async function putClip(c: MessageClip): Promise<void> {
  await (await db()).put('clips', c);
}
export async function listClips(): Promise<MessageClip[]> {
  return (await db()).getAll('clips');
}

/* Phrase usage (local learning for prediction) */
export async function bumpUsage(text: string): Promise<void> {
  const d = await db();
  const prev = await d.get('usage', text);
  await d.put('usage', { text, count: (prev?.count ?? 0) + 1, lastUsed: Date.now() });
}
export async function listUsage(): Promise<{ text: string; count: number; lastUsed: number }[]> {
  return (await db()).getAll('usage');
}

/** The one-tap privacy wipe: all personal recordings and every stored API key. */
export async function deleteAllVoiceClipsAndKeys(): Promise<{ clips: number; keys: number }> {
  const d = await db();
  const clips = await d.count('clips');
  const keys = await d.count('secrets');
  const tx = d.transaction(['clips', 'secrets'], 'readwrite');
  await Promise.all([tx.objectStore('clips').clear(), tx.objectStore('secrets').clear(), tx.done]);
  return { clips, keys };
}
