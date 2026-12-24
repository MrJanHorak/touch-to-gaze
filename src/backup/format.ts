import { msg, t } from '../i18n';
import JSZip from 'jszip';
import { dayKey, type BankProgress } from '../messageBank/planner';
import { parseObf } from '../obf/validate';
import type { UsageRecord, VoiceFile } from '../storage/db';
import type { ObfBoard } from '../types/obf';
import type { Settings } from '../types/settings';
import type { MessageClip } from '../types/voice';
import { blobBytes } from '../util/blobBytes';
import { safeName } from '../util/download';
import { checkedSettings } from './settings';

/*
 * The backup file (D-026): an ordinary .zip, so a family can still open it and play the
 * recordings if this app is ever gone. Pure: no app state, no storage.
 *
 *   READ ME.txt             plain-language explanation
 *   backup.json             everything except the audio
 *   recordings/0001 ….wav   the person's recordings
 *   voice/….wav             the sample their voice is made from
 *
 * Never included: API keys, gaze calibration, camera consent.
 */

export const BACKUP_FORMAT = 'touch-to-gaze-backup';
export const BACKUP_VERSION = 1;

export interface BackupData {
  createdAt: number;
  boards: ObfBoard[];
  clips: MessageClip[];
  voice: VoiceFile | null;
  bank: BankProgress;
  settings: Partial<Settings>;
  /** Messages the person has spoken; null when they chose to leave them out. */
  said: UsageRecord[] | null;
}

/** A message that can be shown to the person as it is. */
export class BackupError extends Error {}

const NOT_A_BACKUP = msg('That file is not a Touch to Gaze backup.');
const DAMAGED = msg('That backup file is damaged or incomplete, so nothing was changed. Try another copy.');

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strings = (v: unknown): string[] => list(v).filter((x): x is string => typeof x === 'string');
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

const readme = (d: BackupData): string =>
  [
    t('Touch to Gaze backup'),
    t('Made on {0}', dayKey(new Date(d.createdAt))),
    '',
    t('To use it: open Touch to Gaze on the new device, then Settings > Boards & backup > Restore a backup, and choose this .zip file as it is.'),
    '',
    t('The "recordings" folder holds real recordings of the person’s voice. They play in any audio player.'),
    '',
    t('PRIVATE: this file is not locked. Anyone who has it can hear the recordings and could copy the voice. Keep it somewhere safe.'),
    '',
  ].join('\r\n');

export async function writeBackup(d: BackupData, wishes: string | null = null): Promise<Blob> {
  const zip = new JSZip();
  zip.file('READ ME.txt', readme(d));
  if (wishes) zip.file(`${t('My wishes for my voice')}.txt`, wishes);
  const clips: Json[] = [];
  for (const [i, { blob, ...meta }] of [...d.clips].sort((a, b) => a.createdAt - b.createdAt).entries()) {
    const ext = meta.mimeType.includes('wav') ? 'wav' : safeName(meta.mimeType.split('/')[1]?.split(';')[0] ?? 'audio');
    const file = `recordings/${String(i + 1).padStart(4, '0')} ${safeName(meta.text ?? meta.label)}.${ext}`;
    zip.file(file, await blobBytes(blob));
    clips.push({ ...meta, file });
  }
  let voice: Json | null = null;
  if (d.voice) {
    const { blob, ...meta } = d.voice;
    const file = 'voice/sample.wav';
    zip.file(file, await blobBytes(blob));
    voice = { ...meta, file };
  }
  const { createdAt, boards, bank, settings, said } = d;
  zip.file('backup.json', JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, createdAt, boards, clips, voice, bank, settings, said }));
  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
}

/** Open and check a backup completely before anything on the device is touched. Throws BackupError. */
export async function readBackup(file: Blob): Promise<BackupData> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(await blobBytes(file), { checkCRC32: true });
  } catch (err) {
    // A real backup that was cut short or altered, or not a zip at all.
    throw new BackupError(t(/corrupt/i.test(String(err)) ? DAMAGED : NOT_A_BACKUP));
  }
  const entry = zip.file('backup.json');
  if (!entry) throw new BackupError(t(NOT_A_BACKUP));
  let raw: unknown;
  try {
    raw = JSON.parse(await entry.async('string'));
  } catch {
    throw new BackupError(t(DAMAGED));
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) throw new BackupError(t(NOT_A_BACKUP));
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) throw new BackupError(t('That backup was made by a newer version of the app. Update the app here first.'));

  const audio = async (path: unknown, type: string): Promise<Blob> => {
    const f = typeof path === 'string' ? zip.file(path) : null;
    if (!f) throw new BackupError(t(DAMAGED));
    const bytes = await f.async('uint8array');
    if (!bytes.length) throw new BackupError(t(DAMAGED));
    // Only ever treated as sound, whatever the file claims to be.
    return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: /^audio\/[\w.+-]+$/.test(type) ? type : 'audio/wav' });
  };

  try {
    const clips: MessageClip[] = [];
    for (const c of list(raw.clips)) {
      if (!isObj(c) || !str(c.id)) throw new BackupError(t(DAMAGED));
      const mimeType = str(c.mimeType)?.split(';')[0] ?? 'audio/wav';
      const text = str(c.text) ?? str(c.label) ?? t('Recording');
      clips.push({
        id: c.id as string,
        label: str(c.label) ?? text,
        text,
        blob: await audio(c.file, mimeType),
        mimeType,
        createdAt: num(c.createdAt) ?? 0,
        durationMs: num(c.durationMs),
        promptId: str(c.promptId),
        category: str(c.category),
        match: Array.isArray(c.match) ? strings(c.match) : undefined,
        kind: c.kind === 'yours' ? 'yours' : 'say',
        source: c.source === 'imported' || c.source === 'shared' ? c.source : 'recorded',
      });
    }
    let voice: VoiceFile | null = null;
    if (isObj(raw.voice)) {
      const v = raw.voice;
      if (!str(v.id)) throw new BackupError(t(DAMAGED));
      const k = isObj(v.consent) ? v.consent : null;
      const by = k?.by;
      voice = {
        id: v.id as string,
        name: str(v.name) ?? t('My voice'),
        blob: await audio(v.file, 'audio/wav'),
        createdAt: num(v.createdAt) ?? 0,
        ...(v.source === 'bank' || v.source === 'file' || v.source === 'reading' ? { source: v.source } : {}),
        ...(Array.isArray(v.clipIds) ? { clipIds: strings(v.clipIds) } : {}),
        // The record of who agreed to this voice travels with it.
        ...(by === 'self' || by === 'helper-with-permission' || by === 'earlier-wishes' ? { consent: { by, at: num(k?.at) ?? 0 } } : {}),
      };
    }
    const b = isObj(raw.bank) ? raw.bank : {};
    return {
      createdAt: num(raw.createdAt) ?? 0,
      boards: list(raw.boards).map(parseObf),
      clips,
      voice,
      bank: {
        skipped: strings(b.skipped),
        later: strings(b.later),
        days: Object.fromEntries(Object.entries(isObj(b.days) ? b.days : {}).filter((e): e is [string, number] => num(e[1]) !== undefined)),
      },
      settings: checkedSettings(raw.settings),
      said: Array.isArray(raw.said)
        ? raw.said.flatMap((u) => (isObj(u) && str(u.text) && num(u.count) ? [{ text: u.text as string, count: u.count as number, lastUsed: num(u.lastUsed) ?? 0, ...(Array.isArray(u.langs) ? { langs: u.langs.filter((l): l is string => typeof l === 'string' && /^[a-z]{2}$/.test(l)) } : {}) }] : []))
        : null,
    };
  } catch (err) {
    throw err instanceof BackupError ? err : new BackupError(t(DAMAGED));
  }
}

/** Both devices' message-bank progress together. */
export function mergeProgress(a: BankProgress, b: BankProgress): BankProgress {
  const skipped = [...new Set([...a.skipped, ...b.skipped])];
  const days = { ...a.days };
  for (const [d, n] of Object.entries(b.days)) days[d] = Math.max(days[d] ?? 0, n);
  return { skipped, later: [...new Set([...a.later, ...b.later])].filter((id) => !skipped.includes(id)), days };
}
