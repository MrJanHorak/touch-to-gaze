import { describe, expect, it } from 'vitest';
import { CATEGORIES, PROMPTS, categoryById, promptById } from './library';
import { dayKey, EMPTY_PROGRESS, overallProgress, queue, sessionState, withLater, withRecording, withSkipped, withUnskipped } from './planner';

describe('phrase library', () => {
  it('is large, with unique ids, and every prompt in a known topic', () => {
    expect(PROMPTS.length).toBeGreaterThanOrEqual(300);
    expect(new Set(PROMPTS.map((p) => p.id)).size).toBe(PROMPTS.length);
    for (const p of PROMPTS) expect(categoryById(p.category)).toBeDefined();
    for (const c of CATEGORIES) expect(PROMPTS.some((p) => p.category === c.id)).toBe(true);
  });

  it('has no duplicate phrases within a topic', () => {
    const keys = PROMPTS.map((p) => `${p.category}|${p.text.toLowerCase()}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('includes the messages families most often wish they had', () => {
    const texts = PROMPTS.map((p) => p.text);
    for (const t of ['I love you', 'I’m proud of you', 'Thank you', '(a laugh)', 'I need help']) expect(texts).toContain(t);
    expect(PROMPTS.some((p) => p.category === 'legacy' && p.kind === 'yours')).toBe(true);
    expect(promptById(PROMPTS[0]!.id)).toBe(PROMPTS[0]);
  });
});

describe('daily plan', () => {
  const none = new Set<string>();

  it('starts with the most useful topics and mixes them', () => {
    const q = queue(PROMPTS, none, EMPTY_PROGRESS);
    const first = q.slice(0, 10).map((p) => p.category);
    const priority1 = new Set(CATEGORIES.filter((c) => c.priority === 1).map((c) => c.id));
    expect(first.every((c) => priority1.has(c))).toBe(true);
    expect(new Set(first).size).toBeGreaterThanOrEqual(4); // variety, not 10 of the same topic
    expect(q[0]!.text).toBe('Yes');
  });

  it('moves on to the next topic after each recording', () => {
    const recorded = new Set<string>();
    const seen: string[] = [];
    for (let i = 0; i < 5; i++) {
      const next = queue(PROMPTS, recorded, EMPTY_PROGRESS)[0]!;
      seen.push(next.category);
      recorded.add(next.id);
    }
    expect(new Set(seen).size).toBe(5); // five recordings, five different topics
  });

  it('leaves out recorded and skipped prompts; "later" goes to the end', () => {
    const [a, b, c] = queue(PROMPTS, none, EMPTY_PROGRESS);
    let p = withSkipped(EMPTY_PROGRESS, a!.id);
    p = withLater(p, b!.id);
    const q = queue(PROMPTS, new Set([c!.id]), p);
    expect(q.map((x) => x.id)).not.toContain(a!.id);
    expect(q.map((x) => x.id)).not.toContain(c!.id);
    expect(q.at(-1)!.id).toBe(b!.id);
    expect(q).toHaveLength(PROMPTS.length - 2);
    expect(queue(PROMPTS, none, withUnskipped(p, a!.id)).map((x) => x.id)).toContain(a!.id);
  });

  it('can focus on one topic', () => {
    const q = queue(PROMPTS, none, EMPTY_PROGRESS, 'legacy');
    expect(q.length).toBeGreaterThan(5);
    expect(q.every((p) => p.category === 'legacy')).toBe(true);
  });

  it('suggests resting after the daily goal, and allows a few more', () => {
    expect(sessionState(3, 10, 0, 100)).toMatchObject({ kind: 'recording' });
    expect(sessionState(10, 10, 0, 100)).toMatchObject({ kind: 'rest' });
    expect(sessionState(10, 10, 5, 100)).toMatchObject({ kind: 'recording' });
    expect(sessionState(15, 10, 5, 100)).toMatchObject({ kind: 'rest' });
    expect(sessionState(2, 10, 0, 0)).toMatchObject({ kind: 'all-done' });
  });

  it('counts recordings per day and overall', () => {
    const today = dayKey(new Date(2026, 11, 16, 9));
    expect(today).toBe('2026-12-16');
    let p = withRecording(EMPTY_PROGRESS, today, 'x');
    p = withRecording(p, today);
    p = withRecording(p, '2026-12-15');
    expect(p.days).toEqual({ '2026-12-16': 2, '2026-12-15': 1 });
    const rec = new Set([PROMPTS[0]!.id, PROMPTS[1]!.id]);
    const o = overallProgress(PROMPTS, rec, withSkipped(EMPTY_PROGRESS, PROMPTS[2]!.id));
    expect(o).toEqual({ recorded: 2, total: PROMPTS.length - 1 });
  });
});
