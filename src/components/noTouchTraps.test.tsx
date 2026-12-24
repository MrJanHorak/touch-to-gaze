import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { input } from '../input/InputManager';
import { closeSettings, openSettings } from '../state/actions';
import { getApp, type SettingsSection } from '../state/store';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { DEFAULT_SETTINGS } from '../types/settings';
import { INPUT_MODES } from '../types/input';
import { expectNoTraps, reachableBySwitch } from '../test/noTraps';
import { render } from '../test/render';
import { SettingsDrawer } from './settings/SettingsDrawer';
import { MessageBankScreen } from './MessageBankScreen';
import { VoiceStudio } from './VoiceStudio';

let unmount: () => void = () => {};

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  getApp().set({ boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])), boardStack: [STARTER_BOARDS[0]!.id] });
});

afterEach(() => {
  unmount();
  unmount = () => {};
  for (const s of ['settings', 'bank', 'voice'] as const) input.registry.popScope(s);
  getApp().set({ settings: DEFAULT_SETTINGS, settingsOpen: false, bankOpen: false, voiceStudio: null, gazeProfiles: [], gazeProfileId: null });
});

const SECTIONS: SettingsSection[] = ['input', 'positions', 'timing', 'voice', 'boards', 'language', 'developer', 'privacy'];

describe('no touch-only traps', () => {
  for (const inputMode of INPUT_MODES) {
    for (const section of SECTIONS) {
      if (section === 'positions' && inputMode !== 'webcam-gaze') continue; // only offered for gaze
      it(`settings › ${section} in ${inputMode} mode`, () => {
        getApp().updateSettings({ inputMode, cameraConsent: true });
        getApp().set({ gazeProfiles: [{ id: 'p1', name: 'In bed', createdAt: 1, lastUsedAt: 1, errorPx: 50 } as never], gazeProfileId: 'p1' });
        openSettings(section);
        const r = render(<SettingsDrawer />);
        unmount = r.unmount;
        expect(r.el.querySelector(`[data-target-id="set-nav-${section}"]`)?.getAttribute('aria-pressed')).toBe('true');
        expectNoTraps(r.el);
        expect(reachableBySwitch().has('set-close')).toBe(true);
      });
    }
  }

  it('settings › voice with the offline voice and the person’s own voice', () => {
    getApp().updateSettings({ voiceEngine: 'local-wasm' });
    getApp().set({ offlineVoice: { ...getApp().offlineVoice, status: 'ready', personalReady: true, voices: [{ id: 'mine', label: 'My voice', personal: true }, { id: 'alba', label: 'Alba', personal: false }] } });
    openSettings('voice');
    const r = render(<SettingsDrawer />);
    unmount = r.unmount;
    expectNoTraps(r.el);
    expect(reachableBySwitch().has('voice-remove')).toBe(true);
  });

  it('both delete confirmations: cancel takes the first tile’s place, confirm sits elsewhere', () => {
    openSettings('privacy');
    const r = render(<SettingsDrawer />);
    unmount = r.unmount;
    for (const id of ['forget', 'wipe']) {
      const row = r.el.querySelector(`[data-target-id="${id}-arm"]`)!.parentElement!;
      act(() => input.activate(`${id}-arm`, 'switch'));
      expectNoTraps(r.el);
      expect((row.children[0] as HTMLElement).dataset.targetId).toBe(`${id}-cancel`);
      expect((row.children[1] as HTMLElement).dataset.targetId).toBe(`${id}-confirm`);
      act(() => input.activate(`${id}-cancel`, 'switch'));
      expect(r.el.querySelector(`[data-target-id="${id}-confirm"]`)).toBeNull();
    }
  });

  it('message bank: every tab', () => {
    input.registry.pushScope('bank');
    getApp().set({ bankOpen: true });
    const r = render(<MessageBankScreen />);
    unmount = r.unmount;
    for (const tab of ['bank-tips', 'bank-topic', 'bank-list']) {
      expectNoTraps(r.el);
      act(() => input.activate(tab, 'switch'));
    }
    expectNoTraps(r.el);
  });

  it('make my voice: consent, source, reading and wishes', () => {
    input.registry.pushScope('voice');
    getApp().set({ voiceStudio: { start: 'consent' } });
    const r = render(<VoiceStudio />);
    unmount = r.unmount;
    expectNoTraps(r.el);
    act(() => input.activate('vs-consent-self', 'switch'));
    expectNoTraps(r.el);
    act(() => input.activate('vs-src-read', 'switch'));
    expect(r.el.querySelector('[data-target-id="vs-read-start"]')).toBeTruthy();
    expectNoTraps(r.el);
    r.unmount();
    getApp().set({ voiceStudio: { start: 'wishes' } });
    const w = render(<VoiceStudio />);
    unmount = w.unmount;
    expectNoTraps(w.el);
  });

  it('the check itself notices a plain button', () => {
    openSettings('timing');
    const r = render(<SettingsDrawer />);
    unmount = r.unmount;
    r.el.append(document.createElement('button'));
    expect(() => expectNoTraps(r.el)).toThrow(/touch-only/);
    closeSettings();
  });
});
