import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkedLink, gmail, keyInLink, linkForOtherDevice, SCRIPT_VERSION, scriptFor } from './gmail';
import { hasSharedLink } from './media';
import { readableText, speakableText } from './mailText';

/** Just enough of Google's Apps Script to run the real script here. */
interface Fake { id: string; from: string; at?: number; text?: string; subject?: string; unread?: boolean; replyTo?: string; files?: { type: string; size: number; name?: string; bytes?: number[] }[] }
function google(rows: string[][], quota = 100, inbox: Fake[] = [], script = scriptFor(KEY)) {
  const replies: string[] = [];
  const message = (m: Fake) => ({ getId: () => m.id, getFrom: () => m.from, getReplyTo: () => m.replyTo ?? '', isDraft: () => false, isInTrash: () => false, isUnread: () => m.unread ?? true, getDate: () => new Date(m.at ?? Date.now()), getSubject: () => m.subject ?? 'Hi', getPlainBody: () => m.text ?? 'Hello', getAttachments: () => (m.files ?? []).map((f) => ({ getContentType: () => f.type, getName: () => f.name ?? '', getSize: () => f.bytes?.length ?? f.size, getBytes: () => f.bytes ?? [1, 2, 250] })), reply: (words: string) => replies.push(`${m.from}: ${words}`) });

  const mails: { to: string; subject: string; body: string }[] = [];
  const cache = new Map<string, string>();
  const g: Record<string, unknown> = {
    console: { error: () => {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s: string) => ({ s, setMimeType: () => ({ s }) }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheets: () => [{ getDataRange: () => ({ getDisplayValues: () => rows }) }] }) },
    Utilities: { base64Encode: (b: number[]) => Buffer.from(b).toString('base64'), DigestAlgorithm: { SHA_256: 1 }, computeDigest: (_: number, s: string) => createHash('sha256').update(s).digest(), base64EncodeWebSafe: (b: Buffer) => b.toString('base64url') },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v) }) },
    GmailApp: {
      // Like Gmail's search, it finds more than asked for: other messages of the same conversation.
      search: () => [{ getMessages: () => inbox.map(message) }],
      getMessageById: (id: string) => message(inbox.find((m) => m.id === id)!),
    },
    MailApp: { getRemainingDailyQuota: () => quota - mails.length, sendEmail: (m: (typeof mails)[number]) => mails.push(m) },
  };
  runInNewContext(script, g);
  const post = (contents: string) => (g.doPost as (e: unknown) => { s: string })({ postData: { contents } }).s;
  return { mails, replies, post };
}

const LINK = `https://script.google.com/macros/s/${'AKfycb'.repeat(8)}/exec`;
const KEY = 'ab'.repeat(24);
const AT = { link: LINK, key: KEY };
const SHEET = [['Name', 'Email'], ['Anna', 'anna@example.com'], ['', ''], ['', 'ben@example.com'], ['Typo', 'typo@'], ['Two', 'a@example.com, b@example.com'], ['Anna again', 'Anna@Example.com']];
let g: ReturnType<typeof google>;
const web = vi.fn(async (_url: string, init: RequestInit) => new Response(g.post(init.body as string)));

beforeEach(() => {
  g = google(SHEET);
  web.mockClear();
  vi.stubGlobal('fetch', web);
});
afterEach(() => vi.unstubAllGlobals());

describe('the script in the family’s Google account, asked by the app', () => {
  it('lists people by name only, and leaves out headings, repeats and broken addresses', async () => {
    const people = await gmail.people(AT);
    expect(people.map((p) => p.name)).toEqual(['Anna', 'ben']);
    expect(JSON.stringify(people)).not.toContain('@');
  });

  it('sends the words as they are, with the first of them as the subject', async () => {
    const [anna] = await gmail.people(AT);
    const text = 'Dear Anna,\nthank you for the lovely afternoon yesterday, it was so good to see you and the children.';
    await gmail.send(AT, { to: anna!, text, id: '1' });
    expect(g.mails).toEqual([{ to: 'anna@example.com', subject: 'Dear Anna, thank you for the lovely afternoon yesterday, it…', body: text }]);
  });

  it('trying again never sends twice', async () => {
    const [anna] = await gmail.people(AT);
    for (let i = 0; i < 3; i++) await gmail.send(AT, { to: anna!, text: 'Hello', id: 'same' });
    await gmail.send(AT, { to: anna!, text: 'Hello', id: 'other' });
    expect(g.mails).toHaveLength(2);
  });

  it('still reaches the right person after the Sheet was sorted, and nobody who is not in it', async () => {
    const [anna, ben] = await gmail.people(AT);
    SHEET.reverse();
    await gmail.send(AT, { to: ben!, text: 'Hi', id: '1' });
    SHEET.reverse();
    expect(g.mails[0]!.to).toBe('ben@example.com');
    g = google([['Ben', 'ben@example.com']]);
    await expect(gmail.send(AT, { to: anna!, text: 'Hi', id: '2' })).rejects.toMatchObject({ problem: 'person' });
    await expect(gmail.send(AT, { to: { id: 'stranger@example.com', name: 'x' }, text: 'Hi', id: '3' })).rejects.toMatchObject({ problem: 'person' });
    expect(g.mails).toHaveLength(0);
  });

  it('says why when it cannot send', async () => {
    const [anna] = await gmail.people(AT);
    const hi = { to: anna!, text: 'Hi', id: '1' };
    g = google(SHEET, 0);
    await expect(gmail.send(AT, hi)).rejects.toMatchObject({ problem: 'limit' });
    expect(JSON.parse(g.post('nonsense'))).toMatchObject({ ok: false, error: 'failed' });
    web.mockResolvedValueOnce(new Response('<html>Sign in</html>'));
    await expect(gmail.send(AT, hi)).rejects.toMatchObject({ problem: 'no-answer' });
    web.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(gmail.send(AT, hi)).rejects.toMatchObject({ problem: 'no-answer' });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    web.mockClear();
    await expect(gmail.send(AT, hi)).rejects.toMatchObject({ problem: 'offline' });
    expect(web).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('asks in a way Google’s scripts can answer: plain text, no cookies', async () => {
    await gmail.people(AT);
    expect(web.mock.calls[0]![1]).toMatchObject({ method: 'POST', credentials: 'omit', headers: { 'Content-Type': expect.stringMatching(/^text\/plain/) } });
  });
});

describe('reading, asked by the app', () => {
  const inbox: Fake[] = [
    { id: 'old', from: 'Anna <anna@example.com>', at: Date.now() - 20 * 86_400_000 },
    { id: 'a', from: 'Anna B. <Anna@example.com>', at: Date.now() - 2000, subject: 'Sunday', text: 'See you at three?\r\n\r\nOn Mon, Dec 21, 2026 at 9:00 AM Jan <jan@example.com>\r\nwrote:\r\n> When?' },
    { id: 'x', from: 'Shop <news@shop.example>' },
    { id: 'spoof', from: '"anna@example.com" <bad@example.org>' },
    { id: 'b', from: 'ben@example.com', at: Date.now() - 1000, unread: false },
  ];
  beforeEach(() => (g = google(SHEET, 100, inbox)));

  it('shows recent emails from people on the list and nobody else, newest first', async () => {
    const { mails, version } = await gmail.mail(AT, []);
    expect(version).toBe(SCRIPT_VERSION);
    expect(mails.map((m) => [m.id, m.from.name, m.unread])).toEqual([['b', 'ben', false], ['a', 'Anna', true]]);
    expect(mails[1]).toMatchObject({ subject: 'Sunday', text: 'See you at three?' });
    // The next time only what is new is fetched, and what was read elsewhere is noticed.
    inbox[1]!.unread = false;
    const { mails: again } = await gmail.mail(AT, mails);
    inbox[1]!.unread = true;
    expect(again[1]).toEqual({ ...mails[1], unread: false });
  });

  it('finds photos and videos, without logos, and hands them over in pieces', async () => {
    const bytes = Array.from({ length: 25 }, (_, i) => i);
    g = google(SHEET, 100, [{ id: 'p', from: 'Anna <anna@example.com>', files: [{ type: 'image/png', size: 900 }, { type: 'image/jpeg', size: 3e6 }, { type: 'application/pdf', size: 9000 }, { type: 'video/quicktime', size: 25, bytes }, { type: 'application/octet-stream', name: 'IMG_2.MOV', size: 9e6 }, { type: 'video/mp4', size: 9e7 }] }, inbox[2]!], scriptFor(KEY).replace(/var PIECE = \d+/, 'var PIECE = 10'));
    const { mails } = await gmail.mail(AT, []);
    const video = { i: 3, kind: 'video', type: 'video/mp4', size: 25 } as const;
    expect(mails[0]).toMatchObject({ files: 2, media: [{ i: 1, kind: 'photo', type: 'image/jpeg', size: 3e6 }, video, { i: 4, kind: 'video', type: 'video/mp4', size: 9e6 }] });
    const progress = vi.fn();
    const blob = await gmail.media(AT, 'p', video, progress);
    expect(blob.type).toBe('video/mp4');
    expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual(bytes);
    expect(progress.mock.calls.flat()).toEqual([0.4, 0.8, 1]);
    await expect(gmail.media(AT, 'x', { ...video, i: 0 }, () => {})).rejects.toMatchObject({ problem: 'person' }); // not from the list
    await expect(gmail.media(AT, 'p', { ...video, i: 99 }, () => {})).rejects.toMatchObject({ problem: 'failed' });
  });

  it('still understands the earlier scripts: photos in one go, or no photos at all', async () => {
    const answer = (x: object) => web.mockResolvedValueOnce(new Response(JSON.stringify({ app: 'touch-to-gaze', ...x })));
    const mail = { id: 'a', from: '1', name: 'Anna', at: 1, text: 'x', unread: true };
    answer({ ok: true, version: 2, mails: [{ ...mail, files: 1, photos: [{ i: 0, type: 'image/jpeg', size: 9000 }] }] });
    const second = await gmail.mail(AT, []);
    expect(second).toMatchObject({ version: 2, mails: [{ files: 1, media: [{ i: 0, kind: 'photo' }] }] });
    answer({ ok: false, error: 'old' });
    answer({ ok: true, type: 'image/jpeg', data: 'AQID' });
    expect((await gmail.media(AT, 'a', second.mails[0]!.media[0]!, () => {})).size).toBe(3);
    answer({ ok: true, mails: [{ ...mail, files: 2 }] });
    expect(await gmail.mail(AT, [])).toMatchObject({ version: 1, mails: [{ files: 2, media: [] }] });
  });

  it('needs the key', async () => {
    await expect(gmail.mail({ link: LINK, key: 'wrong' }, [])).rejects.toMatchObject({ problem: 'old' });
    await expect(gmail.people({ link: LINK, key: '' })).rejects.toMatchObject({ problem: 'old' });
    // Without the key filled in (copied by hand), sending works but nothing can be read.
    g = google(SHEET, 100, inbox, scriptFor(''));
    await expect(gmail.mail(AT, [])).rejects.toMatchObject({ problem: 'old' });
    expect(await gmail.people(AT)).toHaveLength(2);
  });

  it('answers in the same conversation, but never to another address', async () => {
    const [anna] = await gmail.people(AT);
    await gmail.send(AT, { to: anna!, text: 'Yes!', id: '1', re: 'a' });
    expect(g.replies).toEqual(['Anna B. <Anna@example.com>: Yes!']);
    inbox[1]!.replyTo = 'someone@else.example';
    await gmail.send(AT, { to: anna!, text: 'Yes!', id: '2', re: 'a' });
    delete inbox[1]!.replyTo;
    await gmail.send(AT, { to: anna!, text: 'Yes!', id: '3', re: 'b' }); // Ben's email
    await gmail.send(AT, { to: anna!, text: 'Yes!', id: '4', re: 'gone' });
    expect(g.replies).toHaveLength(1);
    expect(g.mails.map((m) => m.to)).toEqual(Array(3).fill('anna@example.com'));
  });
});

describe('making an email pleasant to read', () => {
  it.each([
    ['Ja!\n\nAm Mo., 21. Dez. 2026 um 09:00 Uhr schrieb Jan <\njan@example.com>:\n\n> Kommst du?', 'Ja!'],
    ['Oui\n\nLe lun. 21 déc. 2026 à 09:00, Jan <jan@example.com> a écrit :\n> Tu viens ?', 'Oui'],
    ['Sí\n\nEl lun, 21 dic 2026 a las 9:00, Jan (<jan@example.com>) escribió:\n> ¿Vienes?', 'Sí'],
    ['On my way.\nSee you soon', 'On my way.\nSee you soon'],
    ['Le chat dort.\n\n\n\nBisous', 'Le chat dort.\n\nBisous'],
    ['> all quoted', '> all quoted'],
    ['Look!\n[image: IMG_1.jpg]\nSoon', 'Look!\n\nSoon'],
  ])('%j', (raw, own) => expect(readableText(raw)).toBe(own));
  it('notices a photo or video sent as a link', () => expect(['See https://drive.google.com/file/d/1', 'https://example.com'].map(hasSharedLink)).toEqual([true, false]));
  it('does not spell out web addresses', () => expect(speakableText('Look: https://example.com/a?b=c nice', '(a link)')).toBe('Look: (a link) nice'));
});

describe('the pasted link', () => {
  it('accepts the web app link, also with things around it', () => {
    expect(checkedLink(`  ${LINK}?x=1\n`)).toBe(LINK);
    expect(checkedLink(LINK.replace('/macros/s', '/a/macros/example.org/s'))).toBe(LINK);
  });
  it('carries the key to another device', () => {
    const pasted = linkForOtherDevice(AT);
    expect([checkedLink(pasted), keyInLink(pasted)]).toEqual([LINK, KEY]);
    expect(keyInLink(LINK)).toBeNull();
  });
  it('refuses anything else', () => {
    for (const x of ['', 'hello', LINK.replace('/exec', '/dev'), LINK.replace('script.google.com', 'script.google.com.evil.example'), LINK.replace('https', 'http'), 'https://docs.google.com/spreadsheets/d/abc/edit']) expect(checkedLink(x)).toBeNull();
  });
});
