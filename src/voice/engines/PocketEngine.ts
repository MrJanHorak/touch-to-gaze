import { voiceLanguage } from '../../i18n/packs';
import { msg, t } from '../../i18n';
import type { Engine } from 'pocket-tts-onnx/browser';
import type { SpeakOptions, VoiceEngine } from '../../types/voice';
import type { VoiceFile } from '../../storage/db';
import { PcmPlayer, type AudioCtxLike } from '../pcmPlayer';
import { voiceModelDir, parseVoiceManifest, speedVerdict, type SpeedResult, type SpeedVerdict, type VoiceModelManifest } from '../offlineVoiceModel';

/*
 * `local-wasm`: the offline voice (R-17, D-020). Kyutai Pocket TTS via pocket-tts-onnx,
 * on the CPU in a Web Worker, entirely in the browser.
 *
 * - Every file is served by this app: the model (npm run voice-model) and
 *   onnxruntime's WebAssembly (bundled by Vite). Nothing goes to another host.
 * - It reports itself available only once loaded, so the device voice speaks at once
 *   in the meantime and takes over on any failure (VoiceManager).
 * - The person's own voice is made *here*, from a short sample of their speech
 *   (message-bank recordings or an old video / voicemail). The sample is stored on
 *   this device and re-encoded when the app starts; the worker keeps one cloned voice.
 */

export type OfflineVoiceStatus = 'unchecked' | 'not-installed' | 'idle' | 'loading' | 'ready' | 'error';

export interface OfflineVoiceOption {
  /** 'mine' for the person's own voice, else a built-in voice name. */
  id: string;
  label: string;
  personal: boolean;
}

export interface OfflineVoiceState {
  status: OfflineVoiceStatus;
  /** 0–1 while downloading or loading, when known. */
  progress: number | null;
  /** First-time download size in bytes, from the manifest. */
  bytes: number | null;
  /** Extra first-time download to make the person's own voice. */
  encoderBytes: number | null;
  message: string | null;
  voices: OfflineVoiceOption[];
  /** The person's own voice is loaded and ready to speak. */
  personalReady: boolean;
  /** Making or loading the person's voice right now. */
  personalBusy: boolean;
  speed: (SpeedResult & { verdict: SpeedVerdict }) | null;
}

export const INITIAL_OFFLINE_VOICE: OfflineVoiceState = {
  status: 'unchecked',
  progress: null,
  bytes: null,
  encoderBytes: null,
  message: null,
  voices: [],
  personalReady: false,
  personalBusy: false,
  speed: null,
};

export const PERSONAL_VOICE_ID = 'mine';
/** Marker passed to the worker for "the cloned voice"; it never re-sends the sample. */
const CLONED = new Float32Array(1);

const SPEED_TEXT = msg('Could you please bring me a glass of water? Thank you, that would be lovely.');

function url(path: string): string {
  const base = typeof document !== 'undefined' ? document.baseURI : 'http://localhost/';
  return new URL(path, base).href;
}

function rmsPeak(x: Float32Array): { rms: number; peak: number } {
  let s = 0;
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    s += v * v;
    const a = Math.abs(v);
    if (a > p) p = a;
  }
  return { rms: Math.sqrt(s / Math.max(1, x.length)), peak: p };
}

/** One gain for the person's voice so it is as loud as the built-in ones (target −18 dB RMS, peaks under −1 dB). */
export function levelGain(sample: Float32Array): number {
  const { rms, peak } = rmsPeak(sample);
  if (rms < 1e-4 || peak < 1e-4) return 1;
  const target = 10 ** (-18 / 20);
  const ceiling = 10 ** (-1 / 20);
  return Math.max(0.5, Math.min(target / rms, ceiling / peak, 8));
}

export class PocketEngine implements VoiceEngine {
  readonly id = 'local-wasm' as const;
  readonly label = msg('Offline voice');
  readonly requiresNetwork = false;

  private engine: Engine | null = null;
  private loading: Promise<boolean> | null = null;
  private manifest: VoiceModelManifest | null = null;
  private ctx: AudioContext | null = null;
  private player: PcmPlayer | null = null;
  /** The generation currently running in the worker; a new one waits for it to stop. */
  private running: Promise<void> = Promise.resolve();
  private personalGain = 1;
  private personalId: string | null = null;
  private state: OfflineVoiceState = INITIAL_OFFLINE_VOICE;

  constructor(
    private getVoiceName: () => string | null,
    private onState: (s: OfflineVoiceState) => void,
  ) {}

  /** The language of the model in use: "en", "de", "fr". */
  language = 'en';

  /** Change language: the loaded model is let go; the new one is looked for and loaded by the caller. */
  setLanguage(language: string): void {
    if (language === this.language) return;
    this.stop();
    this.engine?.dispose();
    this.engine = null;
    this.manifest = null;
    this.loading = null;
    this.running = Promise.resolve();
    this.language = language;
    this.personalId = null;
    this.personalGain = 1;
    this.update({ ...INITIAL_OFFLINE_VOICE });
  }

  isAvailable(): boolean {
    return this.engine !== null;
  }

  getState(): OfflineVoiceState {
    return this.state;
  }

  /** Is the model installed on this server? Cheap; downloads nothing large. */
  async check(): Promise<boolean> {
    if (this.manifest) return true;
    const { language } = this;
    try {
      const res = await fetch(url(`${voiceModelDir(language)}manifest.json`), { cache: 'no-cache' });
      if (!res.ok) throw new Error(String(res.status));
      const manifest = parseVoiceManifest(await res.json());
      if (language !== this.language) return false; // the language changed meanwhile
      this.manifest = manifest;
      if (this.state.status === 'unchecked' || this.state.status === 'not-installed') this.update({ status: 'idle', bytes: this.manifest.bytes, encoderBytes: this.manifest.encoderBytes, message: null });
      return true;
    } catch {
      if (language !== this.language) return false;
      this.update({ status: 'not-installed', message: msg('The offline voice files are not installed on this computer yet.') });
      return false;
    }
  }

  /** Load the model (downloading it the first time). Safe to call repeatedly. */
  prepare(): Promise<boolean> {
    if (this.engine) return Promise.resolve(true);
    if (this.loading) return this.loading;
    const loading = this.load().finally(() => {
      if (this.loading === loading) this.loading = null;
    });
    this.loading = loading;
    return loading;
  }

  private async load(): Promise<boolean> {
    if (!(await this.check()) || !this.manifest) return false;
    const { language } = this;
    this.update({ status: 'loading', progress: 0, message: null });
    try {
      // Code-split: the engine and its WebAssembly load only when someone chooses this voice.
      const [{ Engine }, { default: PocketWorker }] = await Promise.all([import('pocket-tts-onnx/browser'), import('pocket-tts-onnx/worker?worker')]);
      const model = this.manifest.model.bytes + this.manifest.assets.bytes;
      const engine = await Engine.load({
        language: voiceLanguage(language) ?? 'english',
        modelsUrl: url(voiceModelDir(language)),
        // These languages never need espeak (only the Hebrew path does); keep it same-origin anyway.
        espeakWasmUrl: url(`${voiceModelDir(language)}espeak-ng.wasm`),
        worker: () => new PocketWorker(),
        onProgress: (_stage, p) => {
          if (p.total && language === this.language) this.update({ progress: Math.min(1, p.loaded / Math.max(model, p.total)) });
        },
      });
      if (language !== this.language) {
        engine.dispose();
        return false;
      }
      this.engine = engine;
      this.publishVoices();
      this.update({ status: 'ready', progress: 1, message: null });
      return true;
    } catch (err) {
      console.warn('[voice] offline voice failed to load', err);
      if (language !== this.language) return false;
      this.engine = null;
      this.update({ status: 'error', progress: null, message: err instanceof Error ? err.message : String(err) });
      return false;
    }
  }

  /**
   * Make the person's voice from a sample of their speech (mono samples at any rate).
   * Loads the voice encoder (~40 MB) the first time. Returns false if it fails.
   */
  async makePersonalVoice(sample: Float32Array, sampleRate: number, id = PERSONAL_VOICE_ID): Promise<boolean> {
    if (!(await this.prepare()) || !this.engine) return false;
    const engine = this.engine;
    this.update({ personalBusy: true });
    try {
      const { resample } = await import('pocket-tts-onnx/browser');
      const samples = sampleRate === engine.sampleRate ? sample : resample(sample, sampleRate, engine.sampleRate);
      await this.idle();
      await engine.clone(samples);
      this.personalGain = levelGain(samples);
      this.personalId = id;
      this.update({ personalReady: true });
      this.publishVoices();
      return true;
    } catch (err) {
      console.warn('[voice] could not make the personal voice', err);
      return false;
    } finally {
      this.update({ personalBusy: false });
    }
  }

  /** Load a stored voice sample (WAV) as the person's voice. */
  async loadPersonalVoice(f: VoiceFile): Promise<boolean> {
    const { decodeAudioFile } = await import('pocket-tts-onnx/browser');
    const { samples, sampleRate } = await decodeAudioFile(await f.blob.arrayBuffer());
    return this.makePersonalVoice(samples, sampleRate, f.id);
  }

  /** The tried voice was kept and saved under `id` (so start-up won't reload it needlessly). */
  adoptPersonalVoiceId(id: string): void {
    this.personalId = id;
    this.publishVoices();
  }

  /** Which stored sample the loaded personal voice came from. */
  get personalVoiceId(): string | null {
    return this.personalId;
  }

  forgetPersonalVoice(): void {
    this.personalId = null;
    this.personalGain = 1;
    this.update({ personalReady: false });
    this.publishVoices();
  }

  private publishVoices(): void {
    const builtIn = (this.engine?.voices ?? []).map((id) => ({ id, label: id.charAt(0).toUpperCase() + id.slice(1), personal: false }));
    const mine = this.state.personalReady ? [{ id: PERSONAL_VOICE_ID, label: msg('My voice'), personal: true }] : [];
    this.update({ voices: [...mine, ...builtIn] });
  }

  /** The chosen voice; the person's own voice by default when they have one. */
  private voiceToUse(forcePersonal = false): { voice: string | Float32Array; gain: number } {
    if (forcePersonal && this.state.personalReady) return { voice: CLONED, gain: this.personalGain };
    const want = this.getVoiceName();
    const builtIn = this.engine?.voices ?? [];
    if (this.state.personalReady && (want === null || want === PERSONAL_VOICE_ID)) return { voice: CLONED, gain: this.personalGain };
    if (want && builtIn.includes(want)) return { voice: want, gain: 1 };
    return { voice: this.engine?.defaultVoice ?? builtIn[0] ?? 'alba', gain: 1 };
  }

  /**
   * Identifies the voice that would speak right now (and the model version), for
   * phrases prepared ahead of time. Null when the engine isn't ready.
   */
  voiceKey(): string | null {
    if (!this.engine) return null;
    const model = this.manifest?.model.sha256?.slice(0, 8) ?? 'model';
    const { voice } = this.voiceToUse();
    return `${model}:${voice instanceof Float32Array ? `mine:${this.personalId ?? 'voice'}` : voice}`;
  }

  /**
   * Generate `text` in the current voice without playing it (for phrases prepared
   * ahead of time). Gives way at once to real speech: abort `signal` to stop.
   */
  async synthesize(text: string, signal?: AbortSignal): Promise<{ pcm: Float32Array; sampleRate: number; gain: number } | null> {
    const engine = this.engine;
    if (!engine || !text.trim()) return null;
    await this.idle();
    if (signal?.aborted) return null;
    const { voice, gain } = this.voiceToUse();
    let finish!: () => void;
    this.running = new Promise<void>((r) => (finish = r));
    const onAbort = () => engine.cancel();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const frames: Float32Array[] = [];
      for await (const frame of engine.speak(text, voice)) {
        if (signal?.aborted) continue; // drain until the worker says done
        frames.push(frame);
      }
      if (signal?.aborted) return null;
      const pcm = new Float32Array(frames.reduce((n, f) => n + f.length, 0));
      let at = 0;
      for (const f of frames) {
        pcm.set(f, at);
        at += f.length;
      }
      return { pcm, sampleRate: engine.sampleRate, gain };
    } finally {
      signal?.removeEventListener('abort', onAbort);
      finish();
    }
  }

  /** Wait until the worker has finished (or abandoned) its current generation. */
  private async idle(): Promise<void> {
    try {
      await this.running;
    } catch {
      /* a failed take is not our concern here */
    }
  }

  /** Speak with the person's own (possibly not yet kept) voice, whatever voice is chosen. For "listen and compare". */
  speakPersonal(text: string, opts: SpeakOptions): Promise<void> {
    return this.speak(text, opts, true);
  }

  async speak(text: string, opts: SpeakOptions, forcePersonal = false): Promise<void> {
    const engine = this.engine;
    if (!engine) throw new Error('offline voice is not loaded');
    if (!text.trim()) return;
    // A cancelled take must stop in the worker before the next starts (it resets its cancel flag).
    await this.idle();
    if (opts.signal?.aborted) return;
    this.ctx ??= new AudioContext({ sampleRate: engine.sampleRate });
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.player?.stop();
    const { voice, gain } = this.voiceToUse(forcePersonal);
    const player = new PcmPlayer(this.ctx as unknown as AudioCtxLike, Math.min(4, opts.volume * gain));
    this.player = player;
    const onAbort = () => {
      player.stop();
      engine.cancel();
    };
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    let finish!: () => void;
    this.running = new Promise<void>((r) => (finish = r));
    try {
      // Speaking rate is not applied: changing playback rate would change pitch.
      for await (const frame of engine.speak(text, voice)) {
        if (player.isStopped) {
          engine.cancel();
          continue; // drain until the worker says done, so the next take starts clean
        }
        player.push(frame, engine.sampleRate);
      }
      if (!player.isStopped) await player.drained();
    } catch (err) {
      if (opts.signal?.aborted || player.isStopped) return;
      player.stop();
      throw err;
    } finally {
      finish();
      opts.signal?.removeEventListener('abort', onAbort);
      if (this.player === player) this.player = null;
    }
  }

  stop(): void {
    if (this.player) {
      this.player.stop();
      this.engine?.cancel();
    }
    this.player = null;
  }

  /**
   * How fast is this computer? Generates a short sentence with a built-in voice
   * (without playing it) and measures time to first audio and speed vs real time.
   */
  async measureSpeed(): Promise<OfflineVoiceState['speed']> {
    if (!(await this.prepare()) || !this.engine) return null;
    const engine = this.engine;
    await this.idle();
    let finish!: () => void;
    this.running = new Promise<void>((r) => (finish = r));
    try {
      const voice = engine.defaultVoice ?? engine.voices[0] ?? 'alba';
      const t0 = performance.now();
      let first = 0;
      let samples = 0;
      for await (const frame of engine.speak(t(SPEED_TEXT), voice)) {
        if (!first) first = performance.now() - t0;
        samples += frame.length;
      }
      const seconds = (performance.now() - t0) / 1000;
      const audio = samples / engine.sampleRate;
      const r: SpeedResult = {
        firstAudioMs: Math.round(first),
        rtf: audio > 0 ? Math.round((seconds / audio) * 100) / 100 : 99,
        threads: globalThis.crossOriginIsolated ? 'several' : 'one',
      };
      const speed = { ...r, verdict: speedVerdict(r) };
      this.update({ speed });
      return speed;
    } finally {
      finish();
    }
  }

  private update(patch: Partial<OfflineVoiceState>): void {
    this.state = { ...this.state, ...patch };
    this.onState(this.state);
  }
}
