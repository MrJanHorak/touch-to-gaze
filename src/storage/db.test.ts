import { describe, expect, it } from 'vitest';
import { deleteAllVoiceClipsAndKeys, db, listBoards, listClips, listGazeCalibrations, putBoard, putClip, putVoiceFile, listVoiceFiles, putPrepared, preparedKeysFor, saveGazeCalibration } from './db';
import { DAILY_CARE_BOARD } from '../obf/starterBoards';

describe('privacy wipe', () => {
  it('deletes all clips, personal voice files, keys and the gaze calibration but keeps boards', async () => {
    await putBoard(DAILY_CARE_BOARD);
    await putClip({ id: 'c1', label: 'laugh', blob: new Blob(['x']), mimeType: 'audio/webm', createdAt: 1 });
    await (await db()).put('secrets', { id: 'elevenlabs', value: 'sk-test', consentedAt: 1 });
    await saveGazeCalibration('bed', { version: 1, createdAt: 1, updatedAt: 1, screen: { w: 100, h: 100 }, errorPx: 10, bias: { x: 0, y: 0 }, points: 9, model: { models: {} } });
    await putVoiceFile({ id: 'v1', name: 'My voice', blob: new Blob(['x']), createdAt: 1 });
    await putPrepared({ key: 'k1', voiceKey: 'm:mine:v1', text: 'Yes', blob: new Blob(['x']), createdAt: 1 });
    const r = await deleteAllVoiceClipsAndKeys();
    expect(r).toEqual({ clips: 1, voices: 1, messages: 0, keys: 1, calibration: true });
    expect(await listVoiceFiles()).toEqual([]);
    expect(await preparedKeysFor('m:mine:v1')).toEqual([]);
    expect(await listGazeCalibrations()).toEqual([]);
    expect(await listClips()).toEqual([]);
    expect(await (await db()).count('secrets')).toBe(0);
    expect((await listBoards()).map((b) => b.id)).toContain(DAILY_CARE_BOARD.id);
  });
});
