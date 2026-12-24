import { describe, expect, it } from 'vitest';
import { PhrasePreparer, type PreparerProgress } from './PhrasePreparer';
import { preparedKey } from './prepared';

function setup(opts: { texts: string[]; voice?: string; failOn?: string } ) {
  let voice = opts.voice ?? 'm:mine:v1';
  const stored = new Map<string, { voiceKey: string; text: string; wav: Blob }>();
  const made: string[] = [];
  let busy = false;
  let clock = 10_000;
  const progress: PreparerProgress[] = [];
  const p = new PhrasePreparer({
    engine: {
      isAvailable: () => true,
      voiceKey: () => voice,
      synthesize: async (text, signal) => {
        if (text === opts.failOn) throw new Error('boom');
        if (signal?.aborted) return null;
        made.push(text);
        return { pcm: new Float32Array(10), sampleRate: 24000, gain: 1 };
      },
    },
    store: {
      keysFor: async (vk) => [...stored.entries()].filter(([, v]) => v.voiceKey === vk).map(([k]) => k),
      get: async (k) => stored.get(k)?.wav ?? null,
      put: async (k, vk, text, wav) => void stored.set(k, { voiceKey: vk, text, wav }),
      keepOnly: async (vk) => {
        for (const [k, v] of stored) if (v.voiceKey !== vk) stored.delete(k);
      },
    },
    sources: () => ({ boardTexts: opts.texts, learned: new Map(), starter: [], recorded: new Set() }),
    enabled: () => true,
    busy: () => busy,
    encode: () => new Blob(['wav']),
    onProgress: (x) => progress.push(x),
    idleMs: 1000,
    gapMs: 0,
    now: () => clock,
    // Yield to the event loop (like a real timer), advancing a fake clock.
    sleep: () =>
      new Promise((r) => {
        clock += 300;
        setTimeout(r, 0);
      }),
  });
  return { p, stored, made, progress, setBusy: (b: boolean) => (busy = b), setVoice: (v: string) => (voice = v), tick: (ms: number) => (clock += ms) };
}

const flush = () => new Promise((r) => setTimeout(r, 1));

describe('PhrasePreparer', () => {
  it('prepares every phrase once, in order, and reports progress', async () => {
    const t = setup({ texts: ['Yes', 'No', 'I need help'] });
    t.p.kick();
    for (let i = 0; i < 10; i++) await flush();
    expect(t.made).toEqual(['Yes', 'No', 'I need help']);
    expect(t.progress.at(-1)).toEqual({ done: 3, total: 3, active: false });
    expect(await t.p.lookup('  i NEED help ')).not.toBeNull();
    t.p.kick();
    for (let i = 0; i < 5; i++) await flush();
    expect(t.made).toHaveLength(3); // nothing twice
  });

  it('waits while the person is speaking', async () => {
    const t = setup({ texts: ['Yes'] });
    t.setBusy(true);
    t.p.kick();
    for (let i = 0; i < 10; i++) await flush();
    expect(t.made).toEqual([]);
    t.setBusy(false);
    for (let i = 0; i < 10; i++) await flush();
    expect(t.made).toEqual(['Yes']);
  });

  it('keeps only the current voice, and starts again for a new voice', async () => {
    const t = setup({ texts: ['Yes'] });
    t.p.kick();
    for (let i = 0; i < 10; i++) await flush();
    t.setVoice('m:alba');
    expect(await t.p.lookup('Yes')).toBeNull(); // never plays another voice's audio
    t.p.kick();
    for (let i = 0; i < 10; i++) await flush();
    expect([...t.stored.keys()]).toEqual([preparedKey('m:alba', 'Yes')]);
  });

  it('stops quietly when generation fails, without spinning', async () => {
    const t = setup({ texts: ['Bad', 'Yes'], failOn: 'Bad' });
    t.p.kick();
    for (let i = 0; i < 10; i++) await flush();
    expect(t.made).toEqual([]);
  });
});
