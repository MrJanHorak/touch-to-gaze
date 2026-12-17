import { describe, expect, it } from 'vitest';
import { analyseLevel, encodeWav, toMono, trimSilence } from './audio';

const SR = 16000;
function tone(seconds: number, amp: number, silenceBefore = 0, silenceAfter = 0): Float32Array {
  const n = Math.round(SR * (silenceBefore + seconds + silenceAfter));
  const s = new Float32Array(n);
  const a = Math.round(SR * silenceBefore);
  const b = a + Math.round(SR * seconds);
  for (let i = a; i < b; i++) s[i] = amp * Math.sin((2 * Math.PI * 220 * i) / SR);
  return s;
}

describe('message bank audio', () => {
  it('judges recording level in plain terms', () => {
    expect(analyseLevel(tone(1, 0.5)).verdict).toBe('ok');
    expect(analyseLevel(tone(1, 0.06)).verdict).toBe('quiet');
    expect(analyseLevel(tone(1, 0.005)).verdict).toBe('silent');
    expect(analyseLevel(tone(1, 1.4)).verdict).toBe('loud'); // clipped
    expect(analyseLevel(new Float32Array(0)).verdict).toBe('silent');
  });

  it('trims silence at both ends but keeps a little padding', () => {
    const s = tone(0.5, 0.5, 1, 2);
    const t = trimSilence(s, SR);
    const seconds = t.length / SR;
    expect(seconds).toBeGreaterThan(0.5);
    expect(seconds).toBeLessThan(0.5 + 0.35);
    expect(trimSilence(new Float32Array(SR), SR).length).toBe(SR); // all silent: unchanged
  });

  it('writes a valid 16-bit mono WAV', () => {
    const s = tone(0.1, 0.5);
    const buf = encodeWav(s, SR);
    const v = new DataView(buf);
    const tag = (o: number) => String.fromCharCode(...new Uint8Array(buf, o, 4));
    expect(tag(0)).toBe('RIFF');
    expect(tag(8)).toBe('WAVE');
    expect(v.getUint16(22, true)).toBe(1);
    expect(v.getUint32(24, true)).toBe(SR);
    expect(v.getUint16(34, true)).toBe(16);
    expect(v.getUint32(40, true)).toBe(s.length * 2);
    expect(buf.byteLength).toBe(44 + s.length * 2);
    expect(Math.abs(v.getInt16(44 + 2 * 9, true) / 0x7fff - s[9]!)).toBeLessThan(1e-3);
  });

  it('mixes stereo to mono', () => {
    expect([...toMono([new Float32Array([1, 0]), new Float32Array([0, 1])])]).toEqual([0.5, 0.5]);
  });
});
