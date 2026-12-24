import type { ObfBoard, ObfButton } from '../types/obf';

/**
 * Linking banked recordings to what the person says (R-19, D-015). Pure.
 *
 * A recording plays instead of the synthetic voice whenever its words match:
 * on a board button that says the same thing, or a typed message that is
 * exactly a banked phrase. Matching ignores case, punctuation and common
 * contractions ("I'm" = "I am"), so small wording differences don't matter.
 */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'],
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bwon't\b/g, 'will not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bi've\b/g, 'i have'],
  [/\bi'd\b/g, 'i would'],
  [/\bi'll\b/g, 'i will'],
  [/\byou're\b/g, 'you are'],
  [/\bwe're\b/g, 'we are'],
  [/\bwe'll\b/g, 'we will'],
  [/\bit's\b/g, 'it is'],
  [/\bthat's\b/g, 'that is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bwho's\b/g, 'who is'],
  [/\blet's\b/g, 'let us'],
];

export function normalizePhrase(s: string): string {
  let t = s.toLowerCase().replace(/[‘’`´]/g, "'").normalize('NFKC');
  for (const [re, to] of CONTRACTIONS) t = t.replace(re, to);
  return t
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/'/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every wording a button can be said with: what it speaks, and its label. */
function buttonPhrases(b: ObfButton): string[] {
  return [b.vocalization, b.label].filter((x): x is string => !!x).map(normalizePhrase);
}

export const clipSoundId = (clipId: string): string => `ttg-clip-${clipId}`;

/**
 * Link a recording to every button on the board that says one of `phrases`.
 * Returns the updated board, or null if nothing matched. A newer recording
 * replaces an older one on the same button.
 */
export function linkClip(board: ObfBoard, phrases: string[], clipId: string): ObfBoard | null {
  const wanted = new Set(phrases.map(normalizePhrase).filter(Boolean));
  const hits = board.buttons.filter((b) => !b.action && !b.load_board && !b.ext_ttg_clip_chosen && buttonPhrases(b).some((p) => wanted.has(p)));
  if (!hits.length) return null;
  const soundId = clipSoundId(clipId);
  const ids = new Set(hits.map((b) => b.id));
  const buttons = board.buttons.map((b) => (ids.has(b.id) ? { ...b, sound_id: soundId } : b));
  return { ...board, buttons, sounds: pruneSounds([...(board.sounds ?? []).filter((s) => s.id !== soundId), { id: soundId, ext_ttg_clip_id: clipId, content_type: 'audio/wav' }], buttons) };
}

/** Link every recording to the boards again, oldest first so the newest wins (after a restore or a board repair). */
export function relinkBoards(boards: ObfBoard[], clips: { id: string; text?: string; label?: string; match?: string[]; kind?: 'say' | 'yours'; createdAt: number }[]): ObfBoard[] {
  const spoken = clips.filter((c) => c.kind !== 'yours').sort((a, b) => a.createdAt - b.createdAt);
  return boards.map((b) => spoken.reduce((acc, c) => linkClip(acc, [c.text ?? c.label ?? '', ...(c.match ?? [])], c.id) ?? acc, b));
}

/** Remove a deleted recording from the board. Returns null if it wasn't used. */
export function unlinkClip(board: ObfBoard, clipId: string): ObfBoard | null {
  const soundId = clipSoundId(clipId);
  if (!(board.sounds ?? []).some((s) => s.id === soundId)) return null;
  const buttons = board.buttons.map((b) => {
    if (b.sound_id !== soundId) return b;
    const { sound_id: _drop, ext_ttg_clip_chosen: _chosen, ...rest } = b;
    return rest;
  });
  return { ...board, buttons, sounds: (board.sounds ?? []).filter((s) => s.id !== soundId) };
}

/** Drop message-bank sounds no button points at any more (other sounds are kept). */
function pruneSounds(sounds: ObfBoard['sounds'], buttons: ObfButton[]): ObfBoard['sounds'] {
  const used = new Set(buttons.map((b) => b.sound_id).filter(Boolean));
  return sounds.filter((s) => !s.ext_ttg_clip_id || used.has(s.id));
}

/** Index of banked recordings by normalised wording, for typed messages. */
export function phraseIndex(clips: { id: string; text: string; match?: string[]; createdAt: number }[]): Map<string, string> {
  const idx = new Map<string, string>();
  // Oldest first, so the newest recording of the same words wins.
  for (const c of [...clips].sort((a, b) => a.createdAt - b.createdAt)) {
    for (const p of [c.text, ...(c.match ?? [])]) {
      const k = normalizePhrase(p);
      if (k) idx.set(k, c.id);
    }
  }
  return idx;
}
