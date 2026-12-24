import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Scanner } from '../input/scanner';
import { input } from '../input/InputManager';
import { closeSettings, openSettings } from '../state/actions';
import { getApp, type SettingsSection } from '../state/store';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { DEFAULT_SETTINGS } from '../types/settings';
import { INPUT_MODES } from '../types/input';
import { render } from '../test/render';
import { SettingsDrawer } from './settings/SettingsDrawer';
import { MessageBankScreen } from './MessageBankScreen';
import { VoiceStudio } from './VoiceStudio';

/*
 * R-12: nothing may be reachable only by touch or mouse. Every enabled control must be a
 * registered target (so dwell can select it) and must be reachable with one switch.
 */

const INTERACTIVE = 'button, a[href], select, textarea, input, summary, [contenteditable], [role="button"], [role="slider"], [tabindex]';

/** Everything a single switch can reach: walk the real scanner through every group and item. */
function reachableBySwitch(): Set<string> {
  const groups = input.registry.scanGroups();
  const found = new Set<string>();
  groups.forEach((g, gi) =>
    g.forEach((_, ii) => {
      const s = new Scanner(2);
      s.setGroups(groups);
      for (let i = 0; i <= gi; i++) s.step();
      let id = s.select(); // enters the group, or picks its only item
      if (id === null) {
        for (let i = 0; i < ii; i++) s.step();
        id = s.select();
      }
      if (id) found.add(id);
    }),
  );
  return found;
}

function expectNoTraps(el: HTMLElement): void {
  const reachable = reachableBySwitch();
  const controls = [...el.querySelectorAll<HTMLElement>(INTERACTIVE)].filter(
    // A hidden file picker is opened by its own Tile.
    (c) => !c.matches('input[type="file"].hidden') && !c.matches(':disabled'),
  );
  expect(controls.length).toBeGreaterThan(0);
  for (const c of controls) {
    const id = c.dataset.targetId;
    expect(id, `not a Tile, so touch-only: ${c.outerHTML.slice(0, 120)}`).toBeTruthy();
    expect(input.registry.isLive(id!), `${id} cannot be selected by dwell`).toBe(true);
    expect(reachable.has(id!), `${id} cannot be reached by switch`).toBe(true);
    expect(c.getAttribute('aria-label'), `${id} has no name`).toBeTruthy();
  }
}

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

const SECTIONS: SettingsSection[] = ['input', 'positions', 'timing', 'voice', 'boards', 'developer', 'privacy'];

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
