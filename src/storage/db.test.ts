import { describe, expect, it } from 'vitest';
import { deleteAllVoiceClipsAndKeys, db, listBoards, listClips, putBoard, putClip } from './db';
import { DAILY_CARE_BOARD } from '../obf/starterBoards';

describe('privacy wipe', () => {
  it('deletes all clips and keys but keeps boards', async () => {
    await putBoard(DAILY_CARE_BOARD);
    await putClip({ id: 'c1', label: 'laugh', blob: new Blob(['x']), mimeType: 'audio/webm', createdAt: 1 });
    await (await db()).put('secrets', { id: 'elevenlabs', value: 'sk-test', consentedAt: 1 });
    const r = await deleteAllVoiceClipsAndKeys();
    expect(r).toEqual({ clips: 1, keys: 1 });
    expect(await listClips()).toEqual([]);
    expect(await (await db()).count('secrets')).toBe(0);
    expect((await listBoards()).map((b) => b.id)).toContain(DAILY_CARE_BOARD.id);
  });
});
