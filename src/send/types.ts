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
  /** The service answered that it could not send. */
  | 'failed';

export class SendError extends Error {
  constructor(readonly problem: SendProblem) {
    super(problem);
  }
}

export interface Sender {
  /** `link`: what the family set up; a secret. */
  people(link: string): Promise<Person[]>;
  send(link: string, message: OutgoingMessage): Promise<void>;
}
