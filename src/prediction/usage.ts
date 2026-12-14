import { listUsage } from '../storage/db';

/** In-memory mirror of local phrase usage, used to rank and learn predictions. */
export const phraseUsage = new Map<string, number>();
export const learnedPhrases: string[] = [];

export async function loadUsage(): Promise<void> {
  try {
    for (const u of await listUsage()) {
      phraseUsage.set(u.text, u.count);
      if (!learnedPhrases.includes(u.text)) learnedPhrases.push(u.text);
    }
  } catch {
    /* IndexedDB unavailable (private mode): predictions still work from the starter list */
  }
}

export function learnPhrase(text: string): void {
  phraseUsage.set(text, (phraseUsage.get(text) ?? 0) + 1);
  if (!learnedPhrases.includes(text)) learnedPhrases.push(text);
}
