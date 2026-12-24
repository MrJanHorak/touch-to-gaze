import { msg } from '../i18n';
import { CATEGORIES, type Prompt } from './library';

/**
 * Daily message-banking plan (D-015). Pure and unit-tested.
 *
 * Recording is tiring, and tiredness shows in the voice, so the app offers a
 * small set each day and suggests stopping when it is done. People can always
 * do a few more; the goal is guidance, not a rule.
 */

export const DAILY_GOAL_CHOICES = [5, 10, 15, 20, 30] as const;
export type DailyGoal = (typeof DAILY_GOAL_CHOICES)[number];
export const DEFAULT_DAILY_GOAL: DailyGoal = 10;
/** "A few more" after the daily goal. */
export const EXTRA_STEP = 5;

export interface BankProgress {
  /** Prompts the person chose not to record ("not for me"). */
  skipped: string[];
  /** Prompts put off for now: offered again after everything else. */
  later: string[];
  /** Recordings kept per local day, "YYYY-MM-DD" → count. */
  days: Record<string, number>;
}

export const EMPTY_PROGRESS: BankProgress = { skipped: [], later: [], days: {} };

/** Local calendar day, so "today" matches the person's own clock. */
export function dayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function recordedOn(p: BankProgress, day: string): number {
  return p.days[day] ?? 0;
}

export function withRecording(p: BankProgress, day: string, promptId?: string): BankProgress {
  return {
    ...p,
    later: promptId ? p.later.filter((id) => id !== promptId) : p.later,
    days: { ...p.days, [day]: recordedOn(p, day) + 1 },
  };
}

export function withSkipped(p: BankProgress, promptId: string): BankProgress {
  return { ...p, skipped: [...new Set([...p.skipped, promptId])], later: p.later.filter((id) => id !== promptId) };
}

export function withLater(p: BankProgress, promptId: string): BankProgress {
  return { ...p, later: [...p.later.filter((id) => id !== promptId), promptId] };
}

export function withUnskipped(p: BankProgress, promptId: string): BankProgress {
  return { ...p, skipped: p.skipped.filter((id) => id !== promptId) };
}

/**
 * Prompts still to record, in the order to offer them.
 * - With a topic chosen: that topic, in library order.
 * - Otherwise: the most useful topics first (priority 1), and within each
 *   priority one prompt from each topic in turn, so a session has variety.
 * Recorded and skipped prompts are left out; "later" ones go to the end.
 */
export function queue(prompts: Prompt[], recorded: ReadonlySet<string>, progress: BankProgress, focus: string | null = null): Prompt[] {
  const skipped = new Set(progress.skipped);
  const isOpen = (p: Prompt) => !recorded.has(p.id) && !skipped.has(p.id);
  let ordered: Prompt[];
  if (focus) {
    ordered = prompts.filter((p) => p.category === focus && isOpen(p));
  } else {
    // Interleave the *whole* library, then drop what's done, so the mix keeps
    // moving on to the next topic instead of restarting at the first one.
    ordered = [];
    for (const priority of [1, 2, 3] as const) {
      const lists = CATEGORIES.filter((c) => c.priority === priority).map((c) => prompts.filter((p) => p.category === c.id));
      for (let i = 0; lists.some((l) => i < l.length); i++) {
        for (const l of lists) if (l[i]) ordered.push(l[i]!);
      }
    }
    ordered = ordered.filter(isOpen);
  }
  const laterRank = new Map(progress.later.map((id, i) => [id, i]));
  const now = ordered.filter((p) => !laterRank.has(p.id));
  const after = ordered.filter((p) => laterRank.has(p.id)).sort((a, b) => laterRank.get(a.id)! - laterRank.get(b.id)!);
  return [...now, ...after];
}

export type SessionState =
  /** Keep going: show the next prompt. */
  | { kind: 'recording'; today: number; goal: number }
  /** Daily goal met: suggest resting, offer a few more. */
  | { kind: 'rest'; today: number; goal: number }
  /** Nothing left to record (everything done or skipped). */
  | { kind: 'all-done'; today: number };

export function sessionState(today: number, goal: number, extraAllowed: number, remaining: number): SessionState {
  if (remaining === 0) return { kind: 'all-done', today };
  if (today >= goal + extraAllowed) return { kind: 'rest', today, goal };
  return { kind: 'recording', today, goal };
}

/** Plain-language progress for the whole library. */
export function overallProgress(prompts: Prompt[], recorded: ReadonlySet<string>, progress: BankProgress): { recorded: number; total: number } {
  const skipped = new Set(progress.skipped);
  const relevant = prompts.filter((p) => !skipped.has(p.id));
  return { recorded: relevant.filter((p) => recorded.has(p.id)).length, total: relevant.length };
}

/** Guidance shown before recording. Own wording, from SLP advice on message banking. */
export const RECORDING_TIPS: string[] = [
  msg('Little and often. About 10 a day is plenty: tiredness shows in your voice.'),
  msg('Record when your voice is at its best. For many people that is earlier in the day, after a rest.'),
  msg('Find a quiet room. Turn off the TV and fans, and keep the microphone close and steady.'),
  msg('Say each one to someone. Picture them, or have them with you. Feeling matters more than perfection.'),
  msg('Sip water and take breaks. You can always do it again; only the take you keep is saved.'),
  msg('Skip anything that isn’t you, and add the things only you say.'),
  msg('A handheld recorder gives the best sound. You can import those recordings here.'),
  msg('Family can help: they can work the screen while you speak.'),
];
