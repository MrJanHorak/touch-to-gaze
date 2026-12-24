import { describe, expect, it } from 'vitest';
import { afterVoiceFilesWiped, bankSpeechMs, discardTriedVoice, keepVoice, makeVoiceFromRecordings, removePersonalVoice, sampleFromAudio, setLegacyWish } from './voiceActions';
import { getApp } from './store';
import { listVoiceFiles, putVoiceFile } from '../storage/db';
import { levelGain } from '../voice/engines/PocketEngine';

describe('making the person’s voice', () => {
  it('asks for more recordings when there is too little speech, and stores nothing', async () => {
    getApp().set({ bankClips: [{ id: 'c1', text: 'Yes', createdAt: 1, durationMs: 700 }, { id: 'c2', text: 'I need water', createdAt: 2, durationMs: 2000 }] });
    expect(bankSpeechMs()).toBe(2000);
    expect(await makeVoiceFromRecordings()).toBe(false);
    expect(getApp().notice).toMatch(/Record a few more phrases first \(about 4 more seconds/);
    expect(await listVoiceFiles()).toEqual([]);
  });

  it('removing the voice deletes the saved sample and goes back to the default voice', async () => {
    await putVoiceFile({ id: 'v1', name: 'My voice', blob: new Blob(['x']), createdAt: 1, source: 'bank' });
    getApp().updateSettings({ offlineVoiceName: 'mine' });
    await removePersonalVoice();
    expect(await listVoiceFiles()).toEqual([]);
    expect(getApp().settings.offlineVoiceName).toBeNull();
    expect(getApp().offlineVoice.personalReady).toBe(false);
  });

  it('after the privacy wipe the personal voice is no longer selected', () => {
    getApp().updateSettings({ offlineVoiceName: 'mine' });
    afterVoiceFilesWiped();
    expect(getApp().settings.offlineVoiceName).toBeNull();
  });
});

describe('levelGain', () => {
  it('raises a quiet voice towards the built-in voices’ loudness, without clipping', () => {
    const quiet = new Float32Array(2400).map((_, i) => 0.02 * Math.sin(i / 5));
    const g = levelGain(quiet);
    expect(g).toBeGreaterThan(4);
    expect(g * 0.02).toBeLessThan(10 ** (-1 / 20));
  });

  it('leaves silence alone and never boosts wildly', () => {
    expect(levelGain(new Float32Array(100))).toBe(1);
    expect(levelGain(new Float32Array(100).fill(0.00002))).toBe(1);
  });
});

describe('keep or discard a voice that was tried', () => {
  const sample = { sample: new Float32Array(24000 * 8).map((_, i) => 0.2 * Math.sin(i / 7)), rate: 24000, meta: { name: 'My voice', source: 'reading' as const } };

  it('keeping stores one sample with who agreed to it, and selects the voice', async () => {
    await putVoiceFile({ id: 'old', name: 'Old', blob: new Blob(['x']), createdAt: 1 });
    expect(await keepVoice(sample, 'helper-with-permission')).toBe(true);
    const files = await listVoiceFiles();
    expect(files).toHaveLength(1);
    expect(files[0]!.consent?.by).toBe('helper-with-permission');
    expect(files[0]!.source).toBe('reading');
    expect(getApp().settings.voiceEngine).toBe('local-wasm');
    expect(getApp().settings.offlineVoiceName).toBe('mine');
  });

  it('discarding with nothing tried keeps the saved voice untouched', async () => {
    await putVoiceFile({ id: 'keep-me', name: 'Mine', blob: new Blob(['x']), createdAt: 1 });
    await discardTriedVoice();
    expect((await listVoiceFiles()).map((f) => f.id)).toContain('keep-me');
  });

  it('a short reading is turned down with a gentle message', async () => {
    const r = await sampleFromAudio(new Blob(['not audio']), 'reading');
    expect(r.ok).toBe(false);
  });

  it('records the wishes for later with the date', () => {
    setLegacyWish('keep-recordings');
    expect(getApp().settings.legacyVoiceWish).toBe('keep-recordings');
    expect(getApp().settings.legacyVoiceWishAt).toBeTypeOf('number');
  });
});

describe('wishes note for the family copy', () => {
  it('is written only once a wish was chosen', async () => {
    const { wishesNote } = await import('./messageBank');
    expect(wishesNote(null, null)).toBeNull();
    expect(wishesNote('keep-all', new Date(2026, 11, 23, 21).getTime())).toMatch(/2026-12-23[\s\S]*Keep my voice and my recordings for my family/);
  });
});
