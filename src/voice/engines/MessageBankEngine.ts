import { msg } from '../../i18n';
import { getClip } from '../../storage/db';
import type { SpeakOptions, VoiceEngine } from '../../types/voice';

/**
 * Plays authentic personal recordings stored in IndexedDB. `speak()` takes a clip id,
 * not free text: message banking replays real audio, it does not synthesise.
 * (Recording / upload UI lands in Stage 2.)
 */
export class MessageBankEngine implements VoiceEngine {
  readonly id = 'message-bank' as const;
  readonly label = msg('My recordings');
  readonly requiresNetwork = false;
  private audio: HTMLAudioElement | null = null;
  private url: string | null = null;

  isAvailable(): boolean {
    return typeof Audio !== 'undefined';
  }

  async speak(clipId: string, opts: SpeakOptions): Promise<void> {
    const clip = await getClip(clipId);
    if (!clip) throw new Error(`Clip ${clipId} not found`);
    await this.play(clip.blob, opts);
  }

  /** Play any stored audio (a recording, or a phrase prepared ahead of time). */
  async play(blob: Blob, opts: SpeakOptions): Promise<void> {
    this.stop();
    this.url = URL.createObjectURL(blob);
    const audio = new Audio(this.url);
    audio.volume = opts.volume;
    this.audio = audio;
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      audio.onended = done;
      audio.onerror = done;
      opts.signal?.addEventListener('abort', () => {
        audio.pause();
        done();
      });
      audio.play().catch(done);
    });
    this.cleanup(audio);
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause();
      this.cleanup(this.audio);
    }
  }

  private cleanup(a: HTMLAudioElement): void {
    if (this.audio !== a) return;
    if (this.url) URL.revokeObjectURL(this.url);
    this.audio = null;
    this.url = null;
  }
}
