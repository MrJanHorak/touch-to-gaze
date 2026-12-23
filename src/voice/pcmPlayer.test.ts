import { describe, expect, it } from 'vitest';
import { PcmPlayer, START_LEAD_S, type AudioCtxLike, type PlayableSource } from './pcmPlayer';

class FakeCtx implements AudioCtxLike {
  currentTime = 0;
  destination = {};
  sources: (PlayableSource & { at: number; stopped: boolean; duration: number })[] = [];
  createBuffer(_c: number, length: number, sampleRate: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data, duration: length / sampleRate };
  }
  createBufferSource() {
    const s = {
      buffer: null as unknown,
      at: -1,
      stopped: false,
      get duration() {
        return (this.buffer as { duration: number }).duration;
      },
      connect: () => undefined,
      start(when: number) {
        s.at = when;
      },
      stop() {
        s.stopped = true;
      },
      onended: null as (() => void) | null,
    };
    this.sources.push(s);
    return s;
  }
  createGain() {
    return { gain: { value: 1 }, connect: () => undefined, disconnect: () => undefined };
  }
  /** Fire onended for sources whose audio has finished by `t`. */
  advance(t: number) {
    this.currentTime = t;
    for (const s of this.sources) if (!s.stopped && s.at + s.duration <= t + 1e-9) s.onended?.();
  }
}

const chunk = (ms: number, rate = 24000) => new Float32Array((rate * ms) / 1000);

describe('PcmPlayer', () => {
  it('plays streamed 80 ms chunks back to back with no gaps', () => {
    const ctx = new FakeCtx();
    const p = new PcmPlayer(ctx, 1);
    const a = p.push(chunk(80), 24000);
    const b = p.push(chunk(80), 24000);
    expect(a).toBeCloseTo(START_LEAD_S);
    expect(b).toBeCloseTo(a + 0.08);
  });

  it('never schedules in the past when generation falls behind', () => {
    const ctx = new FakeCtx();
    const p = new PcmPlayer(ctx, 1);
    p.push(chunk(80), 24000);
    ctx.currentTime = 1; // generation stalled for a second
    expect(p.push(chunk(80), 24000)).toBeCloseTo(1 + START_LEAD_S);
  });

  it('drained() resolves when the last chunk has played', async () => {
    const ctx = new FakeCtx();
    const p = new PcmPlayer(ctx, 1);
    p.push(chunk(80), 24000);
    p.push(chunk(80), 24000);
    let done = false;
    const d = p.drained().then(() => (done = true));
    ctx.advance(0.15);
    await Promise.resolve();
    expect(done).toBe(false);
    ctx.advance(0.2);
    await d;
    expect(done).toBe(true);
  });

  it('stop() silences everything already scheduled and ignores later chunks', async () => {
    const ctx = new FakeCtx();
    const p = new PcmPlayer(ctx, 1);
    p.push(chunk(80), 24000);
    p.push(chunk(80), 24000);
    const d = p.drained();
    p.stop();
    await d;
    expect(ctx.sources.every((s) => s.stopped)).toBe(true);
    p.push(chunk(80), 24000);
    expect(ctx.sources.length).toBe(2);
  });
});
