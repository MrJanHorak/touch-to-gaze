import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { input } from '../input/InputManager';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { wipePersonalData } from '../state/privacyActions';
import { checkMail, loadPhotos, MAIL_START } from '../state/mail';
import { goSend, openPhoto, SEND_START, type SendView } from '../state/send';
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
const mails = Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, unread: i < 2, from: `p${i % 2}`, name: `Person ${i % 2}`, at: Date.now() - i * 1000, subject: `Subject ${i}`, text: `Text ${i}. More.`, photos: i === 2 ? [{ i: 0, type: 'image/jpeg', size: 1 }, { i: 3, type: 'image/jpeg', size: 1 }] : [], files: 0 }));
const answerWith = (list: object[]) => web.mockImplementation(async (_url, init) => ok(String(init.body).includes('"photo"') ? { type: 'image/jpeg', data: 'AQID' } : String(init.body).includes('"mail"') ? { mails: list, version: 2 } : String(init.body).includes('"people"') ? { people } : {}));
const readingOn = async () => {
  await ready();
  answerWith(mails);
  await act(async () => {
    getApp().updateSettings({ reading: 'on' });
    getApp().set({ utterance: '' });
    await checkMail();
  });
  web.mockClear();
};
const sideText = () => r.el.querySelector('[data-target-id="side-send"]')!.textContent;
const ready = async () => {
  await store.putSecret('gmail-script', LINK);
  act(() => getApp().updateSettings({ sendConsent: true, sendPeople: people }));
};

beforeEach(async () => {
  web.mockReset();
  web.mockImplementation(async (_url, init) => ok(String(init.body).includes('"people"') ? { people } : {}));
  vi.stubGlobal('fetch', web);
  await (await store.db()).clear('secrets');
  getApp().set({ boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])), boardStack: ['ttg-daily-care'], settings: DEFAULT_SETTINGS, utterance: 'see you soon', utteranceSpoken: false, send: SEND_START, mail: MAIL_START, notice: null });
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
    await until('choose');
    await pick('se-only');
    await until('setup');
    await pick('se-paste');
    expect(getApp().notice).toMatch(/not the link/);
    expect(web).not.toHaveBeenCalled();
    readText.mockResolvedValue(LINK);
    await pick('se-paste');
    await until('people');
    expect(asked()).toEqual([{ do: 'people', key: '' }]);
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
    expect(asked()).toEqual([{ do: 'send', to: 'p1', text: 'see you soon', id: expect.any(String), key: '' }]);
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

  it('reading: a quiet sign, the email in large text, read aloud, and an answer', async () => {
    await readingOn();
    expect(sideText()).toMatch(/Messages.*2 new/);
    expect(getApp().notice).toBeNull(); // nothing is covered
    await pick('side-send', 'se-m-m0');
    expect(r.el.querySelector('section[aria-label="Email from Person 0"]')!.textContent).toContain('Text 0. More.');
    expect(sideText()).toMatch(/Keyboard/);
    await pick('se-answer');
    expect(sideText()).toMatch(/New from Person 1/);
    act(() => getApp().set({ utterance: 'yes please' }));
    await pick('side-send');
    expect(r.el.textContent).toContain('Send this to Person 0?');
    await pick('se-yes');
    await until('sent');
    expect(asked().filter((a) => a.do === 'send')).toEqual([expect.objectContaining({ to: 'p0', text: 'yes please', re: 'm0' })]);
    expect(getApp().send.answering).toBeNull();
  });

  it('choosing “send and read” at the start needs only one script', async () => {
    const written: string[] = [];
    vi.stubGlobal('ClipboardItem', undefined);
    vi.stubGlobal('navigator', { clipboard: { readText: async () => LINK, writeText: async (s: string) => void written.push(s) }, onLine: true, language: 'en-US', languages: ['en-US'] });
    answerWith(mails);
    act(() => getApp().set({ utterance: '' }));
    await pick('side-send', 'se-start', 'se-allow', 'se-both', 'se-copy');
    await act(async () => void (await vi.waitFor(() => expect(written).toHaveLength(1))));
    expect(written[0]).toMatch(/GmailApp/);
    await pick('se-paste');
    await until('people');
    expect(getApp().settings.reading).toBe('on');
    expect(getApp().mail.list).toHaveLength(5);
  });

  it('photos: large, one at a time, with Help, Pause and Speak still there; quiet when offline', async () => {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 100, height: 100, close: () => {} }));
    let n = 0;
    URL.createObjectURL = () => `blob:${n++}`;
    URL.revokeObjectURL = vi.fn();
    await readingOn();
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await pick('side-send', 'se-m-m2', 'se-photos');
    expect(r.el.textContent).toMatch(/comes by itself/);
    expect(web).not.toHaveBeenCalled();
    online.mockRestore();
    await act(async () => void (await loadPhotos()));
    expect(asked().map((a) => [a.do, a.id, a.i])).toEqual([['photo', 'm2', 0], ['photo', 'm2', 3]]);
    const shown = () => r.el.querySelector<HTMLImageElement>('section img')!;
    expect([shown().getAttribute('src'), shown().alt]).toEqual(['blob:0', 'Photo 1 of 2 from Person 0']);
    for (const id of ['ph-back', 'ph-help', 'ph-next', 'side-snooze', 'u-speak']) expect(input.registry.isLive(id)).toBe(true);
    expect(input.registry.isLive('ph-prev')).toBe(false);
    await pick('ph-next');
    expect(shown().getAttribute('src')).toBe('blob:1');
    await pick('ph-back');
    expect(input.registry.isLive('cell-0-2')).toBe(true); // the board is back
    await act(async () => void (await wipePersonalData()));
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it('an earlier script still works, and tells a helper how to get photos', async () => {
    await readingOn();
    web.mockImplementation(async () => ok({ mails: [{ ...mails[0], photos: undefined, files: 1 }] }));
    await act(async () => void (await checkMail()));
    await pick('side-send', 'se-m-m0');
    expect(r.el.textContent).toMatch(/Show photos too/);
    await pick('se-back', 'se-manage', 'se-photos-on', 'se-try');
    await until('readSetup');
    expect(getApp().notice).toMatch(/earlier script/);
    answerWith([{ ...mails[0], photos: [{ i: 0, type: 'image/jpeg', size: 1 }] }]);
    await pick('se-try');
    await until('inbox');
    expect(getApp().mail.list[0]!.photos).toHaveLength(1); // fetched afresh
  });

  it('a new email never moves the list under the person’s eyes', async () => {
    await readingOn();
    await pick('side-send');
    const tiles = () => [...r.el.querySelectorAll<HTMLElement>('[data-target-id^="se-"]')].map((x) => x.dataset.targetId);
    const before = tiles();
    answerWith([{ ...mails[0], id: 'new', unread: true }, ...mails]);
    await act(async () => void (await checkMail()));
    expect(tiles()).toEqual(before);
    expect(r.el.querySelector('[data-target-id="se-check"]')!.textContent).toMatch(/Show 1 new email/);
    await pick('se-check');
    expect(tiles()[1]).toBe('se-m-new');
  });

  it('offline is quiet: no request, no error, and what has arrived can still be read', async () => {
    await readingOn();
    const noise = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await act(async () => expect(await checkMail()).toBe(false));
    expect(web).not.toHaveBeenCalled();
    await pick('side-send');
    expect(r.el.textContent).toMatch(/come by themselves when it is back/);
    await pick('se-check', 'se-m-m0');
    expect(r.el.textContent).toContain('Text 0');
    online.mockRestore();
    // Connected, but nothing answers (a router without internet, or Google is down).
    web.mockRejectedValue(new TypeError('Failed to fetch'));
    await act(async () => expect(await checkMail()).toBe(false));
    expect([getApp().notice, getApp().mail.list.length]).toEqual([null, 5]);
    for (const n of noise) expect(n).not.toHaveBeenCalled();
    answerWith(mails);
    await act(async () => expect(await checkMail()).toBe(true));
    expect(getApp().mail.problem).toBeNull();
  });

  it('reading is asked for separately, and tells the helper when Google has the earlier script', async () => {
    await ready();
    act(() => getApp().set({ utterance: '' }));
    web.mockImplementation(async () => new Response(JSON.stringify({ app: 'touch-to-gaze', ok: false, error: 'failed' })));
    await pick('side-send', 'se-more', 'se-manage', 'se-read-on');
    expect(r.el.textContent).toMatch(/whole mailbox/);
    expect(web).not.toHaveBeenCalled();
    await pick('se-read-allow');
    await until('readSetup');
    await pick('se-try');
    await until('readSetup');
    expect(getApp().notice).toMatch(/earlier script/);
    answerWith(mails);
    await pick('se-try');
    await until('inbox');
    expect(getApp().settings.reading).toBe('on');
    await act(async () => void (await wipePersonalData()));
    expect(getApp().mail).toEqual(MAIL_START);
    expect(getApp().settings).toMatchObject({ reading: 'off', mailSeen: [] });
  });

  const views: SendView[] = ['off', 'consent', 'setup', 'checking', 'people', 'manage', 'confirm', 'sending', 'sent', 'failed', 'inbox', 'mail', 'readConsent', 'readSetup', 'readTry', 'choose'];
  for (const inputMode of INPUT_MODES) {
    it(`no touch-only traps in ${inputMode} mode`, async () => {
      await readingOn();
      act(() => getApp().set({ utterance: 'hi', mail: { ...getApp().mail, shown: getApp().mail.list, openId: 'm0' } }));
      act(() => getApp().updateSettings({ inputMode }));
      await pick('side-send');
      act(() => getApp().set({ send: { ...getApp().send, to: people[0]!, message: { to: people[0]!, text: 'x', id: '1' }, problem: 'no-answer' } }));
      for (const v of views) {
        act(() => goSend(v));
        expectNoTraps(r.el);
        expect(reachableBySwitch().has('side-snooze')).toBe(true);
        if (inputMode === 'webcam-gaze') expect(r.el.querySelectorAll('[data-target-id^="se-"]').length).toBeLessThanOrEqual(4);
      }
      act(() => {
        getApp().set({ mail: { ...getApp().mail, openId: 'm2' } });
        openPhoto(1);
      });
      expectNoTraps(r.el);
      expect(reachableBySwitch().has('ph-help')).toBe(true);
    });
  }
});
