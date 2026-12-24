import { prepareQueue, preparedKey, type PrepareSources } from './prepared';

/**
 * Prepares phrases in the person's offline voice while the app is idle (D-022).
 *
 * - One phrase at a time, only after a quiet spell (no speech for `idleMs`).
 * - Real speech always wins: `interrupt()` aborts the phrase being prepared at once.
 * - Keeps phrases for the current voice only; switching voices starts again.
 * Dependencies are injected so the loop can be unit tested without a model.
 */

export interface PreparerEngine {
  isAvailable(): boolean;
  voiceKey(): string | null;
  synthesize(text: string, signal?: AbortSignal): Promise<{ pcm: Float32Array; sampleRate: number; gain: number } | null>;
}

export interface PreparerStore {
  keysFor(voiceKey: string): Promise<string[]>;
  get(key: string): Promise<Blob | null>;
  put(key: string, voiceKey: string, text: string, wav: Blob): Promise<void>;
  /** Delete phrases of every other voice. */
  keepOnly(voiceKey: string): Promise<void>;
}

export interface PreparerProgress {
  done: number;
  total: number;
  active: boolean;
}

export interface PreparerDeps {
  engine: PreparerEngine;
  store: PreparerStore;
  sources: () => PrepareSources;
  enabled: () => boolean;
  /** True while the person is speaking or anything else needs the voice. */
  busy: () => boolean;
  encode: (pcm: Float32Array, sampleRate: number, gain: number) => Blob;
  onProgress: (p: PreparerProgress) => void;
  idleMs?: number;
  gapMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export class PhrasePreparer {
  private voiceKey: string | null = null;
  private known = new Set<string>();
  private running = false;
  private again = false;
  private ctrl: AbortController | null = null;
  private lastSpeechAt = -Infinity;
  private stopped = false;

  constructor(private d: PreparerDeps) {}

  private now(): number {
    return this.d.now?.() ?? Date.now();
  }

  private sleep(ms: number): Promise<void> {
    return this.d.sleep?.(ms) ?? new Promise((r) => setTimeout(r, ms));
  }

  /** The prepared audio for `text` in the current voice, if there is one. */
  async lookup(text: string): Promise<Blob | null> {
    const vk = this.d.engine.isAvailable() ? this.d.engine.voiceKey() : null;
    if (!vk || vk !== this.voiceKey) return null;
    const key = preparedKey(vk, text);
    if (!this.known.has(key)) return null;
    return this.d.store.get(key);
  }

  /** The person started speaking: stop preparing at once and wait for quiet again. */
  interrupt(): void {
    this.lastSpeechAt = this.now();
    this.ctrl?.abort();
  }

  /** Something changed (voice ready, boards, new phrases): check for work. */
  kick(): void {
    if (this.stopped) return;
    if (this.running) {
      this.again = true;
      return;
    }
    void this.loop();
  }

  stop(): void {
    this.stopped = true;
    this.ctrl?.abort();
  }

  /** Forget everything in memory (after the privacy wipe). */
  reset(): void {
    this.ctrl?.abort();
    this.voiceKey = null;
    this.known.clear();
    this.d.onProgress({ done: 0, total: 0, active: false });
  }

  private async loop(): Promise<void> {
    this.running = true;
    try {
      do {
        this.again = false;
        await this.work();
      } while (this.again && !this.stopped);
    } finally {
      this.running = false;
    }
  }

  private async work(): Promise<void> {
    const idleMs = this.d.idleMs ?? 1500;
    for (;;) {
      if (this.stopped || !this.d.enabled() || !this.d.engine.isAvailable()) {
        this.d.onProgress({ done: this.known.size, total: 0, active: false });
        return;
      }
      const vk = this.d.engine.voiceKey();
      if (!vk) return;
      if (vk !== this.voiceKey) {
        this.voiceKey = vk;
        this.known = new Set(await this.d.store.keysFor(vk).catch(() => []));
        await this.d.store.keepOnly(vk).catch(() => {});
      }
      const all = prepareQueue(this.d.sources());
      const todo = all.filter((t) => !this.known.has(preparedKey(vk, t)));
      const done = all.length - todo.length;
      this.d.onProgress({ done, total: all.length, active: todo.length > 0 });
      const next = todo[0];
      if (next === undefined) return;

      // Wait for a quiet spell; real speech always comes first.
      while (!this.stopped && (this.d.busy() || this.now() - this.lastSpeechAt < idleMs)) await this.sleep(250);
      if (this.stopped || this.d.engine.voiceKey() !== vk) continue;

      const ctrl = new AbortController();
      this.ctrl = ctrl;
      let result: Awaited<ReturnType<PreparerEngine['synthesize']>> = null;
      try {
        result = await this.d.engine.synthesize(next, ctrl.signal);
      } catch {
        result = null;
      } finally {
        if (this.ctrl === ctrl) this.ctrl = null;
      }
      if (ctrl.signal.aborted) continue; // interrupted by real speech: try again when quiet
      if (!result || this.d.engine.voiceKey() !== vk) {
        await this.sleep(this.d.gapMs ?? 250);
        if (!result) return; // generation failed: don't spin; the next kick retries
        continue;
      }
      const key = preparedKey(vk, next);
      await this.d.store.put(key, vk, next, this.d.encode(result.pcm, result.sampleRate, result.gain)).catch(() => {});
      this.known.add(key);
      await this.sleep(this.d.gapMs ?? 250);
    }
  }
}
