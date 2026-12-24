import JSZip from 'jszip';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_VERSION, readBackup } from '../backup/format';
import { checkedSettings, mergeSettings } from '../backup/settings';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { checkBoards } from '../obf/validate';
import { forgetLearned, phraseUsage } from '../prediction/usage';
import * as store from '../storage/db';
import { DEFAULT_SETTINGS } from '../types/settings';
import { blobBytes } from '../util/blobBytes';
import { makeBackup, openBackup, recordingsSinceBackup, restoreBackup } from './backup';
import { clipForMessage, keepRecording, loadMessageBank } from './messageBank';
import { getApp } from './store';

// jsdom's Blob is lost by the simulated IndexedDB (it can't be cloned); Node's is kept, like a real browser's.
await vi.hoisted(async () => {
  globalThis.Blob = (await import('node:buffer')).Blob as unknown as typeof Blob;
});

const audio = (s: string) => new Blob([s], { type: 'audio/wav' });
const text = async (b: Blob) => new TextDecoder().decode(await blobBytes(b));
const STORES = ['boards', 'clips', 'voices', 'usage', 'bank', 'settings', 'secrets', 'prepared', 'calibration'] as const;

/** A brand-new device: empty storage, starter boards, default settings. */
async function newDevice(): Promise<void> {
  const d = await store.db();
  for (const s of STORES) await d.clear(s);
  for (const b of STARTER_BOARDS) await store.putBoard(structuredClone(b));
  forgetLearned();
  getApp().set({ settings: DEFAULT_SETTINGS, boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, structuredClone(b)])), boardStack: ['ttg-daily-care'], utterance: '' });
  await loadMessageBank();
}

/** A device in use: recordings, a voice, what was said, settings, and things that must never travel. */
async function usedDevice(): Promise<void> {
  await newDevice();
  await keepRecording(audio('REAL yes'), { text: 'Yes', source: 'recorded', durationMs: 700 });
  await keepRecording(audio('REAL story'), { text: 'The lake / "summer"', kind: 'yours', source: 'imported', durationMs: 9000 });
  await store.putVoiceFile({ id: 'v1', name: 'My voice', blob: audio('SAMPLE'), createdAt: 5, source: 'reading', consent: { by: 'helper-with-permission', at: 5 } });
  await store.bumpUsage('a private message');
  await (await store.db()).put('secrets', { id: 'elevenlabs', value: 'sk-secret', consentedAt: 1 });
  getApp().updateSettings({ dwellMs: 900, inputMode: 'head', cameraConsent: true, cameraConsentAt: 3, myWords: ['rafaela'], legacyVoiceWish: 'keep-all', legacyVoiceWishAt: 7 });
}

const open = async (b: Blob) => {
  const r = await openBackup(b);
  if (!r.ok) throw new Error(r.message);
  return r.data;
};
/** Change backup.json (or the whole zip) to imitate damage or tampering. */
async function altered(b: Blob, change: (json: Record<string, unknown>, zip: JSZip) => void): Promise<Blob> {
  const zip = await JSZip.loadAsync(await blobBytes(b));
  const json = JSON.parse(await zip.file('backup.json')!.async('string')) as Record<string, unknown>;
  change(json, zip);
  zip.file('backup.json', JSON.stringify(json));
  return zip.generateAsync({ type: 'blob' });
}
const snapshot = async () => {
  const d = await store.db();
  return JSON.stringify(await Promise.all(STORES.map((s) => d.getAll(s))));
};

beforeEach(usedDevice);

describe('moving to a new device', () => {
  it('brings recordings, voice, consent, boards, settings and wishes, and they work at once', async () => {
    const file = await makeBackup(true);
    await newDevice();
    expect(await restoreBackup(await open(file))).toBe(true);

    const clips = (await store.listClips()).sort((a, b) => a.createdAt - b.createdAt);
    expect(clips.map((c) => [c.text, c.kind, c.source])).toEqual([['Yes', 'say', 'recorded'], ['The lake / "summer"', 'yours', 'imported']]);
    expect(await text(clips[0]!.blob)).toBe('REAL yes');
    expect(clipForMessage('yes')).toBe(clips[0]!.id);
    const yes = getApp().boards['ttg-daily-care']!.buttons.find((b) => b.id === 'yes')!;
    expect(yes.sound_id).toBe(`ttg-clip-${clips[0]!.id}`);

    const [v] = await store.listVoiceFiles();
    expect(await text(v!.blob)).toBe('SAMPLE');
    expect(v!.consent).toEqual({ by: 'helper-with-permission', at: 5 });

    expect(phraseUsage.get('a private message')).toBe(1);
    const s = getApp().settings;
    expect([s.dwellMs, s.legacyVoiceWish, s.legacyVoiceWishAt, s.myWords]).toEqual([900, 'keep-all', 7, ['rafaela']]);
    expect(recordingsSinceBackup(getApp().bankClips, s.lastBackupAt)).toBe(0); // they came from a backup
    // Saved too, not only on screen.
    expect((await store.loadSettings()).dwellMs).toBe(900);
  });

  it('camera permission is asked again, and the way of getting in is not changed under anyone', async () => {
    const file = await makeBackup(false);
    await newDevice();
    getApp().updateSettings({ inputMode: 'switch', switchCount: 2 });
    await restoreBackup(await open(file));
    const s = getApp().settings;
    expect([s.cameraConsent, s.cameraConsentAt, s.inputMode, s.switchCount]).toEqual([false, null, 'switch', 2]);
  });

  it('never deletes: newer recordings and the voice already here stay', async () => {
    const file = await makeBackup(false);
    await newDevice();
    const newer = await keepRecording(audio('NEWER yes'), { text: 'Yes', source: 'recorded' });
    await store.putVoiceFile({ id: 'v2', name: 'Other', blob: audio('OTHER'), createdAt: 1 });
    await restoreBackup(await open(file));
    expect(await store.listClips()).toHaveLength(3);
    expect((await store.listVoiceFiles()).map((v) => v.id)).toEqual(['v2']);
    expect(getApp().boards['ttg-daily-care']!.buttons.find((b) => b.id === 'yes')!.sound_id).toBe(`ttg-clip-${newer.id}`);
  });

  it('restoring twice adds nothing twice', async () => {
    const data = await open(await makeBackup(true));
    await restoreBackup(data);
    await restoreBackup(data);
    expect(await store.listClips()).toHaveLength(2);
    expect(await store.listUsage()).toEqual([expect.objectContaining({ text: 'a private message', count: 1 })]);
  });
});

describe('what is in the file', () => {
  it('leaves out what the person has said unless they choose to include it', async () => {
    const all = async (b: Blob) => {
      const zip = await JSZip.loadAsync(await blobBytes(b));
      return (await Promise.all(Object.values(zip.files).map((f) => f.async('string')))).join('\n');
    };
    const without = await all(await makeBackup(false));
    expect(without).not.toMatch(/private message|rafaela/);
    const withSaid = await all(await makeBackup(true));
    expect(withSaid).toMatch(/private message/);
    for (const t of [without, withSaid]) expect(t).not.toMatch(/sk-secret|cameraConsent/);
  });

  it('is an ordinary zip a family can open: named recordings and a note', async () => {
    const names = Object.keys((await JSZip.loadAsync(await blobBytes(await makeBackup(false)))).files);
    expect(names).toEqual(expect.arrayContaining(['READ ME.txt', 'My wishes for my voice.txt', 'recordings/0001 Yes.wav', 'recordings/0002 The lake summer.wav', 'voice/My voice sample.wav']));
  });
});

describe('a bad file changes nothing', () => {
  const refused = async (b: Blob, message: RegExp) => {
    const before = await snapshot();
    const r = await openBackup(b);
    expect(r).toEqual({ ok: false, message: expect.stringMatching(message) as string });
    expect(await snapshot()).toBe(before);
  };

  it('not a backup, cut short, newer version, missing audio, broken board', async () => {
    const good = await makeBackup(true);
    await refused(new Blob(['holiday photos']), /not a Touch to Gaze backup/);
    const bytes = await blobBytes(good);
    await refused(new Blob([bytes.slice(0, bytes.length / 2)]), /backup/);
    await refused(await altered(good, (j) => (j.version = BACKUP_VERSION + 1)), /newer version/);
    await refused(await altered(good, (_j, z) => z.remove('recordings/0001 Yes.wav')), /damaged or incomplete/);
    await refused(await altered(good, (j) => ((j.boards as Record<string, unknown>[])[0]!.grid = null)), /damaged or incomplete/);
  });

  it('a single changed byte in a recording is noticed', async () => {
    const bytes = await blobBytes(await makeBackup(false));
    const at = new TextDecoder('latin1').decode(bytes).indexOf('REAL yes');
    bytes[at]! ^= 1;
    await refused(new Blob([bytes]), /damaged or incomplete/);
  });

  it('settings that could lock someone out are ignored', () => {
    expect(checkedSettings({ dwellMs: 0, zoneCount: 99, volume: 'loud', rate: 1.5, cameraConsent: true, inputMode: 'head', evil: 1 })).toEqual({ rate: 1.5 });
    expect(mergeSettings(DEFAULT_SETTINGS, {})).toEqual(DEFAULT_SETTINGS);
  });

  it('storage full half-way through: nothing was changed, on disk or on screen', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const data = await open(await makeBackup(true));
    await newDevice();
    const [before, settings] = [await snapshot(), getApp().settings];
    const real = IDBObjectStore.prototype.put;
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, v: unknown, k?: IDBValidKey) {
      if (this.name === 'voices') throw new DOMException('full', 'QuotaExceededError'); // boards and clips already written
      return k === undefined ? real.call(this, v) : real.call(this, v, k);
    });
    expect(await restoreBackup(data)).toBe(false);
    put.mockRestore();
    expect(await snapshot()).toBe(before);
    expect(getApp().settings).toBe(settings);
    expect(getApp().bankClips).toEqual([]);
  });
});

describe('small helpers', () => {
  it('counts recordings not yet backed up', () => {
    const clips = [{ createdAt: 1 }, { createdAt: 5 }];
    expect(recordingsSinceBackup(clips, null)).toBe(2);
    expect(recordingsSinceBackup(clips, 3)).toBe(1);
  });

  it('sorts out damaged saved boards instead of stopping', () => {
    const bad = { ...structuredClone(STARTER_BOARDS[0]!), grid: null };
    const r = checkBoards([bad, STARTER_BOARDS[1], null]);
    expect(r.good.map((b) => b.id)).toEqual([STARTER_BOARDS[1]!.id]);
    expect(r.damaged).toEqual([STARTER_BOARDS[0]!.id, 'unknown']);
  });

  it('audio in a backup is only ever treated as audio', async () => {
    const f = await altered(await makeBackup(false), (j) => ((j.clips as Record<string, unknown>[])[0]!.mimeType = 'text/html'));
    expect((await readBackup(f)).clips[0]!.blob.type).toBe('audio/wav');
  });
});
