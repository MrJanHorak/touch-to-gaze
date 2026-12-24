import { currentLocale, t } from '../i18n';
import { OBF_FORMAT, type ObfBoard, type ObfButton, type ObfSound } from '../types/obf';
import { clipSoundId, normalizePhrase } from './linking';

/**
 * The "My voice" board (R-19, D-016): every banked recording, one look away.
 * Generated from the message bank, never edited by hand, so it is rebuilt
 * whenever recordings change and is not saved with the other boards.
 *
 * Layout rules (R-01, muscle memory):
 * - Yes, No, Snooze and Speak keep the same cells as on the starter boards,
 *   and Back sits where it does on Family.
 * - Recordings fill the free cells oldest first, so a new recording never
 *   moves an existing one. More pages are reached with "More ▸".
 */

export const MY_VOICE_ID = 'ttg-my-voice';
export const isMyVoiceBoard = (id: string): boolean => id === MY_VOICE_ID || id.startsWith(`${MY_VOICE_ID}-`);
export const pageId = (page: number): string => (page === 0 ? MY_VOICE_ID : `${MY_VOICE_ID}-${page + 1}`);

export interface VoiceClip {
  id: string;
  text: string;
  kind?: 'say' | 'yours';
  createdAt: number;
}

const ROWS = 4;
const COLS = 4;
/** Fixed cells, matching the starter boards. */
const FIXED: Record<string, [number, number]> = {
  yes: [0, 0],
  no: [0, 1],
  back: [2, 3],
  more: [3, 1],
  snooze: [3, 2],
  speak: [3, 3],
};
const FREE: [number, number][] = [];
for (let r = 0; r < ROWS; r++)
  for (let c = 0; c < COLS; c++) if (!Object.values(FIXED).some(([fr, fc]) => fr === r && fc === c)) FREE.push([r, c]);
/** Recordings per page. */
export const PER_PAGE = FREE.length;

const SOCIAL = '#2c4a3e';
const OWN_WORDS = '#4a3c2c';
const URGENT = '#5a2a2a';
const CONTROL = '#2f3136';

export function buildMyVoiceBoards(clips: VoiceClip[]): ObfBoard[] {
  const sorted = [...clips].sort((a, b) => a.createdAt - b.createdAt);
  // A banked "Yes" / "No" goes on the fixed Yes / No cells, not in the list.
  const newest = (word: string) => [...sorted].reverse().find((c) => c.kind !== 'yours' && normalizePhrase(c.text) === word);
  const yes = newest(normalizePhrase(t('Yes')));
  const no = newest(normalizePhrase(t('No')));
  const rest = sorted.filter((c) => c !== yes && c !== no);
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));

  return Array.from({ length: pages }, (_, page) => {
    const id = pageId(page);
    const slice = rest.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
    const sounds: ObfSound[] = [];
    const withClip = (b: ObfButton, clip?: VoiceClip): ObfButton => {
      if (!clip) return b;
      sounds.push({ id: clipSoundId(clip.id), ext_ttg_clip_id: clip.id, content_type: 'audio/wav' });
      return { ...b, sound_id: clipSoundId(clip.id) };
    };
    const buttons: ObfButton[] = [
      withClip({ id: 'mv-yes', label: t('Yes'), background_color: SOCIAL }, yes),
      withClip({ id: 'mv-no', label: t('No'), background_color: URGENT }, no),
      { id: 'mv-back', label: t('Back'), action: 'ext_ttg_back', background_color: CONTROL },
      { id: 'mv-snooze', label: t('Snooze gaze'), action: 'ext_ttg_snooze', background_color: CONTROL },
      { id: 'mv-speak', label: t('Speak'), action: ':speak', background_color: CONTROL },
    ];
    if (page < pages - 1) {
      buttons.push({ id: 'mv-more', label: t('More ▸'), load_board: { id: pageId(page + 1), name: t('My voice {0}', page + 2) }, background_color: CONTROL });
    }
    if (!rest.length && !yes && !no) {
      // Empty: one cell explains how to fill it, and opens the message bank for a helper.
      buttons.push({ id: 'mv-record', label: t('Record your voice…'), action: 'ext_ttg_message_bank', background_color: CONTROL });
    }
    for (const clip of slice) {
      buttons.push(withClip({ id: `mv-${clip.id}`, label: clip.text, ...(clip.kind === 'yours' ? {} : { vocalization: clip.text }), background_color: clip.kind === 'yours' ? OWN_WORDS : SOCIAL }, clip));
    }

    const order: (string | null)[][] = Array.from({ length: ROWS }, () => Array<string | null>(COLS).fill(null));
    const place = (bid: string, [r, c]: [number, number]) => (order[r]![c] = bid);
    place('mv-yes', FIXED.yes!);
    place('mv-no', FIXED.no!);
    place('mv-back', FIXED.back!);
    place('mv-snooze', FIXED.snooze!);
    place('mv-speak', FIXED.speak!);
    if (buttons.some((b) => b.id === 'mv-more')) place('mv-more', FIXED.more!);
    if (buttons.some((b) => b.id === 'mv-record')) place('mv-record', FREE[0]!);
    slice.forEach((clip, i) => place(`mv-${clip.id}`, FREE[i]!));

    return {
      format: OBF_FORMAT,
      id,
      locale: currentLocale(),
      name: pages > 1 ? t('My voice {0}', page + 1) : t('My voice'),
      description_html: t('Every recording in your own voice. Made from the message bank.'),
      license: { type: 'private' },
      buttons,
      grid: { rows: ROWS, columns: COLS, order },
      images: [],
      sounds,
      ext_ttg_generated: true,
    } satisfies ObfBoard;
  });
}
