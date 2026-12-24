/**
 * Plays one thing at a time: a radio station, a music file or a podcast (D-028, D-032). The person's voice
 * always comes first: while the app speaks, the music drops low (or waits, on devices
 * where a page cannot change its volume, such as iPads).
 */

export type PlayState = 'stopped' | 'loading' | 'playing' | 'paused';
export type PlayProblem = 'blocked' | 'unavailable';

export interface PlayerEvents {
  onState: (s: PlayState) => void;
  onProblem: (p: PlayProblem) => void;
  onEnded: () => void;
  /** Now and then while playing: how far it is, and how long it is (0 = unknown). */
  onTime?: (seconds: number, length: number) => void;
}

/** How much of the chosen volume is left while the app speaks. */
export const DUCK = 0.12;

export class MediaPlayer {
  private el: HTMLAudioElement | null = null;
  private live = false;
  private src = '';
  private revoke: (() => void) | null = null;
  private volume = 0.5;
  private ducked = false;
  private waiting = false; // paused only because the app is speaking
  private wanted = false;
  private take = 0;
  private from = 0; // where to start, once the length is known

  constructor(
    private readonly on: PlayerEvents,
    private readonly create: () => HTMLAudioElement = () => new Audio(),
  ) {}

  /** `live` streams are dropped on pause and joined again on play, so nothing keeps downloading. */
  play(src: string, opts: { live: boolean; from?: number; revoke?: () => void }): void {
    this.unload();
    this.src = src;
    this.live = opts.live;
    this.from = opts.from ?? 0;
    this.revoke = opts.revoke ?? null;
    this.start();
  }

  resume(): void {
    if (this.src) this.start();
  }

  pause(): void {
    this.wanted = false;
    this.waiting = false;
    this.take++;
    if (!this.el) return;
    this.el.pause();
    if (this.live) this.el.removeAttribute('src');
    if (this.live) this.el.load();
    this.on.onState('paused');
  }

  stop(): void {
    this.unload();
    this.on.onState('stopped');
  }

  /** Jump forwards or back, for anything but a live station. */
  seek(by: number): void {
    const el = this.el;
    if (!el || this.live || !this.src || el.readyState < 1) return;
    const end = Number.isFinite(el.duration) ? Math.max(0, el.duration - 1) : Infinity;
    el.currentTime = Math.max(0, Math.min(end, el.currentTime + by));
    this.tell();
  }

  setVolume(v: number): void {
    this.volume = v;
    this.applyVolume();
  }

  /** The app started or finished speaking. */
  duck(on: boolean): void {
    this.ducked = on;
    this.applyVolume();
    const el = this.el;
    if (!el || !this.wanted) return;
    if (on && !this.canSetVolume(el)) {
      this.waiting = true;
      el.pause();
    } else if (!on && this.waiting) {
      this.waiting = false;
      this.start();
    }
  }

  private start(): void {
    const take = ++this.take;
    const el = (this.el ??= this.make());
    this.wanted = true;
    if (el.getAttribute('src') !== this.src) el.src = this.src;
    this.applyVolume();
    this.on.onState('loading');
    if (this.ducked && !this.canSetVolume(el)) {
      this.waiting = true;
      return;
    }
    el.play().catch((err: unknown) => {
      if (take !== this.take || this.waiting) return; // something newer happened meanwhile
      this.fail(err instanceof DOMException && err.name === 'NotAllowedError' ? 'blocked' : 'unavailable');
    });
  }

  private make(): HTMLAudioElement {
    const el = this.create();
    el.preload = 'none';
    el.addEventListener('playing', () => this.wanted && this.on.onState('playing'));
    el.addEventListener('loadedmetadata', () => {
      if (this.from > 0) el.currentTime = this.from;
      this.from = 0;
    });
    el.addEventListener('timeupdate', () => this.wanted && this.tell());
    el.addEventListener('waiting', () => this.wanted && this.on.onState('loading'));
    el.addEventListener('ended', () => {
      if (!this.wanted) return;
      this.wanted = false;
      // A station that "ends" has dropped out.
      if (this.live) this.fail('unavailable');
      else this.on.onEnded();
    });
    el.addEventListener('error', () => {
      if (this.wanted && el.getAttribute('src')) this.fail('unavailable');
    });
    return el;
  }

  private tell(): void {
    // Until the start position is reached, the time would be wrong.
    if (this.el && !this.live && this.from === 0) this.on.onTime?.(this.el.currentTime, Number.isFinite(this.el.duration) ? this.el.duration : 0);
  }

  private fail(p: PlayProblem): void {
    if (p === 'blocked') this.pause();
    else this.stop();
    this.on.onProblem(p);
  }

  private unload(): void {
    this.wanted = false;
    this.waiting = false;
    this.take++;
    if (this.el) {
      this.el.pause();
      this.el.removeAttribute('src');
      this.el.load();
    }
    this.revoke?.();
    this.revoke = null;
    this.src = '';
  }

  private applyVolume(): void {
    if (this.el) this.el.volume = Math.max(0, Math.min(1, this.volume * (this.ducked ? DUCK : 1)));
  }

  /** iOS ignores volume changes and always reports 1. */
  private canSetVolume(el: HTMLAudioElement): boolean {
    return this.volume * DUCK >= 1 || el.volume < 1;
  }
}
