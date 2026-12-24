import { t } from '../i18n';
/**
 * Microphone recording for the message bank (browser only).
 *
 * Noise suppression, echo cancellation and automatic gain are switched off:
 * they reshape the voice, and the point of message banking is to keep it
 * exactly as it is. A quiet room does that job better (see RECORDING_TIPS).
 * Audio never leaves the device.
 */
export class MicRecorder {
  private stream: MediaStream | null = null;
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private buf: Float32Array<ArrayBuffer> | null = null;
  startedAt = 0;

  static supported(): boolean {
    return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  }

  async start(): Promise<void> {
    this.cancel();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      video: false,
    });
    this.stream = stream;
    this.chunks = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.rec = rec;
    // Live level meter, so the person can see the microphone hears them.
    try {
      this.ctx = new AudioContext();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.buf = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));
      this.ctx.createMediaStreamSource(stream).connect(this.analyser);
    } catch {
      this.analyser = null; // the meter is a nicety; recording still works
    }
    rec.start();
    this.startedAt = performance.now();
  }

  /** 0–1, roughly how loud the microphone is right now. */
  level(): number {
    if (!this.analyser || !this.buf) return 0;
    this.analyser.getFloatTimeDomainData(this.buf);
    let peak = 0;
    for (const v of this.buf) peak = Math.max(peak, Math.abs(v));
    return Math.min(1, peak);
  }

  get recording(): boolean {
    return this.rec?.state === 'recording';
  }

  async stop(): Promise<Blob> {
    const rec = this.rec;
    if (!rec) throw new Error('Not recording');
    const done = new Promise<void>((resolve) => (rec.onstop = () => resolve()));
    if (rec.state !== 'inactive') rec.stop();
    await done;
    const blob = new Blob(this.chunks, { type: rec.mimeType || 'audio/webm' });
    this.release();
    return blob;
  }

  cancel(): void {
    if (this.rec && this.rec.state !== 'inactive') {
      this.rec.onstop = null;
      this.rec.stop();
    }
    this.release();
  }

  private release(): void {
    for (const t of this.stream?.getTracks() ?? []) t.stop();
    void this.ctx?.close().catch(() => {});
    this.stream = null;
    this.rec = null;
    this.ctx = null;
    this.analyser = null;
    this.chunks = [];
  }
}

/** Plain-language reason a recording could not start. */
export function micErrorMessage(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return t('The microphone is blocked. Allow it in the browser’s site settings, then try again.');
  if (name === 'NotFoundError') return t('No microphone found. Plug one in, or import recordings from a phone or recorder.');
  return t('The microphone could not start. Try again, or import a recording instead.');
}
