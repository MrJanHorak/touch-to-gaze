import { openDB, type DBSchema, type IDBPDatabase, type IDBPObjectStore, type StoreNames } from 'idb';
import type { ObfBoard } from '../types/obf';
import type { MessageClip } from '../types/voice';
import type { Settings } from '../types/settings';
import type { SavedGazeCalibration } from '../vision/gazeCalibration';
import type { BankProgress } from '../messageBank/planner';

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
  usage: { key: string; value: UsageRecord };
  /** Fitted gaze model only: numbers, never images or landmarks (docs/PRIVACY.md). */
  calibration: { key: string; value: SavedGazeCalibration };
  /** Message-bank progress: skipped / later prompts and recordings per day (D-015). */
  bank: { key: string; value: BankProgress };
  /** The person's voice sample for the offline voice (D-020). Biometric: wiped with clips. */
  voices: { key: string; value: VoiceFile };
  /** Phrases generated ahead of time in the person's offline voice (D-022). Synthetic; wiped with clips. */
  prepared: { key: string; value: PreparedPhrase; indexes: { byVoice: string } };
  /** Earlier versions of boards, so no edit or deletion is ever final (D-027). */
  /** The person's own music files (D-028). */
  tracks: { key: string; value: Track };
  boardVersions: { key: string; value: BoardVersion; indexes: { byBoard: string } };
}

export interface TrackMeta {
  id: string;
  title: string;
  addedAt: number;
}
export interface Track extends TrackMeta {
  blob: Blob;
}

export interface BoardVersion {
  /** `${boardId}@${savedAt}` */
  key: string;
  boardId: string;
  savedAt: number;
  board: ObfBoard;
}

/** A message the person has spoken, for suggestions. */
export interface UsageRecord {
  text: string;
  count: number;
  lastUsed: number;
  /** Languages it was said in, e.g. ["de"]. Missing on messages from before the app had languages (D-034). */
  langs?: string[];
}

/** One phrase generated ahead of time in an offline voice. */
export interface PreparedPhrase {
  /** preparedKey(voiceKey, text) */
  key: string;
  voiceKey: string;
  text: string;
  /** 16-bit WAV */
  blob: Blob;
  createdAt: number;
}

/** A short sample of the person's speech (16-bit WAV) that their offline voice is made from. */
export interface VoiceFile {
  id: string;
  name: string;
  /** WAV audio of the sample, up to ~20 s. */
  blob: Blob;
  createdAt: number;
  /** Made from message-bank recordings, or from a file a helper chose (old video, voicemail). */
  source?: 'bank' | 'file' | 'reading';
  /** Message-bank recordings it was made from. */
  clipIds?: string[];
  /** Who agreed to making this voice, and when (docs/PRIVACY.md). */
  consent?: { by: VoiceConsentBy; at: number };
}

/** Who gave consent for making the voice. */
export type VoiceConsentBy = 'self' | 'helper-with-permission' | 'earlier-wishes';

const DB_NAME = 'touch-to-gaze';
const DB_VERSION = 7;

let dbPromise: Promise<IDBPDatabase<TtgDB>> | null = null;

export function db(): Promise<IDBPDatabase<TtgDB>> {
  dbPromise ??= openDB<TtgDB>(DB_NAME, DB_VERSION, {
    upgrade(d, oldVersion) {
      // Additive upgrades only: existing boards, clips and settings are kept.
      if (oldVersion < 1) {
        d.createObjectStore('boards', { keyPath: 'id' });
        d.createObjectStore('clips', { keyPath: 'id' });
        d.createObjectStore('settings');
        d.createObjectStore('secrets', { keyPath: 'id' });
        d.createObjectStore('usage', { keyPath: 'text' });
      }
      if (oldVersion < 2) d.createObjectStore('calibration');
      if (oldVersion < 3) d.createObjectStore('bank');
      if (oldVersion < 4) d.createObjectStore('voices', { keyPath: 'id' });
      if (oldVersion < 5) d.createObjectStore('prepared', { keyPath: 'key' }).createIndex('byVoice', 'voiceKey');
      if (oldVersion < 6) d.createObjectStore('boardVersions', { keyPath: 'key' }).createIndex('byBoard', 'boardId');
      if (oldVersion < 7) d.createObjectStore('tracks', { keyPath: 'id' });
    },
    blocking(_current, _blocked, event) {
      // A newer version of the app was opened in another tab: let go, so that one can start.
      (event.target as IDBDatabase).close();
      dbPromise = null;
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

/** Earlier versions kept per board. */
export const MAX_BOARD_VERSIONS = 10;

async function keepVersions(versions: IDBPObjectStore<TtgDB, StoreNames<TtgDB>[], 'boardVersions', 'readwrite'>, boards: ObfBoard[]): Promise<void> {
  for (const b of boards) {
    const savedAt = Date.now();
    await versions.put({ key: `${b.id}@${savedAt}`, boardId: b.id, savedAt, board: b });
    const all = await versions.index('byBoard').getAll(b.id);
    for (const v of all.sort((x, y) => y.savedAt - x.savedAt).slice(MAX_BOARD_VERSIONS)) await versions.delete(v.key);
  }
}

/**
 * Save edited boards, all or nothing. `earlier` are boards as they were, kept as versions
 * in the same transaction, so a change is never saved without its way back.
 */
export async function saveBoards(c: { put: ObfBoard[]; remove?: string[]; earlier?: ObfBoard[] }): Promise<void> {
  const tx = (await db()).transaction(['boards', 'boardVersions'], 'readwrite');
  const done = tx.done.catch(() => {}); // an abort is reported by the error below
  try {
    await keepVersions(tx.objectStore('boardVersions'), c.earlier ?? []);
    for (const b of c.put) await tx.objectStore('boards').put(b);
    for (const id of c.remove ?? []) await tx.objectStore('boards').delete(id);
  } catch (err) {
    try {
      tx.abort();
    } catch {
      /* the browser already aborted it */
    }
    await done;
    throw err;
  }
  await tx.done;
}
/** Newest first. */
export async function listBoardVersions(): Promise<BoardVersion[]> {
  return (await (await db()).getAll('boardVersions')).sort((a, b) => b.savedAt - a.savedAt);
}

/* The person's own music */
export async function addTracks(ts: Track[]): Promise<void> {
  const tx = (await db()).transaction('tracks', 'readwrite');
  await Promise.all([...ts.map((t) => tx.store.put(t)), tx.done]);
}
export async function getTrack(id: string): Promise<Track | undefined> {
  return (await db()).get('tracks', id);
}
export async function deleteTrack(id: string): Promise<void> {
  await (await db()).delete('tracks', id);
}
/** Titles in the order they were added, one at a time so big files aren't all in memory together. */
export async function listTracks(): Promise<TrackMeta[]> {
  const out: TrackMeta[] = [];
  for (let c = await (await db()).transaction('tracks').store.openCursor(); c; c = await c.continue()) {
    const { id, title, addedAt } = c.value;
    out.push({ id, title, addedAt });
  }
  return out.sort((a, b) => a.addedAt - b.addedAt);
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
export async function deleteClip(id: string): Promise<void> {
  await (await db()).delete('clips', id);
}

/* Personal offline-voice files */
export async function listVoiceFiles(): Promise<VoiceFile[]> {
  return (await db()).getAll('voices');
}
export async function putVoiceFile(v: VoiceFile): Promise<void> {
  await (await db()).put('voices', v);
}
/** Save `v` as the only voice sample. All or nothing: if saving fails, the earlier voice is still there. */
export async function replaceVoiceFile(v: VoiceFile): Promise<void> {
  const tx = (await db()).transaction('voices', 'readwrite');
  const done = tx.done.catch(() => {}); // an abort is reported by the error below
  try {
    await tx.store.put(v);
    for (const id of await tx.store.getAllKeys()) if (id !== v.id) await tx.store.delete(id);
  } catch (err) {
    try {
      tx.abort();
    } catch {
      /* the browser already aborted it */
    }
    await done;
    throw err;
  }
  await tx.done; // rejects if the browser could not commit (e.g. disk full)
}
export async function deleteVoiceFile(id: string): Promise<void> {
  await (await db()).delete('voices', id);
}

/* Prepared phrases (D-022) */
export async function getPrepared(key: string): Promise<PreparedPhrase | undefined> {
  return (await db()).get('prepared', key);
}
export async function putPrepared(p: PreparedPhrase): Promise<void> {
  await (await db()).put('prepared', p);
}
export async function preparedKeysFor(voiceKey: string): Promise<string[]> {
  return (await db()).getAllKeysFromIndex('prepared', 'byVoice', voiceKey);
}
/** Remove prepared phrases of every voice except `keep` (or all, when null). */
export function deletePreparedExcept(keep: string | null): Promise<number> {
  return deletePreparedWhere((p) => p.voiceKey !== keep);
}
export async function deletePreparedWhere(match: (p: PreparedPhrase) => boolean): Promise<number> {
  const d = await db();
  const tx = d.transaction('prepared', 'readwrite');
  let n = 0;
  for (let c = await tx.store.openCursor(); c; c = await c.continue()) {
    if (match(c.value)) {
      await c.delete();
      n++;
    }
  }
  await tx.done;
  return n;
}

/* Message-bank progress */
export async function loadBankProgress(): Promise<BankProgress | undefined> {
  return (await db()).get('bank', 'progress');
}
export async function saveBankProgress(p: BankProgress): Promise<void> {
  await (await db()).put('bank', p, 'progress');
}

/* Secrets: keys and private links. Never logged, never in a backup. */
export async function getSecret(id: string): Promise<string | undefined> {
  return (await (await db()).get('secrets', id))?.value;
}
export async function putSecret(id: string, value: string): Promise<void> {
  await (await db()).put('secrets', { id, value, consentedAt: Date.now() });
}

/* Phrase usage (local learning for prediction) */
export async function bumpUsage(text: string, lang: string): Promise<void> {
  const tx = (await db()).transaction('usage', 'readwrite');
  const prev = await tx.store.get(text);
  // An old message keeps standing for English too, the only language there was then.
  const langs = mergeLangs(prev && !prev.langs ? ['en'] : prev?.langs, [lang]);
  await tx.store.put({ text, count: (prev?.count ?? 0) + 1, lastUsed: Date.now(), langs });
  await tx.done;
}
const mergeLangs = (a: string[] = [], b: string[] = []): string[] => [...new Set([...a, ...b])];
export async function listUsage(): Promise<UsageRecord[]> {
  return (await db()).getAll('usage');
}

/** Forget everything the person has said. */
export async function deleteUsage(): Promise<void> {
  await (await db()).clear('usage');
}

/* Gaze calibrations, one per position (D-014). Key = position id; 'gaze' is the pre-positions record. */
export const LEGACY_GAZE_KEY = 'gaze';
export async function listGazeCalibrations(): Promise<{ id: string; calibration: SavedGazeCalibration }[]> {
  const d = await db();
  const tx = d.transaction('calibration');
  const [keys, values] = await Promise.all([tx.store.getAllKeys(), tx.store.getAll()]);
  return keys.map((id, i) => ({ id: String(id), calibration: values[i]! }));
}
export async function saveGazeCalibration(id: string, c: SavedGazeCalibration): Promise<void> {
  await (await db()).put('calibration', c, id);
}
/** Delete one position, or every saved calibration when no id is given. */
export async function deleteGazeCalibration(id?: string): Promise<void> {
  const d = await db();
  if (id === undefined) await d.clear('calibration');
  else await d.delete('calibration', id);
}

/**
 * Add a backup to this device in one all-or-nothing transaction (D-026): if anything
 * fails, nothing has changed. Only adds and updates; never deletes.
 */
export async function restoreAll(r: { boards: ObfBoard[]; earlier: ObfBoard[]; clips: MessageClip[]; voice: VoiceFile | null; bank: BankProgress; settings: Settings; said: UsageRecord[] }): Promise<void> {
  const tx = (await db()).transaction(['boards', 'boardVersions', 'clips', 'voices', 'bank', 'settings', 'usage'], 'readwrite');
  const done = tx.done.catch(() => {}); // an abort is reported by the error below
  try {
    await keepVersions(tx.objectStore('boardVersions'), r.earlier);
    for (const b of r.boards) await tx.objectStore('boards').put(b);
    for (const c of r.clips) await tx.objectStore('clips').put(c);
    if (r.voice) await tx.objectStore('voices').put(r.voice);
    await tx.objectStore('bank').put(r.bank, 'progress');
    await tx.objectStore('settings').put(r.settings, 'settings');
    const usage = tx.objectStore('usage');
    for (const u of r.said) {
      const prev = await usage.get(u.text);
      await usage.put({ text: u.text, count: Math.max(prev?.count ?? 0, u.count), lastUsed: Math.max(prev?.lastUsed ?? 0, u.lastUsed), ...(prev?.langs || u.langs ? { langs: mergeLangs(prev && !prev.langs ? ['en'] : prev?.langs, u.langs ?? ['en']) } : {}) });
    }
  } catch (err) {
    try {
      tx.abort();
    } catch {
      /* the browser already aborted it */
    }
    await done;
    throw err;
  }
  await tx.done;
}

/** The one-tap privacy wipe: personal recordings, the voice sample and phrases prepared in that voice, the messages remembered for suggestions, every stored API key and the gaze calibration. */
export async function deleteAllVoiceClipsAndKeys(): Promise<{ clips: number; voices: number; messages: number; keys: number; calibration: boolean }> {
  const d = await db();
  const clips = await d.count('clips');
  const voices = await d.count('voices');
  const messages = await d.count('usage');
  const keys = await d.count('secrets');
  const calibration = (await d.count('calibration')) > 0;
  const tx = d.transaction(['clips', 'voices', 'prepared', 'secrets', 'calibration', 'bank', 'usage'], 'readwrite');
  await Promise.all([
    tx.objectStore('clips').clear(),
    tx.objectStore('voices').clear(),
    tx.objectStore('prepared').clear(),
    tx.objectStore('secrets').clear(),
    tx.objectStore('calibration').clear(),
    tx.objectStore('bank').clear(),
    tx.objectStore('usage').clear(),
    tx.done,
  ]);
  return { clips, voices, messages, keys, calibration };
}
