import { msg, t } from '../i18n';
import { isOwnVoice, type ClipMeta } from './messageBank';
import { protectRecordings } from './storageProtection';
import { getApp } from './store';
import { voice } from '../voice/VoiceManager';
import { deletePreparedExcept, deleteVoiceFile, getClip, listVoiceFiles, replaceVoiceFile, type VoiceConsentBy, type VoiceFile } from '../storage/db';
import { input } from '../input/InputManager';
import { openSettings } from './actions';
import type { LegacyVoiceWish } from '../types/settings';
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
    getApp().set({ notice: t('Offline voice ready. It now works without internet.') });
  } else if (st.status === 'not-installed') getApp().set({ notice: t('The offline voice is not installed on this computer yet. Using the device voice.') });
  else getApp().set({ notice: t('The offline voice could not start. Using the device voice.') });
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
export function bankSpeechMs(clips: ClipMeta[] = getApp().bankClips): number {
  return pickReferenceClips(bankClipInfo(clips), REFERENCE_MAX_MS).reduce((n, c) => n + c.durationMs, 0);
}

function bankClipInfo(clips: ClipMeta[] = getApp().bankClips): ClipInfo[] {
  return clips
    .filter((c) => isOwnVoice(c) && typeof c.durationMs === 'number')
    .map((c) => ({ id: c.id, durationMs: c.durationMs!, createdAt: c.createdAt, kind: c.kind }));
}

async function resampleTo(samples: Float32Array, from: number, to: number): Promise<Float32Array> {
  if (from === to) return samples;
  const { resample } = await import('pocket-tts-onnx/browser');
  return resample(samples, from, to);
}

/* ───────── Making the person's voice: sample → try → keep or discard ───────── */

/** A voice sample gathered from one of the three sources, not yet tried or kept. */
export interface VoiceSample {
  sample: Float32Array;
  rate: number;
  meta: Pick<VoiceFile, 'name' | 'source' | 'clipIds'>;
}

export type SampleResult = { ok: true; value: VoiceSample } | { ok: false; message: string };

/** The earliest message-bank recordings (clearest speech), joined, up to ~15 s. */
export async function sampleFromRecordings(): Promise<SampleResult> {
  const picks = pickReferenceClips(bankClipInfo());
  const have = picks.reduce((n, c) => n + c.durationMs, 0);
  if (have < REFERENCE_MIN_MS) {
    const more = Math.ceil((REFERENCE_MIN_MS - have) / 1000);
    return { ok: false, message: t('Record a few more phrases first (about {0} more seconds of speech).', more) };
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
  if (!parts.length || !rate) return { ok: false, message: t('Could not read the recordings.') };
  return { ok: true, value: { sample: joinWithGaps(parts, rate), rate, meta: { name: t('My voice'), source: 'bank', clipIds: picks.map((c) => c.id) } } };
}

/** Any audio with the person speaking: a passage read just now, an old video, a voicemail. */
export async function sampleFromAudio(blob: Blob, source: 'file' | 'reading', name = t('My voice')): Promise<SampleResult> {
  let decoded: { samples: Float32Array; sampleRate: number };
  try {
    decoded = await decodeToMono(blob);
  } catch {
    return { ok: false, message: t('That could not be read. Try a video, voicemail or audio file.') };
  }
  const speech = trimSilence(decoded.samples, decoded.sampleRate);
  if (speech.length < (REFERENCE_MIN_MS / 1000) * decoded.sampleRate * 0.8) {
    return { ok: false, message: source === 'reading' ? t('That was too short. Please read the whole passage.') : t('There is not enough speech in that file. Choose one with at least 6–10 seconds of them talking.') };
  }
  const sample = speech.subarray(0, Math.round((REFERENCE_MAX_MS / 1000) * decoded.sampleRate));
  return { ok: true, value: { sample, rate: decoded.sampleRate, meta: { name, source } } };
}

/** A voice is loaded for listening but not kept (it must be let go before phrases are prepared). */
let trying = false;

/** Load a sample into the voice engine to listen to. Nothing is saved or selected yet. */
export async function tryVoice(v: VoiceSample): Promise<boolean> {
  if (!(await voice.offline.prepare())) return false;
  const ok = await voice.offline.makePersonalVoice(v.sample, v.rate, `candidate-${Date.now().toString(36)}`);
  trying ||= ok;
  return ok;
}

/** Hear the voice being tried, whichever voice is currently chosen. */
export function previewVoice(text: string): Promise<void> {
  voice.stop();
  const { volume, rate } = getApp().settings;
  return voice.offline.speakPersonal(text, { volume, rate }).catch(() => {});
}

/**
 * Keep the voice that was tried: store its sample with the consent record and use it.
 * Returns false if it could not be saved: it then works until the app is closed, and
 * the voice saved before (if any) is still there next time.
 */
export async function keepVoice(v: VoiceSample, consentBy: VoiceConsentBy): Promise<boolean> {
  const id = `v${Date.now().toString(36)}`;
  let saved = true;
  try {
    await replaceVoiceFile({ id, ...v.meta, blob: new Blob([encodeWav(v.sample, v.rate)], { type: 'audio/wav' }), createdAt: Date.now(), consent: { by: consentBy, at: Date.now() } });
    void protectRecordings();
  } catch (err) {
    console.warn('[voice] could not save the voice sample', err);
    saved = false;
  }
  voice.offline.adoptPersonalVoiceId(id);
  trying = false;
  // The preparer removes the previous voice's phrases itself once it sees the new voice.
  preparer.reset();
  getApp().updateSettings({ voiceEngine: 'local-wasm', offlineVoiceName: PERSONAL_VOICE_ID });
  return saved;
}

/** Not this one: go back to the voice that was saved before (if any). */
export async function discardTriedVoice(): Promise<void> {
  voice.stop();
  if (!trying) return;
  trying = false;
  voice.offline.forgetPersonalVoice();
  await loadStoredPersonalVoice();
}

/** Shortcut used by tests and older entry points: recordings → try → keep. */
export async function makeVoiceFromRecordings(consentBy: VoiceConsentBy = 'self'): Promise<boolean> {
  const r = await sampleFromRecordings();
  if (!r.ok) {
    getApp().set({ notice: r.message });
    return false;
  }
  if (!(await tryVoice(r.value))) {
    getApp().set({ notice: voice.offline.getState().status === 'not-installed' ? t('The offline voice is not installed on this computer yet.') : t('Could not make the voice. Please try again.') });
    return false;
  }
  return keepVoice(r.value, consentBy);
}

/** Record the person's wishes for their voice after their death (R-22). */
export function setLegacyWish(wish: LegacyVoiceWish): void {
  getApp().updateSettings({ legacyVoiceWish: wish, legacyVoiceWishAt: Date.now() });
}

/* ───────── The step-by-step screen ───────── */

/** "Record phrases ▸" from the voice screen: go to the message bank (it returns to Settings → Voice). */
export async function studioToMessageBank(): Promise<void> {
  await discardTriedVoice();
  input.registry.popScope('voice');
  input.registry.pushScope('bank');
  getApp().set({ voiceStudio: null, bankOpen: true });
}

export function openVoiceStudio(start: 'consent' | 'wishes' = 'consent'): void {
  input.registry.popScope('settings');
  input.registry.pushScope('voice');
  getApp().set({ settingsOpen: false, voiceStudio: { start } });
}

export async function closeVoiceStudio(section: 'voice' | 'privacy' = 'voice'): Promise<void> {
  await discardTriedVoice();
  input.registry.popScope('voice');
  getApp().set({ voiceStudio: null });
  openSettings(section);
  preparer.kick();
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
  set({ notice: t('Your voice was removed from this device.') });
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
  live: msg('This computer is fast enough to speak new sentences right away.'),
  'mostly-live': msg('This computer speaks new sentences after a short pause. Common phrases will be prepared in advance.'),
  prepared: msg('This computer is slow for live speech. Common phrases will be prepared in advance; new sentences take a moment.'),
} as const;

export async function testVoiceSpeed(): Promise<void> {
  getApp().set({ notice: t('Testing voice speed…') });
  const r = await voice.offline.measureSpeed();
  getApp().set({ notice: r ? SPEED_MESSAGES[r.verdict] : t('The offline voice is not ready, so its speed could not be tested.') });
}

/** At start-up: see whether the model is installed and, if it is the chosen voice, warm it up. */
export function bootOfflineVoice(): void {
  void voice.offline.check().then(async (installed) => {
    if (installed && getApp().settings.voiceEngine === 'local-wasm' && (await voice.offline.prepare())) await loadStoredPersonalVoice();
  });
}
