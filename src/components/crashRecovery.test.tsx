import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { input } from '../input/InputManager';
import { openSettings, snooze } from '../state/actions';
import { getApp } from '../state/store';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { DEFAULT_SETTINGS } from '../types/settings';
import { voice } from '../voice/VoiceManager';
import { render } from '../test/render';

const broken = vi.hoisted(() => ({ grid: false, timing: false, snooze: false, safe: false }));
const boom = (on: boolean) => {
  if (on) throw new Error('test failure');
};
vi.mock('./PhraseGrid', async (orig) => {
  const m = await orig<typeof import('./PhraseGrid')>();
  return { ...m, PhraseGrid: () => (boom(broken.grid), (<m.PhraseGrid />)) };
});
vi.mock('./settings/controls', async (orig) => {
  const m = await orig<typeof import('./settings/controls')>();
  return { ...m, Stepper: (p: Parameters<typeof m.Stepper>[0]) => (boom(broken.timing), (<m.Stepper {...p} />)) };
});
vi.mock('./SnoozeOverlay', async () => {
  const { useApp } = await import('../state/store');
  return { SnoozeOverlay: () => (boom(useApp((s) => s.snoozed) && broken.snooze), null) };
});
vi.mock('./SafeBoard', async (orig) => {
  const m = await orig<typeof import('./SafeBoard')>();
  return { SafeBoard: (p: { onRetry: () => void }) => (boom(broken.safe), (<m.SafeBoard {...p} />)) };
});

let r: ReturnType<typeof render>;

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  Object.assign(broken, { grid: false, timing: false, snooze: false, safe: false });
  getApp().set({ boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])), boardStack: [STARTER_BOARDS[0]!.id], settings: DEFAULT_SETTINGS, settingsLoaded: true, utterance: 'my message', notice: null });
});
afterEach(() => {
  r.unmount();
  vi.restoreAllMocks();
});

describe('a display error never takes speech away', () => {
  it('main screen fails: safe board speaks, keeps the message, and Try again brings the main screen back', () => {
    const say = vi.spyOn(voice, 'say').mockResolvedValue();
    broken.grid = true;
    r = render(<App />);
    expect(r.el.textContent).toContain('my message');
    // Selected the way a switch or gaze selection arrives, not by a DOM click.
    act(() => input.activate('safe-suction', 'switch'));
    expect(say).toHaveBeenLastCalledWith('I need suction, please.');
    act(() => input.activate('safe-speak', 'dwell'));
    expect(say).toHaveBeenLastCalledWith('my message');
    broken.grid = false;
    act(() => input.activate('safe-retry', 'switch'));
    expect(r.el.querySelector('[data-target-id="safe-retry"]')).toBeNull();
    expect(input.registry.isLive('side-settings')).toBe(true);
    expect(getApp().utterance).toBe('my message');
  });

  it('settings fails: it closes, the main screen is selectable again, and settings can be reopened', async () => {
    r = render(<App />);
    broken.timing = true;
    act(() => openSettings('timing'));
    expect(getApp().settingsOpen).toBe(false);
    expect(input.registry.activeScope()).toBe('main');
    expect(input.registry.isLive('side-settings')).toBe(true);
    broken.timing = false;
    await new Promise((ok) => setTimeout(ok, 250));
    act(() => openSettings('timing'));
    expect(input.registry.isLive('dwell-inc') || input.registry.isLive('set-close')).toBe(true);
    act(() => input.activate('set-close', 'switch'));
  });

  it('the pause screen fails: the person is not left paused with no way to wake', () => {
    r = render(<App />);
    broken.snooze = true;
    act(() => snooze());
    expect(getApp().snoozed).toBe(false);
    expect(input.registry.activeScope()).toBe('main');
  });

  it('even the safe board fails: plain buttons still talk to the device voice', () => {
    const speak = vi.fn();
    vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn(), getVoices: () => [] });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    broken.grid = broken.safe = true;
    r = render(<App />);
    const help = [...r.el.querySelectorAll('button')].find((b) => b.textContent?.includes('help'))!;
    act(() => help.click());
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'I need help right now, please.' }));
    vi.unstubAllGlobals();
  });
});
