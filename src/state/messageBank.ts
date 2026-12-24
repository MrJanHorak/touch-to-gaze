import { LEGACY_WISH_LABELS, type LegacyVoiceWish } from '../types/settings';
import JSZip from 'jszip';
import { getApp } from './store';
import { protectRecordings } from './storageProtection';
import { getClip, deleteClip, listClips, loadBankProgress, putBoard, putClip, saveBankProgress } from '../storage/db';
import type { MessageClip } from '../types/voice';
import type { ObfBoard } from '../types/obf';
import { linkClip, normalizePhrase, phraseIndex, unlinkClip } from '../messageBank/linking';
import { dayKey, EMPTY_PROGRESS, withLater, withRecording, withSkipped, withUnskipped, type BankProgress } from '../messageBank/planner';
import { categoryById } from '../messageBank/library';
import { buildMyVoiceBoards, isMyVoiceBoard } from '../messageBank/myVoiceBoard';

/**
 * Message bank state (R-19, D-015): the person's own recordings, what they
 * have skipped or put off, and how many they recorded each day. Recordings
 * stay on this device; export is a deliberate download.
 */

/** What the UI needs about a recording (the audio itself stays in IndexedDB). */
export interface ClipMeta {
  id: string;
  text: string;
  promptId?: string;
  category?: string;
  match?: string[];
  kind?: MessageClip['kind'];
  createdAt: number;
  durationMs?: number;
  source?: MessageClip['source'];
}

let index = new Map<string, string>();

/** Strictly increasing timestamps, so recordings made in the same millisecond keep their order. */
let lastCreatedAt = 0;
function nextCreatedAt(): number {
  lastCreatedAt = Math.max(Date.now(), lastCreatedAt + 1);
  return lastCreatedAt;
}

function toMeta(c: MessageClip): ClipMeta {
  return { id: c.id, text: c.text ?? c.label, promptId: c.promptId, category: c.category, match: c.match, kind: c.kind, createdAt: c.createdAt, durationMs: c.durationMs, source: c.source };
}

function publish(clips: ClipMeta[], progress: BankProgress): void {
  // Own-words recordings answer a prompt, not fixed text, so they are not matched to typing.
  index = phraseIndex(clips.filter((c) => c.kind !== 'yours'));
  // The "My voice" board is generated from the recordings (D-016): rebuild it, never save it.
  const { boards, boardStack } = getApp();
  const kept = Object.fromEntries(Object.entries(boards).filter(([id]) => !isMyVoiceBoard(id)));
  for (const b of buildMyVoiceBoards(clips)) kept[b.id] = b;
  // If a page the user is on disappeared (recordings deleted), step back to the last one that exists.
  const cut = boardStack.findIndex((id) => !kept[id]);
  getApp().set({
    bankClips: clips,
    bankProgress: progress,
    boards: kept,
    ...(cut > 0 ? { boardStack: boardStack.slice(0, cut) } : {}),
  });
}

export async function loadMessageBank(): Promise<void> {
  try {
    const [clips, progress] = await Promise.all([listClips(), loadBankProgress()]);
    publish(clips.map(toMeta), progress ?? EMPTY_PROGRESS);
  } catch {
    publish([], EMPTY_PROGRESS); // storage blocked: the bank simply starts empty
  }
}

/** A banked recording whose words match this message, if any. */
export function clipForMessage(text: string): string | undefined {
  return index.get(normalizePhrase(text));
}

/** The audio of a recording, to play it back. */
export async function recordingAudio(id: string): Promise<Blob | undefined> {
  return (await getClip(id))?.blob;
}

/** Save a kept recording, count it for today, and link it to matching board buttons. */
export async function keepRecording(
  wav: Blob,
  meta: { text: string; promptId?: string; category?: string; match?: string[]; kind?: 'say' | 'yours'; source: 'recorded' | 'imported'; durationMs?: number },
): Promise<{ id: string; linkedButtons: number }> {
  const id = `clip-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  const clip: MessageClip = {
    id,
    label: meta.text,
    text: meta.text,
    blob: wav,
    mimeType: wav.type || 'audio/wav',
    durationMs: meta.durationMs,
    createdAt: nextCreatedAt(),
    promptId: meta.promptId,
    category: meta.category,
    match: meta.match,
    kind: meta.kind ?? 'say',
    source: meta.source,
  };
  await putClip(clip);
  void protectRecordings();
  const { bankClips, bankProgress } = getApp();
  const progress = withRecording(bankProgress, dayKey(), meta.promptId);
  await saveBankProgress(progress).catch(() => {});
  publish([...bankClips, toMeta(clip)], progress);
  const linkedButtons = meta.kind === 'yours' ? 0 : await updateBoards((b) => linkClip(b, [meta.text, ...(meta.match ?? [])], id));
  return { id, linkedButtons };
}

export async function deleteRecording(id: string): Promise<void> {
  await deleteClip(id);
  await updateBoards((b) => unlinkClip(b, id));
  const { bankClips, bankProgress } = getApp();
  publish(bankClips.filter((c) => c.id !== id), bankProgress);
}

export async function skipPrompt(promptId: string): Promise<void> {
  await setProgress(withSkipped(getApp().bankProgress, promptId));
}
export async function laterPrompt(promptId: string): Promise<void> {
  await setProgress(withLater(getApp().bankProgress, promptId));
}
export async function unskipPrompt(promptId: string): Promise<void> {
  await setProgress(withUnskipped(getApp().bankProgress, promptId));
}

/** After the privacy wipe: forget recordings and remove them from every board. */
export async function afterRecordingsWiped(): Promise<void> {
  const ids = getApp().bankClips.map((c) => c.id);
  await updateBoards((b) => ids.reduce<ObfBoard | null>((acc, id) => unlinkClip(acc ?? b, id) ?? acc, null));
  publish([], EMPTY_PROGRESS);
}

/**
 * All recordings as a zip of WAV files plus a list, for safe keeping or for a
 * voice-banking service ("double dipping"). Built on this device; nothing is uploaded.
 */
export async function exportRecordings(): Promise<Blob> {
  const zip = new JSZip();
  const clips = (await listClips()).sort((a, b) => a.createdAt - b.createdAt);
  const rows = [['file', 'words', 'topic', 'recorded'].join(',')];
  for (const [i, c] of clips.entries()) {
    const words = c.text ?? c.label;
    const ext = c.mimeType.includes('wav') ? 'wav' : (c.mimeType.split('/')[1]?.split(';')[0] ?? 'audio');
    const file = `${String(i + 1).padStart(4, '0')} ${safeName(words)}.${ext}`;
    zip.file(file, await blobBytes(c.blob));
    rows.push([file, words, categoryById(c.category ?? '')?.label ?? '', new Date(c.createdAt).toISOString()].map(csv).join(','));
  }
  zip.file('messages.csv', rows.join('\n') + '\n');
  const note = wishesNote(getApp().settings.legacyVoiceWish, getApp().settings.legacyVoiceWishAt);
  if (note) zip.file('My wishes for my voice.txt', note);
  return zip.generateAsync({ type: 'blob' });
}

/** The person's wishes for their voice (R-22), written out for the family copy. */
export function wishesNote(wish: LegacyVoiceWish | null, at: number | null): string | null {
  if (!wish) return null;
  const when = at ? ` (noted ${new Date(at).toISOString().slice(0, 10)})` : '';
  return `My wishes for my voice after my death${when}:\n\n${LEGACY_WISH_LABELS[wish]}.\n\nThe recordings in this folder are my real voice. A voice made from them can be recreated or deleted; please follow my wishes above.\n`;
}

/** Bytes of a stored recording (FileReader fallback for older Blob implementations). */
function blobBytes(b: Blob): Promise<Uint8Array> {
  if (typeof b.arrayBuffer === 'function') return b.arrayBuffer().then((a) => new Uint8Array(a));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(b);
  });
}

async function setProgress(p: BankProgress): Promise<void> {
  await saveBankProgress(p).catch(() => {});
  publish(getApp().bankClips, p);
}

/** Apply a change to every board; save and publish the ones that changed. Returns how many buttons now differ. */
async function updateBoards(change: (b: ObfBoard) => ObfBoard | null): Promise<number> {
  const { boards, set } = getApp();
  const changed: Record<string, ObfBoard> = {};
  let buttons = 0;
  for (const b of Object.values(boards)) {
    if (isMyVoiceBoard(b.id)) continue; // regenerated by publish(), never stored
    const next = change(b);
    if (!next) continue;
    changed[next.id] = next;
    buttons += next.buttons.filter((x, i) => x.sound_id !== b.buttons[i]?.sound_id).length;
    await putBoard(next).catch(() => {});
  }
  if (Object.keys(changed).length) set({ boards: { ...getApp().boards, ...changed } });
  return buttons;
}

/** File names that work on every system (letters, digits, spaces, . _ -). */
function safeName(s: string): string {
  return (
    s
      .replace(/[‘’]/g, '')
      .replace(/[^\p{L}\p{N} ._-]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || 'recording'
  );
}

function csv(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}
