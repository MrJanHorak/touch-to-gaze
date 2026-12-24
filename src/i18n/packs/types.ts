import type { Messages } from '..';

/**
 * A language pack (D-030): everything that makes the app speak one language, as data.
 * docs/LANGUAGES.md explains how to write and review one.
 *
 * In phrases, two choices can be marked:
 *   {Kannst du|Können Sie}  how the person addresses others: familiar | polite. Familiar is always
 *                           used; the polite one is offered beside it (D-031). Never on boards.
 *   [fatigué|fatiguée]      how the person speaks of themselves: masculine | feminine
 */
export interface LanguagePack {
  code: Language;
  /** App text: English → this language. The app speaks to the person politely. */
  messages: Messages;
  /** The words for familiar and polite address, shown on the tile that swaps them; absent = no difference. */
  address?: { familiar: string; polite: string };
  /** Whether the speaker's gender changes the words. */
  gendered: boolean;
  regions: Record<string, Region>;
  /** The daily-care board, cell by cell: [short label, what it says]. Same cells as English. */
  care: Record<CareCell, Phrase>;
  /** The family board. Always familiar: it is for loved ones. */
  family: Record<FamilyCell, Phrase>;
  /** Phrases for suggestions and abbreviations. */
  phrases: string[];
  /** Common words, most useful first. */
  words: string[];
  /** Message bank by topic: exact phrases to record, and prompts for the person's own words. */
  say: Record<string, BankRow[]>;
  yours: Record<string, BankRow[]>;
  /** Letters for the two-step keyboards; `zones` most frequent first. */
  quadrants: [string, string, string, string];
  zones: string;
}

export type Language = 'en' | 'de' | 'fr';
export type Phrase = string | [label: string, says: string];
export type BankRow = [text: string, hint?: string, match?: string[]];
export type CareCell = 'yes' | 'no' | 'help' | 'suction' | 'pain' | 'reposition' | 'water' | 'breathe' | 'hot-cold' | 'toilet' | 'wait' | 'family' | 'thanks' | 'love' | 'snooze' | 'speak';
export type FamilyCell = 'f-yes' | 'f-no' | 'f-love' | 'f-proud' | 'f-day' | 'f-tired' | 'f-laugh' | 'f-sit' | 'f-funny' | 'f-miss' | 'f-tv' | 'f-back' | 'f-goodnight' | 'f-wait' | 'f-snooze' | 'f-speak';

export interface Region {
  /** Its name in its own language, for the chooser. */
  name: string;
  /** Letter keys, three rows. */
  keys: [string, string, string];
  /** Extra keys beside the space bar. */
  extra: string;
  /** Words that differ here, applied to phrases and app text: [usual word, word used here]. */
  swaps?: [from: string, to: string][];
}
