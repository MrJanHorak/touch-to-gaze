/*
 * Sending messages (R-28, D-036). A way to deliver is a `Sender`, so another service can be
 * added beside email without changing the screens. Each needs its own consent screen, its
 * host in the CSP and a rule in docs/PRIVACY.md (R-30).
 */

/** Someone the person can write to. The address itself stays with the service. */
export interface Person {
  id: string;
  name: string;
}

export interface OutgoingMessage {
  to: Person;
  text: string;
  /** The same on every try, so the service can leave out repeats. */
  id: string;
  /** The email it answers, if any. */
  re?: string;
}

/** A photo or video in an email, not loaded yet. `i`: its place among the attachments. */
export interface MediaRef {
  i: number;
  kind: 'photo' | 'video';
  type: string;
  size: number;
}

/** An email from someone on the list. */
export interface Mail {
  id: string;
  from: Person;
  at: number;
  subject: string;
  text: string;
  media: MediaRef[];
  /** Attachments that can't be shown here. */
  files: number;
  /** Not read yet in the mailbox (the person or a helper may have read it on a phone). */
  unread: boolean;
}

export type SendProblem =
  /** This device has no internet: nothing was sent. */
  | 'offline'
  /** No usable answer: it may or may not have been sent. */
  | 'no-answer'
  /** The service's limit for today is reached. */
  | 'limit'
  /** This person is no longer on the list. */
  | 'person'
  /** What is set up at the service is from an earlier set-up, or can't do this yet. */
  | 'old'
  /** The service answered that it could not send. */
  | 'failed';

export class SendError extends Error {
  constructor(readonly problem: SendProblem) {
    super(problem);
  }
}

/** What the family set up. Both parts are secret. */
export interface Connection {
  link: string;
  key: string;
}

export interface Sender {
  people(c: Connection): Promise<Person[]>;
  send(c: Connection, message: OutgoingMessage): Promise<void>;
}
export interface Reader {
  /** The newest emails from people on the list. `have`: those already here are not fetched again. */
  mail(c: Connection, have: readonly Mail[]): Promise<{ mails: Mail[]; version: number }>;
  /** `progress`: from 0 to 1. */
  media(c: Connection, mailId: string, m: MediaRef, progress: (done: number) => void): Promise<Blob>;
}
