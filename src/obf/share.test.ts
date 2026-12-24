import JSZip from 'jszip';
import { describe, expect, it, vi } from 'vitest';
import type { MessageClip } from '../types/voice';
import { blobBytes } from '../util/blobBytes';
import { buttonAt, createBoard, setLink, setRecording, setSay } from './edit';
import { readShared, withLinkedBoards, writeObz } from './share';

await vi.hoisted(async () => {
  globalThis.Blob = (await import('node:buffer')).Blob as unknown as typeof Blob;
});

const none = { ids: new Set<string>(), names: new Set<string>() };
const clip: MessageClip = { id: 'c1', label: 'Hi there', text: 'Hi there', blob: new Blob(['MY VOICE'], { type: 'audio/wav' }), mimeType: 'audio/wav', createdAt: 1, kind: 'say' };
const radio = setLink(createBoard('b2', 'Radio', []), [1, 0], { id: 'b1', name: 'Music' }); // a circle: b1 → b2 → b1
const music = setLink(setRecording(setSay(createBoard('b1', 'Music', []), [1, 0], 'Hi there', []), [1, 0], { id: 'c1', text: 'Hi there', createdAt: 1 }), [1, 1], { id: 'b2', name: 'Radio' });
const all = { b1: music, b2: radio, other: createBoard('other', 'Private', []) };
const text = async (b: Blob) => new TextDecoder().decode(await blobBytes(b));

describe('.obz round trip (R-24)', () => {
  it('shares the board and the ones it opens, not the others', () => {
    expect(withLinkedBoards(all, 'b1').map((b) => b.id)).toEqual(['b1', 'b2']);
  });

  it('with recordings: words, places, colours, links and sound come back', async () => {
    const got = await readShared(await writeObz([music, radio], new Map([['c1', clip]])), none);
    expect(got.boards.map((b) => [b.id, b.name])).toEqual([['b1', 'Music'], ['b2', 'Radio']]);
    expect(got.boards[0]!.grid.order).toEqual(music.grid.order);
    const b = buttonAt(got.boards[0]!, [1, 0])!;
    expect(b).toMatchObject({ label: 'Hi there', background_color: 'rgb(47, 61, 47)' });
    expect(buttonAt(got.boards[0]!, [1, 1])!.load_board!.id).toBe('b2');
    expect(got.clips).toHaveLength(1);
    expect(await text(got.clips[0]!.blob)).toBe('MY VOICE');
    expect(got.boards[0]!.sounds.find((s) => s.id === b.sound_id)!.ext_ttg_clip_id).toBe(got.clips[0]!.id);
    expect(got.clips[0]).toMatchObject({ kind: 'yours', source: 'shared' }); // never answers for typed words
  });

  it('without recordings: no audio and no trace of it', async () => {
    const zip = await JSZip.loadAsync(await blobBytes(await writeObz([music], null)));
    expect(Object.keys(zip.files).filter((f) => /sounds|wav/.test(f))).toEqual([]);
    expect(await zip.file('boards/1.obf')!.async('string')).not.toMatch(/clip|sound_id/);
  });

  it('never replaces a board here: taken ids and names get new ones, and links follow', async () => {
    const got = await readShared(await writeObz([music, radio], null), { ids: new Set(['b1', 'b2']), names: new Set(['Music']) });
    expect(got.boards.map((b) => b.name)).toEqual(['Music (2)', 'Radio']);
    const [m, r] = got.boards;
    expect(['b1', 'b2']).not.toContain(m!.id);
    expect(m!.id).not.toBe(r!.id);
    expect(buttonAt(m!, [1, 1])!.load_board!.id).toBe(r!.id);
    expect(buttonAt(r!, [1, 0])!.load_board!.id).toBe(m!.id);
  });
});

describe('boards from other apps', () => {
  const obf = (extra: object) =>
    new Blob([JSON.stringify({ format: 'open-board-0.1', id: 7, name: 'From SLP', buttons: [{ id: 1, label: 'juice', background_color: 'rgb(255,255,0)', image_id: 'i1', sound_id: 's1' }, { id: 2, label: 'web', load_board: { url: 'https://example.com/board' } }], grid: { rows: 1, columns: 2, order: [[1, 2]] }, ...extra })]);

  it('reads a single .obf with number ids, built-in sound and picture', async () => {
    const got = await readShared(obf({ images: [{ id: 'i1', url: 'https://example.com/juice.png', ext_other: 1 }], sounds: [{ id: 's1', data: `data:audio/mpeg;base64,${btoa('SOUND')}` }] }), none);
    const [b] = got.boards;
    expect(buttonAt(b!, [0, 0])).toMatchObject({ label: 'juice', sound_id: 's1', image_id: 'i1' });
    expect(got.clips[0]).toMatchObject({ text: 'juice', mimeType: 'audio/mpeg' });
    expect(b!.images[0]).toMatchObject({ url: 'https://example.com/juice.png', ext_other: 1 }); // kept for sharing on
    // A link to a website can't open here; the button says its word instead.
    expect(buttonAt(b!, [0, 1])!.load_board).toBeUndefined();
  });

  it('refuses something else in plain words, and only accepts sound as sound', async () => {
    await expect(readShared(new Blob(['hello']), none)).rejects.toThrow(/not a board/);
    await expect(readShared(new Blob(['PK\u0003\u0004 broken']), none)).rejects.toThrow(/not a board/);
    const got = await readShared(obf({ sounds: [{ id: 's1', data: `data:text/html;base64,${btoa('<script>')}` }] }), none);
    expect(got.clips).toEqual([]);
  });
});
