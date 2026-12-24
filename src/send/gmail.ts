import { SendError, type Person, type Sender, type SendProblem } from './types';

/*
 * Email from the person's own Gmail, through a small script in their own Google account
 * (gmailScript.gs). No sign-in that runs out, no company in between besides Google.
 */

/** The script, and where Google sends the browser on to for its answer. */
export const GMAIL_HOSTS = ['https://script.google.com', 'https://script.googleusercontent.com'];

/** Google can take several seconds to wake a script up. */
export const TIMEOUT_MS = 40_000;
export const MAX_PEOPLE = 60;

/** The web app link from "Deploy", cleaned up; null if it is something else. */
export function checkedLink(raw: string): string | null {
  const m = /https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros(?:\/u\/\d+)?)\/s\/([\w-]{20,200})\/exec\b/.exec(raw);
  return m ? `https://script.google.com/macros/s/${m[1]}/exec` : null;
}

const PROBLEMS: readonly SendProblem[] = ['limit', 'person', 'failed'];

async function ask(link: string, body: object): Promise<Record<string, unknown>> {
  if (navigator.onLine === false) throw new SendError('offline');
  let answer: unknown;
  try {
    // Plain text, because Google's scripts can't answer the browser's question that comes before JSON.
    const r = await fetch(link, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    answer = await r.json();
  } catch {
    throw new SendError('no-answer');
  }
  const a = (typeof answer === 'object' && answer !== null ? answer : {}) as Record<string, unknown>;
  if (a.app !== 'touch-to-gaze') throw new SendError('no-answer');
  if (a.ok !== true) throw new SendError(PROBLEMS.find((p) => p === a.error) ?? 'failed');
  return a;
}

export const gmail: Sender = {
  async people(link) {
    const { people } = await ask(link, { do: 'people' });
    if (!Array.isArray(people)) throw new SendError('no-answer');
    return people
      .filter((p): p is Person => typeof p?.id === 'string' && typeof p?.name === 'string' && !!p.id && !!p.name)
      .slice(0, MAX_PEOPLE)
      .map(({ id, name }) => ({ id, name: name.slice(0, 40) }));
  },
  async send(link, { to, text, id }) {
    await ask(link, { do: 'send', to: to.id, text, id });
  },
};
