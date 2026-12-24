import script from './gmailScript.gs?raw';
import { checkedMedia } from './media';
import { readableText } from './mailText';
import { SendError, type Connection, type Mail, type Person, type Reader, type Sender, type SendProblem } from './types';

/*
 * Email from the person's own Gmail, through a small script in their own Google account
 * (gmailScript.gs). No sign-in that runs out, no company in between besides Google.
 */

/** The script, and where Google sends the browser on to for its answer. */
export const GMAIL_HOSTS = ['https://script.google.com', 'https://script.googleusercontent.com'];

/** Google can take several seconds to wake a script up. */
export const TIMEOUT_MS = 40_000;
const PIECE_TIMEOUT_MS = 90_000;
export const MAX_PEOPLE = 60;

/** The one script to paste at Google, with the key filled in. */
export const scriptFor = (key: string): string => script.replace("var KEY = '';", `var KEY = '${key}';`);
/** An earlier one still works, but can do less: 1 sends and reads, 2 also has photos. */
export const SCRIPT_VERSION = Number(/^var VERSION = (\d+);/m.exec(script)?.[1]);

export const newKey = (): string => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** The web app link from "Deploy", cleaned up; null if it is something else. */
export function checkedLink(raw: string): string | null {
  const m = /https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros(?:\/u\/\d+)?)\/s\/([\w-]{20,200})\/exec\b/.exec(raw);
  return m ? `https://script.google.com/macros/s/${m[1]}/exec` : null;
}

/** The key of a script, when the link comes from "Use on another device too". */
export const keyInLink = (raw: string): string | null => /\/exec#([0-9a-f]{48})\b/.exec(raw)?.[1] ?? null;
export const linkForOtherDevice = ({ link, key }: Connection): string => (key ? `${link}#${key}` : link);

const PROBLEMS: readonly SendProblem[] = ['limit', 'person', 'old', 'failed'];

async function ask({ link, key }: Connection, body: object, timeout = TIMEOUT_MS): Promise<Record<string, unknown>> {
  if (navigator.onLine === false) throw new SendError('offline');
  let answer: unknown;
  try {
    // Plain text, because Google's scripts can't answer the browser's question that comes before JSON.
    const r = await fetch(link, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...body, key }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout),
    });
    answer = await r.json();
  } catch {
    throw new SendError('no-answer');
  }
  const a = (typeof answer === 'object' && answer !== null ? answer : {}) as Record<string, unknown>;
  if (a.app !== 'touch-to-gaze') throw new SendError('no-answer');
  if (a.error === 'key') throw new SendError('old');
  if (a.ok !== true) throw new SendError(PROBLEMS.find((p) => p === a.error) ?? 'failed');
  return a;
}

export const gmail: Sender & Reader = {
  async people(c) {
    const { people } = await ask(c, { do: 'people' });
    if (!Array.isArray(people)) throw new SendError('no-answer');
    return people
      .filter((p): p is Person => typeof p?.id === 'string' && typeof p?.name === 'string' && !!p.id && !!p.name)
      .slice(0, MAX_PEOPLE)
      .map(({ id, name }) => ({ id, name: name.slice(0, 40) }));
  },
  async send(c, { to, text, id, re }) {
    await ask(c, { do: 'send', to: to.id, text, id, ...(re ? { re } : {}) });
  },
  async mail(c, have) {
    const { mails, version } = await ask(c, { do: 'mail', have: have.map((m) => m.id) });
    if (!Array.isArray(mails)) throw new SendError('no-answer');
    return { mails: mails.map((m) => checkedMail(m, have)).filter((m) => m !== null), version: typeof version === 'number' ? version : 1 };
  },
  async media(c, mailId, { i, type }, progress) {
    const pieces: Uint8Array<ArrayBuffer>[] = [];
    for (let at = 0, size = 1; at < size; ) {
      const a = await ask(c, { do: 'piece', id: mailId, i, at }, PIECE_TIMEOUT_MS).catch((err: unknown) => {
        // The script from before videos hands over photos in one go.
        if (at === 0 && err instanceof SendError && err.problem === 'old') return ask(c, { do: 'photo', id: mailId, i }, PIECE_TIMEOUT_MS);
        throw err;
      });
      if (typeof a.data !== 'string') throw new SendError('failed');
      const piece = Uint8Array.from(atob(a.data), (ch) => ch.charCodeAt(0));
      if (!piece.length) throw new SendError('failed');
      pieces.push(piece);
      at += piece.length;
      size = typeof a.size === 'number' ? a.size : at;
      progress(Math.min(1, at / size));
    }
    return new Blob(pieces, { type });
  },
};

function checkedMail(raw: unknown, have: readonly Mail[]): Mail | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const m = raw as Record<string, unknown>;
  const unread = m.unread === true;
  const known = have.find((x) => x.id === m.id);
  if (known && m.from === undefined) return { ...known, unread };
  if (typeof m.id !== 'string' || typeof m.from !== 'string' || typeof m.name !== 'string' || typeof m.at !== 'number') return null;
  return {
    id: m.id,
    from: { id: m.from, name: m.name.slice(0, 40) },
    at: m.at,
    subject: typeof m.subject === 'string' ? m.subject.trim() : '',
    text: readableText(typeof m.text === 'string' ? m.text : ''),
    ...checkedMedia(m),
    unread,
  };
}
