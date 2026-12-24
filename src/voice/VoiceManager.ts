import { currentLocale } from '../i18n';
import type { SpeakOptions, VoiceEngine, VoiceEngineId } from '../types/voice';
import { MessageBankEngine } from './engines/MessageBankEngine';
import { WebSpeechEngine } from './engines/WebSpeechEngine';
import { PocketEngine } from './engines/PocketEngine';
import { getApp } from '../state/store';

/**
 * Chooses a voice engine and falls back gracefully:
 *   preferred engine → any registered offline engine → device voice.
 * Cloud engines are skipped automatically when the device is offline, so the
 * user is never left without a voice in a hospital basement or on a train.
 *
 * `local-wasm` (Pocket TTS, own voice made on this device) is registered here; `elevenlabs-byok` comes next.
 */
export class VoiceManager {
  private engines = new Map<VoiceEngineId, VoiceEngine>();
  private abort: AbortController | null = null;
  readonly messageBank = new MessageBankEngine();
  /** The offline own-voice engine; settings and boot drive its download and voices. */
  readonly offline = new PocketEngine(
    () => getApp().settings.offlineVoiceName,
    (offlineVoice) => getApp().set({ offlineVoice }),
  );

  /** Phrases prepared ahead of time in the offline voice (set at boot; D-022). */
  prepared: { lookup(text: string): Promise<Blob | null>; interrupt(): void; kick(): void } | null = null;

  constructor() {
    this.register(new WebSpeechEngine(() => getApp().settings.webVoiceURI));
    this.register(this.offline);
  }

  register(engine: VoiceEngine): void {
    this.engines.set(engine.id, engine);
  }

  registered(): VoiceEngine[] {
    return [...this.engines.values()];
  }

  /** Engines to try, in order, for the current settings and connectivity. */
  async chain(preferred: VoiceEngineId, online: boolean): Promise<VoiceEngine[]> {
    const order: VoiceEngineId[] = [preferred, 'local-wasm', 'webspeech'];
    const out: VoiceEngine[] = [];
    for (const id of order) {
      const e = this.engines.get(id);
      if (!e || out.includes(e)) continue;
      if (e.requiresNetwork && !online) continue;
      if (await e.isAvailable()) out.push(e);
    }
    return out;
  }

  /** Speak text in a language (the app's, or a board's own), or play a bound personal recording when `clipId` is given. */
  async say(text: string, clipId?: string, lang = currentLocale()): Promise<void> {
    // Real speech always comes first: stop any phrase being prepared in the background.
    this.prepared?.interrupt();
    this.stop();
    const ctrl = new AbortController();
    this.abort = ctrl;
    const { settings, set } = getApp();
    const opts: SpeakOptions = { volume: settings.volume, rate: settings.rate, signal: ctrl.signal, lang };
    // The offline voice knows one language at a time; anything else is for the device voice.
    const offlineFits = this.offline.language === lang.slice(0, 2);
    set({ speaking: true });
    try {
      if (clipId) {
        try {
          await this.messageBank.speak(clipId, opts);
          return;
        } catch {
          // Clip missing (e.g. wiped): fall through to synthesis so the user still speaks.
        }
      }
      // Prepared ahead of time in the person's offline voice? Then it plays instantly.
      if (offlineFits && settings.voiceEngine === 'local-wasm' && this.offline.isAvailable() && this.prepared) {
        const blob = await this.prepared.lookup(text).catch(() => null);
        if (blob && !ctrl.signal.aborted) {
          try {
            await this.messageBank.play(blob, opts);
            return;
          } catch {
            /* fall through to live speech */
          }
        }
      }
      const online = typeof navigator === 'undefined' ? true : navigator.onLine;
      for (const engine of await this.chain(settings.voiceEngine, online)) {
        if (ctrl.signal.aborted) return;
        if (engine === this.offline && !offlineFits) continue;
        try {
          await engine.speak(text, opts);
          return;
        } catch (err) {
          console.warn(`[voice] ${engine.id} failed, falling back`, err);
        }
      }
    } finally {
      if (this.abort === ctrl) {
        this.abort = null;
        getApp().set({ speaking: false });
      }
      // New phrases may now be worth preparing (the person just said something).
      this.prepared?.kick();
    }
  }

  /**
   * Read someone else's words aloud. Always the device voice: in the person's own voice it
   * would sound as if they were saying it. Sentence by sentence, as browsers cut long speech off.
   */
  async readAloud(text: string): Promise<void> {
    this.prepared?.interrupt();
    this.stop();
    const ctrl = new AbortController();
    this.abort = ctrl;
    const { settings, set } = getApp();
    set({ speaking: true });
    try {
      for (const part of text.match(/[^.!?…\n]+[.!?…\n]*/g) ?? []) {
        if (ctrl.signal.aborted) return;
        if (/[\p{L}\p{N}]/u.test(part)) await this.engines.get('webspeech')?.speak(part.trim(), { volume: settings.volume, rate: settings.rate, signal: ctrl.signal, lang: currentLocale() });
      }
    } finally {
      if (this.abort === ctrl) {
        this.abort = null;
        getApp().set({ speaking: false });
      }
      this.prepared?.kick();
    }
  }

  /** Quiet preview for auditory selection feedback (does not interrupt main speech). */
  preview(text: string): void {
    if (getApp().speaking || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.volume = Math.min(1, getApp().settings.volume * 0.5);
    u.rate = 1.3;
    u.lang = currentLocale();
    const v = u.lang.startsWith('en') ? undefined : WebSpeechEngine.voiceFor(u.lang, getApp().settings.webVoiceURI);
    if (v) u.voice = v;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  stop(): void {
    this.abort?.abort();
    this.abort = null;
    for (const e of this.engines.values()) e.stop();
    this.messageBank.stop();
    getApp().set({ speaking: false });
  }
}

export const voice = new VoiceManager();
