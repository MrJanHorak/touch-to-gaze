import { describe, expect, it, vi } from 'vitest';
import { VoiceManager } from './VoiceManager';
import { getApp } from '../state/store';
import type { VoiceEngine, VoiceEngineId } from '../types/voice';

function fake(id: VoiceEngineId, opts: { available?: boolean; fails?: boolean; network?: boolean } = {}) {
  const spoken: string[] = [];
  const engine: VoiceEngine = {
    id,
    label: id,
    requiresNetwork: opts.network ?? false,
    isAvailable: () => opts.available ?? true,
    speak: vi.fn(async (t: string) => {
      if (opts.fails) throw new Error('boom');
      spoken.push(t);
    }),
    stop: () => {},
  };
  return { engine, spoken };
}

describe('VoiceManager fallback', () => {
  it('uses the offline voice when chosen and ready', async () => {
    const vm = new VoiceManager();
    const off = fake('local-wasm');
    const dev = fake('webspeech');
    vm.register(off.engine);
    vm.register(dev.engine);
    getApp().updateSettings({ voiceEngine: 'local-wasm' });
    await vm.say('I need water');
    expect(off.spoken).toEqual(['I need water']);
    expect(dev.spoken).toEqual([]);
  });

  it('speaks with the device voice at once while the offline voice is still loading', async () => {
    const vm = new VoiceManager(); // real PocketEngine: not loaded, so not available
    const dev = fake('webspeech');
    vm.register(dev.engine);
    getApp().updateSettings({ voiceEngine: 'local-wasm' });
    await vm.say('Help');
    expect(dev.spoken).toEqual(['Help']);
  });

  it('falls back to the device voice if the offline voice fails mid-request', async () => {
    const vm = new VoiceManager();
    const off = fake('local-wasm', { fails: true });
    const dev = fake('webspeech');
    vm.register(off.engine);
    vm.register(dev.engine);
    getApp().updateSettings({ voiceEngine: 'local-wasm' });
    await vm.say('Pain');
    expect(dev.spoken).toEqual(['Pain']);
    expect(getApp().speaking).toBe(false);
  });

  it('skips network engines when offline', async () => {
    const vm = new VoiceManager();
    vm.register(fake('elevenlabs-byok', { network: true }).engine);
    const chain = await vm.chain('elevenlabs-byok', false);
    expect(chain.map((e) => e.id)).not.toContain('elevenlabs-byok');
  });
});

describe('phrases prepared ahead of time', () => {
  it('plays the prepared audio instantly instead of generating it', async () => {
    const vm = new VoiceManager();
    const off = fake('local-wasm');
    vm.register(off.engine);
    // Pretend the offline engine is loaded.
    (vm.offline as unknown as { isAvailable: () => boolean }).isAvailable = () => true;
    const played: Blob[] = [];
    vm.messageBank.play = async (b) => void played.push(b);
    const calls: string[] = [];
    vm.prepared = {
      lookup: async (t) => (t === 'I need water' ? new Blob(['wav']) : null),
      interrupt: () => void calls.push('interrupt'),
      kick: () => void calls.push('kick'),
    };
    getApp().updateSettings({ voiceEngine: 'local-wasm' });
    await vm.say('I need water');
    expect(played).toHaveLength(1);
    expect(off.spoken).toEqual([]);
    await vm.say('Something new');
    expect(off.spoken).toEqual(['Something new']);
    expect(calls[0]).toBe('interrupt'); // real speech always stops preparation first
    expect(calls).toContain('kick');
  });
});
