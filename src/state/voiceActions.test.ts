import { describe, expect, it } from 'vitest';
import { afterVoiceFilesWiped, bankSpeechMs, makeVoiceFromRecordings, removePersonalVoice } from './voiceActions';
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
