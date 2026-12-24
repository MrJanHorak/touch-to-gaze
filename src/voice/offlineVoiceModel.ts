/*
 * Offline voice (Kyutai Pocket TTS via pocket-tts-onnx), served from this app's own
 * origin (D-020). `npm run voice-model` mirrors the model folder into
 * public/models/pocket-tts-<language>/; nothing here ever contacts another host.
 * Pure helpers only, so they can be unit tested.
 */

/** Each language is a model of its own, in its own folder. */
export const voiceModelDir = (language: string): string => `models/pocket-tts-${language}/`;
/** What the engine calls each language. */
export const ENGINE_LANGUAGES: Record<string, string> = { en: 'english', de: 'german', fr: 'french' };

interface ManifestFile {
  file: string;
  bytes: number;
  sha256?: string;
}

/** The parts of pocket-tts-onnx's manifest.json the app relies on. */
export interface VoiceModelManifest {
  model: ManifestFile;
  assets: ManifestFile;
  encoder: ManifestFile;
  sampleRate: number;
  voices: string[];
  /** Bytes downloaded when the voice is first got ready (model + assets). */
  bytes: number;
  /** Extra bytes downloaded the first time someone makes their own voice. */
  encoderBytes: number;
}

function isPlainFile(p: unknown): p is string {
  // A bare file name in the model folder: no scheme, no folders, nothing that could leave this origin.
  return typeof p === 'string' && /^[\w.-]+$/.test(p) && p !== '.' && p !== '..';
}

function file(raw: unknown, what: string): ManifestFile {
  const f = raw as Partial<ManifestFile> | null | undefined;
  if (!f || !isPlainFile(f.file) || typeof f.bytes !== 'number') throw new Error(`voice model manifest: invalid ${what}`);
  return { file: f.file, bytes: f.bytes, sha256: typeof f.sha256 === 'string' ? f.sha256 : undefined };
}

/** Validate the mirrored manifest. Throws a plain-language Error when it can't be used. */
export function parseVoiceManifest(raw: unknown): VoiceModelManifest {
  if (typeof raw !== 'object' || raw === null) throw new Error('voice model manifest is not an object');
  const m = raw as Record<string, unknown>;
  const model = file(m.model, 'model');
  const assets = file(m.assets, 'assets');
  if (!m.encoder) throw new Error('this voice model has no voice encoder, so it cannot make a voice from recordings');
  const encoder = file(m.encoder, 'encoder');
  const sampleRate = Number(m.sampleRate);
  if (!Number.isFinite(sampleRate) || sampleRate < 8000) throw new Error('voice model manifest: invalid sample rate');
  const voices = Array.isArray(m.voices) ? m.voices.filter((v): v is string => typeof v === 'string') : [];
  return { model, assets, encoder, sampleRate, voices, bytes: model.bytes + assets.bytes, encoderBytes: encoder.bytes };
}

/* ───────── The person's voice sample ───────── */

export interface ClipInfo {
  id: string;
  durationMs: number;
  createdAt: number;
  kind?: 'say' | 'yours';
}

/** The encoder reads at most 20 s; ~15 s of clear speech is plenty. */
export const REFERENCE_TARGET_MS = 15_000;
export const REFERENCE_MAX_MS = 20_000;
/** Below this there is too little speech to make a convincing voice. */
export const REFERENCE_MIN_MS = 6_000;

/**
 * Choose message-bank recordings to make the voice from: the *earliest* ones first,
 * because ALS can change speech over time and early recordings are usually the
 * clearest. Very short clips (single words) are skipped.
 */
export function pickReferenceClips(clips: ClipInfo[], targetMs = REFERENCE_TARGET_MS): ClipInfo[] {
  const usable = clips.filter((c) => c.durationMs >= 1200).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  const out: ClipInfo[] = [];
  let total = 0;
  for (const c of usable) {
    if (total >= targetMs) break;
    if (total + c.durationMs > REFERENCE_MAX_MS) continue;
    out.push(c);
    total += c.durationMs + 250;
  }
  return out;
}

/** Join clips with short pauses, capped at `maxSeconds`. */
export function joinWithGaps(parts: Float32Array[], sampleRate: number, gapSeconds = 0.25, maxSeconds = REFERENCE_MAX_MS / 1000): Float32Array {
  const gap = Math.round(gapSeconds * sampleRate);
  const max = Math.round(maxSeconds * sampleRate);
  const total = Math.min(max, parts.reduce((n, p, i) => n + p.length + (i > 0 ? gap : 0), 0));
  const out = new Float32Array(total);
  let at = 0;
  parts.forEach((p, i) => {
    if (i > 0) at += gap;
    if (at >= total) return;
    out.set(p.subarray(0, Math.max(0, total - at)), at);
    at += p.length;
  });
  return out;
}

/* ───────── Speed check ───────── */

export interface SpeedResult {
  /** Time from asking to the first audio, ms. */
  firstAudioMs: number;
  /** Generation time ÷ audio length: below 1 is faster than speech. */
  rtf: number;
  threads: 'several' | 'one';
}

export type SpeedVerdict = 'live' | 'mostly-live' | 'prepared';

/**
 * Plain-language verdict for this computer:
 *  - live:        speaks new sentences without noticeable waiting
 *  - mostly-live: short pause before new sentences; common phrases should be prepared ahead
 *  - prepared:    too slow for live speech; rely on phrases prepared in advance
 */
export function speedVerdict(r: Pick<SpeedResult, 'firstAudioMs' | 'rtf'>): SpeedVerdict {
  if (r.rtf <= 0.6 && r.firstAudioMs <= 800) return 'live';
  if (r.rtf <= 1) return 'mostly-live';
  return 'prepared';
}
