import { describe, expect, it } from 'vitest';
import { joinWithGaps, parseVoiceManifest, pickReferenceClips, speedVerdict, REFERENCE_MAX_MS, type ClipInfo } from './offlineVoiceModel';

// Shape of pocket-tts-onnx's en/manifest.json (sizes illustrative).
const good = {
  version: 1,
  model: { file: 'pocket-tts-english.onnx', bytes: 177_000_000, sha256: 'a'.repeat(64) },
  assets: { file: 'assets.json', bytes: 1_600_000, sha256: 'b'.repeat(64) },
  encoder: { file: 'encoder.onnx', bytes: 39_000_000, sha256: 'c'.repeat(64) },
  sampleRate: 24000,
  voices: ['alba', 'marius'],
  phonemes: false,
};

describe('voice model manifest', () => {
  it('accepts the mirrored manifest and sizes both downloads', () => {
    const m = parseVoiceManifest(good);
    expect(m.sampleRate).toBe(24000);
    expect(m.bytes).toBe(177_000_000 + 1_600_000);
    expect(m.encoderBytes).toBe(39_000_000);
    expect(m.voices).toEqual(['alba', 'marius']);
  });

  it('refuses anything but bare file names, so nothing can load from another host (D-011)', () => {
    expect(() => parseVoiceManifest({ ...good, model: { ...good.model, file: 'https://huggingface.co/x.onnx' } })).toThrow();
    expect(() => parseVoiceManifest({ ...good, assets: { ...good.assets, file: '../assets.json' } })).toThrow();
    expect(() => parseVoiceManifest({ ...good, encoder: { ...good.encoder, file: 'sub/encoder.onnx' } })).toThrow();
  });

  it('needs the voice encoder, which makes the person’s voice', () => {
    expect(() => parseVoiceManifest({ ...good, encoder: null })).toThrow(/voice encoder/);
  });
});

const clip = (id: string, durationMs: number, createdAt: number): ClipInfo => ({ id, durationMs, createdAt, kind: 'say' });

describe('choosing recordings for the voice sample', () => {
  it('uses the earliest recordings first (speech may change over time)', () => {
    const picks = pickReferenceClips([clip('late', 4000, 300), clip('early', 4000, 100), clip('mid', 4000, 200)], 7000);
    expect(picks.map((c) => c.id)).toEqual(['early', 'mid']);
  });

  it('skips single words and stops near the target', () => {
    const picks = pickReferenceClips([clip('yes', 600, 1), clip('a', 5000, 2), clip('b', 5000, 3), clip('c', 5000, 4), clip('d', 5000, 5)]);
    expect(picks.map((c) => c.id)).toEqual(['a', 'b', 'c']);
  });

  it('never goes past what the encoder reads', () => {
    const picks = pickReferenceClips([clip('a', 12000, 1), clip('b', 12000, 2), clip('c', 3000, 3)], 30000);
    expect(picks.reduce((n, c) => n + c.durationMs, 0)).toBeLessThanOrEqual(REFERENCE_MAX_MS);
  });
});

describe('joinWithGaps', () => {
  it('puts a short pause between clips', () => {
    const out = joinWithGaps([new Float32Array([1, 1]), new Float32Array([2, 2])], 4, 0.5);
    expect([...out]).toEqual([1, 1, 0, 0, 2, 2]);
  });

  it('caps the length', () => {
    const out = joinWithGaps([new Float32Array(10).fill(1), new Float32Array(10).fill(1)], 10, 0, 1.5);
    expect(out.length).toBe(15);
  });
});

describe('speed verdict', () => {
  it('turns measurements into plain advice', () => {
    expect(speedVerdict({ firstAudioMs: 300, rtf: 0.2 })).toBe('live');
    expect(speedVerdict({ firstAudioMs: 1500, rtf: 0.5 })).toBe('mostly-live');
    expect(speedVerdict({ firstAudioMs: 400, rtf: 0.9 })).toBe('mostly-live');
    expect(speedVerdict({ firstAudioMs: 2000, rtf: 1.6 })).toBe('prepared');
  });
});
