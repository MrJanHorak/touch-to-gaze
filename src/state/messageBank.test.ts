import { beforeEach, describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { getApp } from './store';
import { afterRecordingsWiped, clipForMessage, deleteRecording, exportRecordings, keepRecording, laterPrompt, loadMessageBank, skipPrompt } from './messageBank';
import { db, deleteAllVoiceClipsAndKeys, getBoard, listClips } from '../storage/db';
import { DAILY_CARE_BOARD, FAMILY_BOARD } from '../obf/starterBoards';
import { PROMPTS } from '../messageBank/library';
import { dayKey } from '../messageBank/planner';
import { encodeWav } from '../messageBank/audio';
import { MY_VOICE_ID, PER_PAGE, pageId } from '../messageBank/myVoiceBoard';
import { toggleMyVoice } from './actions';
// Node's Blob survives fake-indexeddb's structured clone (jsdom's does not); real browsers store Blobs natively.
import { Blob as NodeBlob } from 'node:buffer';

const wav = () => new NodeBlob([encodeWav(new Float32Array(1600).fill(0.2), 16000)], { type: 'audio/wav' }) as unknown as Blob;
const prompt = (text: string) => PROMPTS.find((p) => p.text === text)!;

describe('message bank', () => {
  beforeEach(async () => {
    const d = await db();
    await Promise.all([d.clear('clips'), d.clear('bank'), d.clear('boards')]);
    getApp().set({ boards: { [DAILY_CARE_BOARD.id]: DAILY_CARE_BOARD, [FAMILY_BOARD.id]: FAMILY_BOARD } });
    await loadMessageBank();
  });

  it('keeps a recording, counts it for today, and puts it on matching buttons', async () => {
    const p = prompt('I love you');
    const r = await keepRecording(wav(), { text: p.text, promptId: p.id, category: p.category, source: 'recorded' });
    expect(r.linkedButtons).toBe(2); // Daily care and Family both have "I love you"
    expect(getApp().bankProgress.days[dayKey()]).toBe(1);
    expect(getApp().bankClips.map((c) => c.promptId)).toEqual([p.id]);
    const saved = await getBoard(FAMILY_BOARD.id);
    expect(saved!.buttons.find((b) => b.id === 'f-love')!.sound_id).toBeTruthy();
    expect(getApp().boards[FAMILY_BOARD.id]!.buttons.find((b) => b.id === 'f-love')!.sound_id).toBeTruthy();
  });

  it('a typed message that is a banked phrase plays the recording', async () => {
    const p = prompt('I’d like some water');
    const { id } = await keepRecording(wav(), { text: p.text, match: p.match, source: 'recorded' });
    expect(clipForMessage('I would like some water')).toBe(id); // contraction-insensitive
    expect(clipForMessage('Water')).toBe(id); // the button's wording
    expect(clipForMessage('I would like some tea')).toBeUndefined();
  });

  it('survives a reload', async () => {
    await keepRecording(wav(), { text: 'Hello', source: 'imported' });
    await skipPrompt('essentials.yes');
    getApp().set({ bankClips: [], bankProgress: { skipped: [], later: [], days: {} } });
    await loadMessageBank();
    expect(getApp().bankClips.map((c) => c.text)).toEqual(['Hello']);
    expect(getApp().bankProgress.skipped).toEqual(['essentials.yes']);
    expect(clipForMessage('hello')).toBeTruthy();
  });

  it('skip and later are remembered', async () => {
    await skipPrompt('essentials.no');
    await laterPrompt('essentials.maybe');
    expect(getApp().bankProgress).toMatchObject({ skipped: ['essentials.no'], later: ['essentials.maybe'] });
  });

  it('deleting a recording takes it off the buttons', async () => {
    const { id } = await keepRecording(wav(), { text: 'Yes', source: 'recorded' });
    expect(getApp().boards[DAILY_CARE_BOARD.id]!.buttons.find((b) => b.id === 'yes')!.sound_id).toBeTruthy();
    await deleteRecording(id);
    expect(getApp().boards[DAILY_CARE_BOARD.id]!.buttons.find((b) => b.id === 'yes')!.sound_id).toBeUndefined();
    expect(await listClips()).toEqual([]);
    expect(clipForMessage('yes')).toBeUndefined();
  });

  it('exports every recording as WAV plus a list', async () => {
    await keepRecording(wav(), { text: 'I love you', category: 'love', source: 'recorded' });
    await keepRecording(wav(), { text: 'Can I have some water, please?', category: 'needs', source: 'imported' });
    const zip = await JSZip.loadAsync(await (await exportRecordings()).arrayBuffer());
    const names = Object.keys(zip.files).sort();
    expect(names).toEqual(['0001 I love you.wav', '0002 Can I have some water please .wav'.replace('please .wav', 'please.wav'), 'messages.csv'].sort());
    const csv = await zip.file('messages.csv')!.async('string');
    expect(csv).toContain('I love you,Love and family');
    expect(csv).toContain('"Can I have some water, please?",Care and comfort');
    const head = new Uint8Array(await zip.file('0001 I love you.wav')!.async('uint8array')).slice(0, 4);
    expect(String.fromCharCode(...head)).toBe('RIFF');
  });

  it('the privacy wipe removes recordings everywhere', async () => {
    await keepRecording(wav(), { text: 'Yes', source: 'recorded' });
    await deleteAllVoiceClipsAndKeys();
    await afterRecordingsWiped();
    expect(getApp().bankClips).toEqual([]);
    expect(getApp().boards[DAILY_CARE_BOARD.id]!.buttons.find((b) => b.id === 'yes')!.sound_id).toBeUndefined();
    expect(clipForMessage('yes')).toBeUndefined();
  });

  it('own-words recordings are kept but not matched to typing or buttons', async () => {
    const r = await keepRecording(wav(), { text: 'Your favourite saying or catchphrase', kind: 'yours', source: 'recorded' });
    expect(r.linkedButtons).toBe(0);
    expect(clipForMessage('Your favourite saying or catchphrase')).toBeUndefined();
    expect(getApp().bankClips).toHaveLength(1);
  });

  it('keeps the My voice board in step with the recordings', async () => {
    expect(getApp().boards[MY_VOICE_ID]!.buttons.some((b) => b.id === 'mv-record')).toBe(true); // empty state
    const { id } = await keepRecording(wav(), { text: 'Your favourite saying or catchphrase', kind: 'yours', source: 'recorded' });
    const board = getApp().boards[MY_VOICE_ID]!;
    const btn = board.buttons.find((b) => b.id === `mv-${id}`)!;
    expect(board.sounds.find((x) => x.id === btn.sound_id)?.ext_ttg_clip_id).toBe(id);
    expect(board.buttons.some((b) => b.id === 'mv-record')).toBe(false);
    // Generated, so never written to storage.
    expect(await getBoard(MY_VOICE_ID)).toBeUndefined();
    await deleteRecording(id);
    expect(getApp().boards[MY_VOICE_ID]!.buttons.some((b) => b.id === `mv-${id}`)).toBe(false);
  });

  it('the side tile opens My voice and takes you back again', async () => {
    getApp().set({ boardStack: [DAILY_CARE_BOARD.id] });
    toggleMyVoice();
    expect(getApp().boardStack).toEqual([DAILY_CARE_BOARD.id, MY_VOICE_ID]);
    toggleMyVoice();
    expect(getApp().boardStack).toEqual([DAILY_CARE_BOARD.id]);
  });

  it('if the page you are on disappears, you are stepped back safely', async () => {
    const ids: string[] = [];
    for (let i = 0; i <= PER_PAGE; i++) ids.push((await keepRecording(wav(), { text: `Phrase ${i}`, source: 'recorded' })).id);
    expect(getApp().boards[pageId(1)]).toBeDefined();
    getApp().set({ boardStack: [DAILY_CARE_BOARD.id, MY_VOICE_ID, pageId(1)] });
    await deleteRecording(ids.at(-1)!);
    expect(getApp().boards[pageId(1)]).toBeUndefined();
    expect(getApp().boardStack).toEqual([DAILY_CARE_BOARD.id, MY_VOICE_ID]);
  });
});
