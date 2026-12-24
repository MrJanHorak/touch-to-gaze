import { PROMPTS, buildPrompts, type Prompt } from '../messageBank/library';
import { DAILY_CARE_BOARD, FAMILY_BOARD, STARTER_BOARDS } from '../obf/starterBoards';
import { STARTER_PHRASES, STARTER_WORDS } from '../prediction/phrases';
import type { ObfBoard } from '../types/obf';
import { setMessages, type Messages } from '.';
import { loadPack } from './packs';
import type { Language, LanguagePack, Phrase, Region } from './packs/types';

/**
 * What the app offers in the chosen language, region and gender (D-030):
 * boards, phrases, words, message-bank prompts and keyboard.
 */

export type Gender = 'm' | 'f';
export interface Choice {
  locale: string;
  gender: Gender;
}

export interface Keyboard {
  rows: string[];
  extra: string;
  quadrants: string[];
  zones: string;
}

export interface OtherAddress {
  text: string;
  /** "Sie", "du": what the other wording is. */
  name: string;
  polite: boolean;
}

export interface Content {
  language: Language;
  boards: ObfBoard[];
  phrases: string[];
  words: string[];
  prompts: Prompt[];
  keyboard: Keyboard;
  /** Sentences that differ between du and Sie, tu and vous: each leads to the other. */
  otherAddress: Map<string, OtherAddress>;
  gendered: boolean;
}

export const ENGLISH: Content = {
  language: 'en',
  boards: STARTER_BOARDS,
  phrases: STARTER_PHRASES,
  words: STARTER_WORDS,
  prompts: PROMPTS,
  keyboard: { rows: ['qwertyuiop', "asdfghjkl'", 'zxcvbnm,.?'], extra: '', quadrants: ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyz.?'], zones: "etaoinsrhldcumfpgwybvkxjqz.?'" },
  otherAddress: new Map(),
  gendered: false,
};

let content: Content = ENGLISH;
let pack: LanguagePack | null = null;
/** The language content in use right now. */
export const getContent = (): Content => content;

/** `{familiar|polite}` and `[masculine|feminine]`, then the region's own words. */
export function phrase(text: string, gender: Gender, swaps: Region['swaps'] = [], polite = false): string {
  const chosen = text.replace(/\{([^|{}]*)\|([^|{}]*)\}/g, polite ? '$2' : '$1').replace(/\[([^|[\]]*)\|([^|[\]]*)\]/g, gender === 'f' ? '$2' : '$1');
  return swapWords(chosen, swaps);
}

const cache = new Map<string, RegExp>();
function swapWords(text: string, swaps: Region['swaps'] = []): string {
  let out = text;
  for (const [from, to] of swaps) {
    // Whole words, except single letters such as ß → ss, and marks.
    let re = cache.get(from);
    if (!re) {
      const edge = (ch: string, rule: string) => (from.length > 1 && /\p{L}/u.test(ch) ? rule : '');
      re = new RegExp(edge(from[0]!, '(?<!\\p{L})') + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + edge(from.at(-1)!, '(?!\\p{L})'), 'gu');
      cache.set(from, re);
    }
    out = out.replace(re, to);
  }
  return out;
}

/** The starter boards in a pack's language: the English boards' cells, colours and actions, with this language's words. */
function boardsFrom(p: LanguagePack, c: Choice, region: Region): ObfBoard[] {
  const make = (base: ObfBoard, words: Record<string, Phrase>): ObfBoard => {
    const say = (x: string) => phrase(x, c.gender, region.swaps);
    const family = say(typeof p.care.family === 'string' ? p.care.family : p.care.family[0]);
    return {
      ...base,
      id: `${base.id}-${p.code}`,
      locale: c.locale,
      name: base.id === 'ttg-family' ? family.replace(/…$/, '') : say(p.messages['Daily care'] ?? base.name ?? ''),
      description_html: undefined,
      buttons: base.buttons.map((b) => {
        const w = words[b.id]!;
        const [label, says] = typeof w === 'string' ? [w, null] : w;
        const { vocalization: _english, ...rest } = b;
        return { ...rest, label: say(label), ...(says ? { vocalization: say(says) } : {}), ...(b.load_board ? { load_board: { id: `${b.load_board.id}-${p.code}`, name: family.replace(/…$/, '') } } : {}) };
      }),
    };
  };
  return [make(DAILY_CARE_BOARD, p.care), make(FAMILY_BOARD, p.family)];
}

const plain = (s: string): string => s.toLowerCase().replace(/’/g, "'").replace(/[\s.!?,¿¡]+/g, ' ').trim();

function addressPairs(p: LanguagePack, c: Choice, region: Region): Content['otherAddress'] {
  const pairs: Content['otherAddress'] = new Map();
  if (!p.address) return pairs;
  for (const x of [...p.phrases, ...Object.values(p.say).flatMap((rows) => rows.map((r) => r[0]))]) {
    const [familiar, polite] = [phrase(x, c.gender, region.swaps), phrase(x, c.gender, region.swaps, true)];
    if (familiar === polite || pairs.has(plain(familiar))) continue;
    pairs.set(plain(familiar), { text: polite, name: p.address.polite, polite: true });
    pairs.set(plain(polite), { text: familiar, name: p.address.familiar, polite: false });
  }
  return pairs;
}

/** The same sentence with Sie instead of du (or back), if this is one the app knows both ways. */
export const otherAddress = (text: string): OtherAddress | null => content.otherAddress.get(plain(text)) ?? null;

export function buildContent(p: LanguagePack, c: Choice): { content: Content; messages: Messages } {
  const region = p.regions[c.locale] ?? Object.values(p.regions)[0]!;
  const say = (x: string) => phrase(x, c.gender, region.swaps);
  return {
    // Texts still empty in an unfinished pack show in English.
    messages: Object.fromEntries(Object.entries(p.messages).filter(([, x]) => x).map(([en, x]) => [en, swapWords(x, region.swaps)])),
    content: {
      language: p.code,
      boards: boardsFrom(p, c, region),
      phrases: [...new Set(p.phrases.map(say))],
      words: p.words.map((w) => swapWords(w, region.swaps)),
      prompts: buildPrompts(p.say, p.yours, `${p.code}:`, say),
      keyboard: { rows: region.keys, extra: region.extra, quadrants: p.quadrants, zones: [...p.zones].filter((ch) => (region.keys.join('') + region.extra).includes(ch)).join('') },
      otherAddress: addressPairs(p, c, region),
      gendered: p.gendered,
    },
  };
}

/** Load a language and use it from now on. Throws if its files can't be loaded (nothing changes then). */
export async function applyLanguage(c: Choice): Promise<Content> {
  const next = await loadPack(c.locale.slice(0, 2) as Language);
  pack = next;
  if (!next) {
    setMessages({}, c.locale);
    return (content = ENGLISH);
  }
  const built = buildContent(next, c);
  setMessages(built.messages, c.locale);
  return (content = built.content);
}

/** Every wording the app itself could have given a starter board, to tell whether a person has changed it. */
export function starterVariants(boardId: string): ObfBoard[] {
  const p = pack;
  if (!p) return STARTER_BOARDS.filter((b) => b.id === boardId);
  const out: ObfBoard[] = [];
  for (const locale of Object.keys(p.regions)) for (const gender of ['m', 'f'] as const) out.push(...buildContent(p, { locale, gender }).content.boards.filter((b) => b.id === boardId));
  return out;
}
