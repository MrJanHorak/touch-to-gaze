import { getApp } from './store';
import { voice } from '../voice/VoiceManager';
import { deletePreparedExcept, deleteVoiceFile, getClip, listVoiceFiles, putVoiceFile, type VoiceFile } from '../storage/db';
import { REFERENCE_MAX_MS, REFERENCE_MIN_MS, joinWithGaps, pickReferenceClips, type ClipInfo } from '../voice/offlineVoiceModel';
import { decodeToMono, encodeWav, trimSilence } from '../messageBank/audio';
import { PERSONAL_VOICE_ID } from '../voice/engines/PocketEngine';
import { preparer } from './preparation';
import type { VoiceEngineId } from '../types/voice';

/* Voice choices. Like actions.ts, every input mode reaches these through Tiles. */

export function chooseVoiceEngine(id: VoiceEngineId): void {
  getApp().updateSettings({ voiceEngine: id });
  if (id === 'local-wasm') void prepareOfflineVoice();
}

/** Load (first time: download) the offline voice. The device voice keeps speaking meanwhile. */
export async function prepareOfflineVoice(): Promise<void> {
  const ok = await voice.offline.prepare();
  const st = voice.offline.getState();
  if (ok) {
    await loadStoredPersonalVoice();
    getApp().set({ notice: 'Offline voice ready. It now works without internet.' });
  } else if (st.status === 'not-installed') getApp().set({ notice: 'The offline voice is not installed on this computer yet. Using the device voice.' });
  else getApp().set({ notice: 'The offline voice could not start. Using the device voice.' });
}

/** Step through the offline voices (the person's own first). */
export function pickOfflineVoice(delta: number): void {
  const { offlineVoice, settings, updateSettings } = getApp();
  const list = offlineVoice.voices;
  if (list.length === 0) return;
  const current = settings.offlineVoiceName ?? list[0]!.id;
  const cur = Math.max(0, list.findIndex((v) => v.id === current));
  const next = list[(cur + delta + list.length) % list.length];
  if (next) updateSettings({ offlineVoiceName: next.id });
}

/** Seconds of usable speech in the message bank, for "record N more seconds" hints. */
export function bankSpeechMs(): number {
  return pickReferenceClips(bankClipInfo(), REFERENCE_MAX_MS).reduce((n, c) => n + c.durationMs, 0);
}

function bankClipInfo(): ClipInfo[] {
  return getApp()
    .bankClips.filter((c) => typeof c.durationMs === 'number')
    .map((c) => ({ id: c.id, durationMs: c.durationMs!, createdAt: c.createdAt, kind: c.kind }));
}

async function resampleTo(samples: Float32Array, from: number, to: number): Promise<Float32Array> {
  if (from === to) return samples;
  const { resample } = await import('pocket-tts-onnx/browser');
  return resample(samples, from, to);
}

/** Make the voice from a sample, store the sample, and select the voice. */
async function finishVoice(sample: Float32Array, rate: number, meta: Pick<VoiceFile, 'name' | 'source' | 'clipIds'>): Promise<boolean> {
  const id = `v${Date.now().toString(36)}`;
  const ok = await voice.offline.makePersonalVoice(sample, rate, id);
  if (!ok) {
    getApp().set({ notice: voice.offline.getState().status === 'not-installed' ? 'The offline voice is not installed on this computer yet.' : 'Could not make the voice. Please try again.' });
    return false;
  }
  try {
    // One voice at a time: the new sample replaces any earlier one.
    for (const old of await listVoiceFiles()) await deleteVoiceFile(old.id);
    await putVoiceFile({ id, ...meta, blob: new Blob([encodeWav(sample, rate)], { type: 'audio/wav' }), createdAt: Date.now() });
  } catch {
    getApp().set({ notice: 'Your voice works now, but could not be saved on this device.' });
  }
  getApp().updateSettings({ voiceEngine: 'local-wasm', offlineVoiceName: PERSONAL_VOICE_ID });
  getApp().set({ notice: 'Your voice is ready. Choose “Test” to hear it. Common phrases will now be prepared in it.' });
  preparer.kick(); // a new voice: prepare its phrases (the old voice's are removed)
  return true;
}

/**
 * Make the person's voice from their message-bank recordings, earliest first
 * (made while their speech was clearest). Everything happens on this device.
 */
export async function makeVoiceFromRecordings(): Promise<boolean> {
  const picks = pickReferenceClips(bankClipInfo());
  const have = picks.reduce((n, c) => n + c.durationMs, 0);
  if (have < REFERENCE_MIN_MS) {
    const more = Math.ceil((REFERENCE_MIN_MS - have) / 1000);
    getApp().set({ notice: `Record a few more phrases first (about ${more} more seconds of speech).` });
    return false;
  }
  const parts: Float32Array[] = [];
  let rate = 0;
  for (const c of picks) {
    const clip = await getClip(c.id).catch(() => undefined);
    if (!clip) continue;
    const d = await decodeToMono(clip.blob);
    rate ||= d.sampleRate;
    parts.push(await resampleTo(d.samples, d.sampleRate, rate));
  }
  if (!parts.length || !rate) {
    getApp().set({ notice: 'Could not read the recordings.' });
    return false;
  }
  return finishVoice(joinWithGaps(parts, rate), rate, { name: 'My voice', source: 'bank', clipIds: picks.map((c) => c.id) });
}

/**
 * A helper chooses an audio or video file with the person speaking clearly and alone
 * (an old video, a voicemail, a voice note). Silence is trimmed; up to 20 s is used.
 */
export async function makeVoiceFromFile(file: File): Promise<boolean> {
  let decoded: { samples: Float32Array; sampleRate: number };
  try {
    decoded = await decodeToMono(file);
  } catch {
    getApp().set({ notice: 'That file could not be read. Try a video, voicemail or audio file.' });
    return false;
  }
  const speech = trimSilence(decoded.samples, decoded.sampleRate);
  if (speech.length < (REFERENCE_MIN_MS / 1000) * decoded.sampleRate * 0.8) {
    getApp().set({ notice: 'There is not enough speech in that file. Choose one with at least 6–10 seconds of them talking.' });
    return false;
  }
  const sample = speech.subarray(0, Math.round((REFERENCE_MAX_MS / 1000) * decoded.sampleRate));
  return finishVoice(sample, decoded.sampleRate, { name: file.name.replace(/\.[^.]+$/, '') || 'My voice', source: 'file' });
}

/** Load the saved sample as the person's voice (at start-up, once the model is ready). */
export async function loadStoredPersonalVoice(): Promise<void> {
  try {
    const [latest] = (await listVoiceFiles()).sort((a, b) => b.createdAt - a.createdAt);
    if (latest && voice.offline.personalVoiceId !== latest.id) await voice.offline.loadPersonalVoice(latest);
    preparer.kick();
  } catch (err) {
    console.warn('[voice] could not load the saved voice sample', err);
  }
}

export async function removePersonalVoice(): Promise<void> {
  try {
    for (const f of await listVoiceFiles()) await deleteVoiceFile(f.id);
    // Phrases prepared in that voice go too.
    await deletePreparedExcept(null);
    preparer.reset();
  } catch {
    /* storage unavailable: nothing saved anyway */
  }
  voice.offline.forgetPersonalVoice();
  const { settings, updateSettings, set } = getApp();
  if (settings.offlineVoiceName === PERSONAL_VOICE_ID) updateSettings({ offlineVoiceName: null });
  set({ notice: 'Your voice was removed from this device.' });
}

/** After the privacy wipe: forget the personal voice held in memory. */
export function afterVoiceFilesWiped(): void {
  voice.offline.forgetPersonalVoice();
  // The prepared phrases are already gone from storage; start the preparer afresh.
  preparer.reset();
  preparer.kick();
  const { settings, updateSettings } = getApp();
  if (settings.offlineVoiceName === PERSONAL_VOICE_ID) updateSettings({ offlineVoiceName: null });
}

export const SPEED_MESSAGES = {
  live: 'This computer is fast enough to speak new sentences right away.',
  'mostly-live': 'This computer speaks new sentences after a short pause. Common phrases will be prepared in advance.',
  prepared: 'This computer is slow for live speech. Common phrases will be prepared in advance; new sentences take a moment.',
} as const;

export async function testVoiceSpeed(): Promise<void> {
  getApp().set({ notice: 'Testing voice speed…' });
  const r = await voice.offline.measureSpeed();
  getApp().set({ notice: r ? SPEED_MESSAGES[r.verdict] : 'The offline voice is not ready, so its speed could not be tested.' });
}

/** At start-up: see whether the model is installed and, if it is the chosen voice, warm it up. */
export function bootOfflineVoice(): void {
  void voice.offline.check().then(async (installed) => {
    if (installed && getApp().settings.voiceEngine === 'local-wasm' && (await voice.offline.prepare())) await loadStoredPersonalVoice();
  });
}
