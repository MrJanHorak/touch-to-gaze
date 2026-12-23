/**
 * Gapless playback of streamed mono PCM chunks (Pocket TTS yields 80 ms frames).
 * Chunks are scheduled back to back on one clock; if generation falls behind
 * real time, the next chunk starts a little after "now" instead of in the past.
 * `stop()` silences everything already scheduled at once.
 *
 * Written against a minimal AudioContext shape so it can be unit tested.
 */

export interface PlayableSource {
  buffer: unknown;
  connect(dest: unknown): unknown;
  start(when: number): void;
  stop(when?: number): void;
  onended: (() => void) | null;
}

export interface AudioCtxLike {
  readonly currentTime: number;
  readonly destination: unknown;
  createBuffer(channels: number, length: number, sampleRate: number): { getChannelData(c: number): Float32Array; duration: number };
  createBufferSource(): PlayableSource;
  createGain(): { gain: { value: number }; connect(dest: unknown): unknown; disconnect(): void };
}

/** Small lead so the first chunk isn't scheduled in the past while the audio thread wakes. */
export const START_LEAD_S = 0.03;

export class PcmPlayer {
  private cursor = 0;
  private live = new Set<PlayableSource>();
  private gain: ReturnType<AudioCtxLike['createGain']>;
  private stopped = false;
  private waiters: (() => void)[] = [];

  constructor(
    private ctx: AudioCtxLike,
    volume: number,
  ) {
    this.gain = ctx.createGain();
    this.gain.gain.value = volume;
    this.gain.connect(ctx.destination);
  }

  /** Schedule one chunk. Returns when it will start (seconds, context clock). */
  push(pcm: Float32Array, sampleRate: number): number {
    if (this.stopped || pcm.length === 0) return this.cursor;
    const buf = this.ctx.createBuffer(1, pcm.length, sampleRate);
    buf.getChannelData(0).set(pcm);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.gain);
    const at = Math.max(this.cursor, this.ctx.currentTime + START_LEAD_S);
    src.start(at);
    this.cursor = at + buf.duration;
    this.live.add(src);
    src.onended = () => {
      this.live.delete(src);
      if (this.live.size === 0) this.flushWaiters();
    };
    return at;
  }

  /** Resolves once everything scheduled so far has played (or playback was stopped). */
  drained(): Promise<void> {
    if (this.stopped || this.live.size === 0) return Promise.resolve();
    return new Promise((r) => this.waiters.push(r));
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const s of this.live) {
      try {
        s.stop();
      } catch {
        /* already ended */
      }
    }
    this.live.clear();
    this.gain.disconnect();
    this.flushWaiters();
  }

  get isStopped(): boolean {
    return this.stopped;
  }

  private flushWaiters(): void {
    const w = this.waiters;
    this.waiters = [];
    for (const r of w) r();
  }
}
