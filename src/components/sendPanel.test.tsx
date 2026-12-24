import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { input } from '../input/InputManager';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { wipePersonalData } from '../state/privacyActions';
import { goSend, SEND_START, type SendView } from '../state/send';
import { getApp } from '../state/store';
import * as store from '../storage/db';
import { expectNoTraps, reachableBySwitch } from '../test/noTraps';
import { render } from '../test/render';
import { DEFAULT_SETTINGS } from '../types/settings';
import { INPUT_MODES } from '../types/input';
import { farPlace } from './TileMenu';
import { Workspace } from './Workspace';

const LINK = `https://script.google.com/macros/s/${'AKfycb'.repeat(8)}/exec`;
const people = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, name: `Person ${i}` }));
const ok = (x: object = {}) => new Response(JSON.stringify({ app: 'touch-to-gaze', ok: true, ...x }));
const web = vi.fn(async (_url: string, init: RequestInit) => ok(String(init.body).includes('"people"') ? { people } : {}));
const asked = () => web.mock.calls.map((c) => JSON.parse(String(c[1].body)));

let r: ReturnType<typeof render>;
const pick = async (...ids: string[]) => {
  for (const id of ids) {
    expect(input.registry.isLive(id), `${id} should be selectable`).toBe(true);
    await act(async () => {
      input.activate(id, 'dwell');
      await new Promise((done) => setTimeout(done, 5));
    });
  }
};
const until = (view: SendView) => act(async () => void (await vi.waitFor(() => expect(getApp().send.view).toBe(view), { timeout: 3000 })));
const ready = async () => {
  await store.putSecret('gmail-script', LINK);
  act(() => getApp().updateSettings({ sendConsent: true, sendPeople: people }));
};

beforeEach(async () => {
  web.mockClear();
  vi.stubGlobal('fetch', web);
  await (await store.db()).clear('secrets');
  getApp().set({ boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])), boardStack: ['ttg-daily-care'], settings: DEFAULT_SETTINGS, utterance: 'see you soon', utteranceSpoken: false, send: SEND_START, notice: null });
  r = render(<Workspace />);
});
afterEach(() => {
  r.unmount();
  vi.unstubAllGlobals();
});

describe('Send', () => {
  it('a helper sets it up once; nothing goes out before a yes', async () => {
    const readText = vi.fn(async () => 'something else');
    vi.stubGlobal('navigator', { clipboard: { readText }, onLine: true, language: 'en-US', languages: ['en-US'] });
    await pick('side-send', 'se-start');
    expect(r.el.textContent).toMatch(/Google sees them/);
    await pick('se-allow');
    await until('setup');
    await pick('se-paste');
    expect(getApp().notice).toMatch(/not the link/);
    expect(web).not.toHaveBeenCalled();
    readText.mockResolvedValue(LINK);
    await pick('se-paste');
    await until('people');
    expect(asked()).toEqual([{ do: 'people' }]);
    expect(await store.getSecret('gmail-script')).toBe(LINK);
    expect(JSON.stringify(getApp().settings)).not.toContain(LINK); // settings go into backups
  });

  it('sends only after choosing a person and confirming, elsewhere on the screen', async () => {
    await ready();
    await pick('side-send');
    const tiles = () => [...r.el.querySelectorAll<HTMLElement>('[aria-label="Send this to Person 1?"] > *')];
    await pick('se-to-p1');
    expect(tiles().map((x) => x.dataset.targetId)).toEqual([undefined, 'se-not-yet', undefined, undefined, undefined, undefined, 'se-yes', undefined]);
    expect(r.el.querySelector('section[aria-label="Send"]')!.textContent).toContain('see you soon');
    expect(web).not.toHaveBeenCalled();
    await pick('se-not-yet', 'se-to-p1', 'se-yes');
    await until('sent');
    expect(asked()).toEqual([{ do: 'send', to: 'p1', text: 'see you soon', id: expect.any(String) }]);
    expect(getApp().utteranceSpoken).toBe(true); // the next letter starts a new message
    await pick('se-close');
    expect(input.registry.isLive('key-a')).toBe(true);
  });

  it('keeps the words when it fails, and trying again uses the same id', async () => {
    await ready();
    web.mockRejectedValueOnce(new TypeError('x'));
    await pick('side-send', 'se-to-p0', 'se-yes');
    await until('failed');
    expect(getApp()).toMatchObject({ utterance: 'see you soon', utteranceSpoken: false });
    await pick('se-again');
    await until('sent');
    const [first, second] = asked();
    expect(second).toEqual(first);
  });

  it('the person can write on while it is being sent, and still hears that it went out', async () => {
    await ready();
    let answer = (_: Response) => {};
    web.mockImplementationOnce(() => new Promise((done) => (answer = done)));
    await pick('side-send', 'se-to-p0', 'se-yes', 'side-send', 'key-a');
    await act(async () => void (await vi.waitFor(() => expect(web).toHaveBeenCalled())));
    answer(ok());
    await until('sent');
    expect(getApp()).toMatchObject({ utterance: 'see you soona', utteranceSpoken: false, notice: '✓ Sent to Person 0' });
  });

  it('needs a message first', async () => {
    await ready();
    act(() => getApp().set({ utterance: ' ' }));
    await pick('side-send');
    expect(input.registry.isLive('se-to-p0')).toBe(false);
    expect(r.el.textContent).toMatch(/Write a message first/);
  });

  it('turning it off stops sending; turning it on again needs no new set-up', async () => {
    await ready();
    await pick('side-send', 'se-more', 'se-manage', 'se-off');
    expect(getApp().settings.sendConsent).toBe(false);
    await pick('se-start', 'se-allow');
    await until('people');
  });

  it('“Delete all personal data” forgets the link and the names', async () => {
    await ready();
    await act(async () => void (await wipePersonalData()));
    expect(await store.getSecret('gmail-script')).toBeUndefined();
    expect(getApp().settings).toMatchObject({ sendConsent: false, sendPeople: [] });
  });

  it('shares the keyboard’s place with Listen, one at a time', async () => {
    await pick('side-send', 'side-listen');
    expect([getApp().send.open, getApp().listen.open]).toEqual([false, true]);
    await pick('side-send');
    expect([getApp().send.open, getApp().listen.open]).toEqual([true, false]);
  });

  it('the confirm is never beside or below the finger or gaze that chose the name', () => {
    for (const size of [4, 8]) for (let i = 0; i < size; i++) {
      const far = farPlace(i, size);
      expect(far % 2).not.toBe(i % 2);
      expect(Math.abs(Math.floor(far / 2) - Math.floor(i / 2))).toBeGreaterThanOrEqual(size / 4);
    }
  });

  const views: SendView[] = ['off', 'consent', 'setup', 'checking', 'people', 'manage', 'confirm', 'sending', 'sent', 'failed'];
  for (const inputMode of INPUT_MODES) {
    it(`no touch-only traps in ${inputMode} mode`, async () => {
      await ready();
      act(() => getApp().updateSettings({ inputMode }));
      await pick('side-send');
      act(() => getApp().set({ send: { ...getApp().send, to: people[0]!, message: { to: people[0]!, text: 'x', id: '1' }, problem: 'no-answer' } }));
      for (const v of views) {
        act(() => goSend(v));
        expectNoTraps(r.el);
        expect(reachableBySwitch().has('side-snooze')).toBe(true);
        if (inputMode === 'webcam-gaze') expect(r.el.querySelectorAll('[data-target-id^="se-"]').length).toBeLessThanOrEqual(4);
      }
    });
  }
});
