import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkedLink, gmail } from './gmail';
import script from './gmailScript.gs?raw';

/** Just enough of Google's Apps Script to run the real script here. */
function google(rows: string[][], quota = 100) {
  const mails: { to: string; subject: string; body: string }[] = [];
  const cache = new Map<string, string>();
  const g: Record<string, unknown> = {
    console: { error: () => {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s: string) => ({ s, setMimeType: () => ({ s }) }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheets: () => [{ getDataRange: () => ({ getDisplayValues: () => rows }) }] }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, computeDigest: (_: number, s: string) => createHash('sha256').update(s).digest(), base64EncodeWebSafe: (b: Buffer) => b.toString('base64url') },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v) }) },
    MailApp: { getRemainingDailyQuota: () => quota - mails.length, sendEmail: (m: (typeof mails)[number]) => mails.push(m) },
  };
  runInNewContext(script, g);
  const post = (contents: string) => (g.doPost as (e: unknown) => { s: string })({ postData: { contents } }).s;
  return { mails, post };
}

const LINK = `https://script.google.com/macros/s/${'AKfycb'.repeat(8)}/exec`;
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
    const people = await gmail.people(LINK);
    expect(people.map((p) => p.name)).toEqual(['Anna', 'ben']);
    expect(JSON.stringify(people)).not.toContain('@');
  });

  it('sends the words as they are, with the first of them as the subject', async () => {
    const [anna] = await gmail.people(LINK);
    const text = 'Dear Anna,\nthank you for the lovely afternoon yesterday, it was so good to see you and the children.';
    await gmail.send(LINK, { to: anna!, text, id: '1' });
    expect(g.mails).toEqual([{ to: 'anna@example.com', subject: 'Dear Anna, thank you for the lovely afternoon yesterday, it…', body: text }]);
  });

  it('trying again never sends twice', async () => {
    const [anna] = await gmail.people(LINK);
    for (let i = 0; i < 3; i++) await gmail.send(LINK, { to: anna!, text: 'Hello', id: 'same' });
    await gmail.send(LINK, { to: anna!, text: 'Hello', id: 'other' });
    expect(g.mails).toHaveLength(2);
  });

  it('still reaches the right person after the Sheet was sorted, and nobody who is not in it', async () => {
    const [anna, ben] = await gmail.people(LINK);
    SHEET.reverse();
    await gmail.send(LINK, { to: ben!, text: 'Hi', id: '1' });
    SHEET.reverse();
    expect(g.mails[0]!.to).toBe('ben@example.com');
    g = google([['Ben', 'ben@example.com']]);
    await expect(gmail.send(LINK, { to: anna!, text: 'Hi', id: '2' })).rejects.toMatchObject({ problem: 'person' });
    await expect(gmail.send(LINK, { to: { id: 'stranger@example.com', name: 'x' }, text: 'Hi', id: '3' })).rejects.toMatchObject({ problem: 'person' });
    expect(g.mails).toHaveLength(0);
  });

  it('says why when it cannot send', async () => {
    const [anna] = await gmail.people(LINK);
    const hi = { to: anna!, text: 'Hi', id: '1' };
    g = google(SHEET, 0);
    await expect(gmail.send(LINK, hi)).rejects.toMatchObject({ problem: 'limit' });
    expect(JSON.parse(g.post('nonsense'))).toMatchObject({ ok: false, error: 'failed' });
    web.mockResolvedValueOnce(new Response('<html>Sign in</html>'));
    await expect(gmail.send(LINK, hi)).rejects.toMatchObject({ problem: 'no-answer' });
    web.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(gmail.send(LINK, hi)).rejects.toMatchObject({ problem: 'no-answer' });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    web.mockClear();
    await expect(gmail.send(LINK, hi)).rejects.toMatchObject({ problem: 'offline' });
    expect(web).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('asks in a way Google’s scripts can answer: plain text, no cookies', async () => {
    await gmail.people(LINK);
    expect(web.mock.calls[0]![1]).toMatchObject({ method: 'POST', credentials: 'omit', headers: { 'Content-Type': expect.stringMatching(/^text\/plain/) } });
  });
});

describe('the pasted link', () => {
  it('accepts the web app link, also with things around it', () => {
    expect(checkedLink(`  ${LINK}?x=1\n`)).toBe(LINK);
    expect(checkedLink(LINK.replace('/macros/s', '/a/macros/example.org/s'))).toBe(LINK);
  });
  it('refuses anything else', () => {
    for (const x of ['', 'hello', LINK.replace('/exec', '/dev'), LINK.replace('script.google.com', 'script.google.com.evil.example'), LINK.replace('https', 'http'), 'https://docs.google.com/spreadsheets/d/abc/edit']) expect(checkedLink(x)).toBeNull();
  });
});
