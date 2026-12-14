import type { SpeakOptions, VoiceEngine } from '../../types/voice';

/** Baseline engine: the browser/OS voices. Always present, works offline for local voices. */
export class WebSpeechEngine implements VoiceEngine {
  readonly id = 'webspeech' as const;
  readonly label = 'Device voice';
  readonly requiresNetwork = false;

  constructor(private getVoiceURI: () => string | null) {}

  isAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  static voices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
  }

  speak(text: string, opts: SpeakOptions): Promise<void> {
    if (!this.isAvailable() || !text.trim()) return Promise.resolve();
    const synth = window.speechSynthesis;
    return new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.volume = opts.volume;
      u.rate = opts.rate;
      const uri = this.getVoiceURI();
      const voice = uri ? WebSpeechEngine.voices().find((v) => v.voiceURI === uri) : undefined;
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      }
      const done = () => resolve();
      u.onend = done;
      u.onerror = done;
      opts.signal?.addEventListener('abort', () => {
        synth.cancel();
        done();
      });
      synth.speak(u);
    });
  }

  stop(): void {
    if (this.isAvailable()) window.speechSynthesis.cancel();
  }
}
