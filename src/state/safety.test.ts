import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as store from '../storage/db';
import { protectStorage, storageProtection } from '../storage/persist';
import { learnedPhrases, learnPhrase, phraseUsage } from '../prediction/usage';
import { forgetSpokenMessages, wipePersonalData } from './privacyActions';
import { keepVoice, type VoiceSample } from './voiceActions';
import { getApp } from './store';
import { STARTER_PHRASES } from '../prediction/phrases';

const sample: VoiceSample = { sample: new Float32Array(24000), rate: 24000, meta: { name: 'My voice', source: 'reading' } };

describe('keeping a new voice never loses the old one', () => {
  beforeEach(async () => {
    await (await store.db()).clear('voices');
    await store.putVoiceFile({ id: 'old', name: 'Old', blob: new Blob(['x']), createdAt: 1 });
  });

  it('storage full: the old voice is still saved, and the caller is told', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const saved = await keepVoice(sample, 'self');
    put.mockRestore();
    expect(saved).toBe(false);
    expect((await store.listVoiceFiles()).map((v) => v.id)).toEqual(['old']);
  });

  it('fails half-way, after the new voice was written: nothing changes', async () => {
    const del = vi.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(() => {
      throw new DOMException('gone', 'UnknownError');
    });
    await expect(store.replaceVoiceFile({ id: 'new', name: 'New', blob: new Blob(['y']), createdAt: 2 })).rejects.toThrow();
    del.mockRestore();
    expect((await store.listVoiceFiles()).map((v) => v.id)).toEqual(['old']);
  });

  it('normally the new voice replaces the old one', async () => {
    expect(await keepVoice(sample, 'self')).toBe(true);
    const files = await store.listVoiceFiles();
    expect(files).toHaveLength(1);
    expect(files[0]!.id).not.toBe('old');
  });
});

describe('protected storage', () => {
  const fake = (persisted: boolean, grant: boolean) => ({ persisted: vi.fn(async () => persisted), persist: vi.fn(async () => grant) });

  it('asks the browser, and reports honestly when it says no', async () => {
    expect(await protectStorage(fake(false, true))).toBe('protected');
    expect(await protectStorage(fake(false, false))).toBe('unprotected');
    expect(await protectStorage(undefined)).toBe('unknown');
  });

  it('does not ask again once granted, and only looking never asks', async () => {
    const s = fake(true, true);
    expect(await protectStorage(s)).toBe('protected');
    expect(s.persist).not.toHaveBeenCalled();
    const l = fake(false, true);
    expect(await storageProtection(l)).toBe('unprotected');
    expect(l.persist).not.toHaveBeenCalled();
  });
});

describe('erasing what the person has said', () => {
  const prepared = (text: string) => ({ key: text, voiceKey: 'v', text, blob: new Blob(['x']), createdAt: 1 });
  const preparedTexts = async () => (await (await store.db()).getAll('prepared')).map((p) => p.text);

  beforeEach(async () => {
    await store.bumpUsage('something private', 'en');
    learnPhrase('something private');
    getApp().updateSettings({ myWords: ['rafaela'], dwellMs: 900 });
    await store.putPrepared(prepared('something private'));
    await store.putPrepared(prepared(STARTER_PHRASES[0]!));
    await store.putVoiceFile({ id: 'keep', name: 'Mine', blob: new Blob(['x']), createdAt: 1 });
  });

  const expectForgotten = async () => {
    expect(await store.listUsage()).toEqual([]);
    expect(phraseUsage.size).toBe(0);
    expect(learnedPhrases).toEqual([]);
    expect(getApp().settings.myWords).toEqual([]);
    expect(await preparedTexts()).not.toContain('something private');
    expect(getApp().settings.dwellMs).toBe(900); // other settings stay
  };

  it('“Forget what I’ve said” also removes its prepared audio, and leaves the voice and common phrases', async () => {
    expect(await forgetSpokenMessages()).toBe(true);
    await expectForgotten();
    expect(await preparedTexts()).toContain(STARTER_PHRASES[0]);
    expect((await store.listVoiceFiles()).map((v) => v.id)).toContain('keep');
  });

  it('“Delete all personal data” removes it too', async () => {
    expect(await wipePersonalData()).toBe(true);
    await expectForgotten();
    expect(await store.listVoiceFiles()).toEqual([]);
  });
});
