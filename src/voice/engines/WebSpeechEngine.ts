import { currentLocale, msg } from '../../i18n';
import type { SpeakOptions, VoiceEngine } from '../../types/voice';

/** Baseline engine: the browser/OS voices. Always present, works offline for local voices. */
export class WebSpeechEngine implements VoiceEngine {
  readonly id = 'webspeech' as const;
  readonly label = msg('Device voice');
  readonly requiresNetwork = false;

  constructor(private getVoiceURI: () => string | null) {}

  isAvailable(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  static voices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
  }

  /** The voice for a language: the person's choice if it speaks it, else the closest region, else any. */
  static voiceFor(lang: string, chosen: string | null, all = WebSpeechEngine.voices()): SpeechSynthesisVoice | undefined {
    const code = (l: string) => l.toLowerCase().replace('_', '-');
    const fits = all.filter((v) => code(v.lang).slice(0, 2) === code(lang).slice(0, 2));
    return fits.find((v) => v.voiceURI === chosen) ?? fits.find((v) => code(v.lang) === code(lang) && v.localService) ?? fits.find((v) => code(v.lang) === code(lang)) ?? fits.find((v) => v.default) ?? fits.find((v) => v.localService) ?? fits[0];
  }

  speak(text: string, opts: SpeakOptions): Promise<void> {
    if (!this.isAvailable() || !text.trim()) return Promise.resolve();
    const synth = window.speechSynthesis;
    return new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.volume = opts.volume;
      u.rate = opts.rate;
      const lang = opts.lang ?? currentLocale();
      const chosen = this.getVoiceURI();
      const voice = WebSpeechEngine.voiceFor(lang, chosen);
      u.lang = voice?.lang ?? lang;
      // With no choice made, English keeps the system's own default voice.
      if (voice && (voice.voiceURI === chosen || !lang.startsWith('en'))) u.voice = voice;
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
