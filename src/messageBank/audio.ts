import { msg } from '../i18n';
/**
 * Audio helpers for the message bank. Pure (no Web Audio) and unit-tested,
 * except `decodeToMono`, which needs a browser.
 *
 * Kept recordings are stored as 16-bit mono WAV: the format message-banking
 * programmes recommend, and what voice-banking services accept if the
 * recordings are later used to build a synthetic voice ("double dipping").
 */

export interface LevelReport {
  peak: number;
  rms: number;
  /** Plain advice for the person recording. */
  verdict: 'ok' | 'silent' | 'quiet' | 'loud';
}

const CLIP_LEVEL = 0.99;

export function analyseLevel(samples: Float32Array): LevelReport {
  let peak = 0;
  let sum = 0;
  let clipped = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]!);
    if (a > peak) peak = a;
    if (a >= CLIP_LEVEL) clipped++;
    sum += a * a;
  }
  const rms = samples.length ? Math.sqrt(sum / samples.length) : 0;
  const verdict: LevelReport['verdict'] =
    peak < 0.02 ? 'silent' : clipped > samples.length * 0.001 ? 'loud' : peak < 0.12 ? 'quiet' : 'ok';
  return { peak, rms, verdict };
}

export const LEVEL_ADVICE: Record<LevelReport['verdict'], string> = {
  ok: '',
  silent: msg('That was silent. Check the microphone is on and close to your mouth.'),
  quiet: msg('That was a bit quiet. Try moving the microphone closer.'),
  loud: msg('That was a bit loud and may sound distorted. Try moving the microphone back a little.'),
};

/**
 * Cut leading and trailing silence (keeping a little padding), so a banked
 * message starts the moment it is selected.
 */
export function trimSilence(samples: Float32Array, sampleRate: number, threshold = 0.02, padMs = 150): Float32Array {
  const win = Math.max(1, Math.round(sampleRate * 0.01)); // 10 ms windows
  const loud = (start: number) => {
    let m = 0;
    for (let i = start; i < Math.min(samples.length, start + win); i++) m = Math.max(m, Math.abs(samples[i]!));
    return m >= threshold;
  };
  let first = -1;
  for (let i = 0; i < samples.length; i += win) {
    if (loud(i)) {
      first = i;
      break;
    }
  }
  if (first < 0) return samples; // nothing above the threshold: leave it for the level check to flag
  let last = first;
  for (let i = Math.floor((samples.length - 1) / win) * win; i >= first; i -= win) {
    if (loud(i)) {
      last = Math.min(samples.length, i + win);
      break;
    }
  }
  const pad = Math.round((sampleRate * padMs) / 1000);
  return samples.subarray(Math.max(0, first - pad), Math.min(samples.length, last + pad));
}

/** Average channels to mono. */
export function toMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0]!;
  const n = Math.min(...channels.map((c) => c.length));
  const out = new Float32Array(n);
  for (const c of channels) for (let i = 0; i < n; i++) out[i]! += c[i]! / channels.length;
  return out;
}

/** 16-bit PCM mono WAV. */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const bytes = samples.length * 2;
  const buf = new ArrayBuffer(44 + bytes);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + bytes, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true); // PCM chunk size
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true); // byte rate
  v.setUint16(32, 2, true); // block align
  v.setUint16(34, 16, true); // bits per sample
  str(36, 'data');
  v.setUint32(40, bytes, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]!));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buf;
}

/** Browser only: decode any audio the browser can play (webm, ogg, mp3, wav, m4a) to mono samples. */
export async function decodeToMono(blob: Blob): Promise<{ samples: Float32Array; sampleRate: number }> {
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
    return { samples: toMono(channels), sampleRate: audio.sampleRate };
  } finally {
    void ctx.close();
  }
}

/** Browser only: turn a raw recording or imported file into the clip we keep. */
export async function prepareClip(blob: Blob): Promise<{ wav: Blob; durationMs: number; level: LevelReport }> {
  const { samples, sampleRate } = await decodeToMono(blob);
  const level = analyseLevel(samples);
  const trimmed = trimSilence(samples, sampleRate);
  return {
    wav: new Blob([encodeWav(trimmed, sampleRate)], { type: 'audio/wav' }),
    durationMs: Math.round((trimmed.length / sampleRate) * 1000),
    level,
  };
}
