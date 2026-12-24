import { applyLanguage, getContent, starterVariants, type Choice, type Content } from '../i18n/content';
import { t } from '../i18n';
import { languageOf } from '../i18n/packs';
import { setKeyboardRows } from '../prediction/autocorrect';
import { loadDictionary } from '../prediction/dictionary';
import { loadUsage, vocabularyChanged } from '../prediction/usage';
import { saveBoards } from '../storage/db';
import type { ObfBoard } from '../types/obf';
import { voice } from '../voice/VoiceManager';
import { loadMessageBank, relinkRecordings } from './messageBank';
import { goListen } from './listen';
import { preparer } from './preparation';
import { getApp } from './store';
import { bootOfflineVoice } from './voiceActions';

/* Changing the app's language, region or gender (D-030). */

const STARTER = /^(ttg-(?:daily-care|family))(?:-[a-z]{2})?$/;

/** Use a language's text, keyboard, spelling and offline voice. The word list follows in the background. */
export async function activateLanguage(c: Choice): Promise<Content> {
  const content = await applyLanguage(c);
  const { rows, extra } = content.keyboard;
  setKeyboardRows([...rows, extra]);
  vocabularyChanged();
  await loadUsage(); // what the person has said in this language
  void loadDictionary(c.locale);
  voice.offline.setLanguage(content.language);
  return content;
}

/** Same words in the same places? Recordings linked automatically don't count as a change. */
function sameWords(a: ObfBoard, b: ObfBoard): boolean {
  const sum = (x: ObfBoard) =>
    JSON.stringify([x.name, x.grid.order, x.buttons.map((k) => [k.id, k.label, k.vocalization ?? null, k.background_color ?? null, k.load_board?.id ?? null, !!k.ext_ttg_clip_chosen]).sort()]);
  return sum(a) === sum(b);
}

/**
 * The starter boards of the language in use that are missing, or that still have the app's
 * own wording for another region or gender. Boards the person has changed are
 * never touched; `kept` says there are some.
 */
export function startersToInstall(saved: Record<string, ObfBoard>): { boards: ObfBoard[]; kept: boolean } {
  const boards: ObfBoard[] = [];
  let kept = false;
  for (const wanted of getContent().boards) {
    const have = saved[wanted.id];
    if (have && sameWords(have, wanted)) continue;
    if (!have || starterVariants(wanted.id).some((v) => sameWords(have, v))) boards.push(wanted);
    else kept = true;
  }
  return { boards, kept };
}

/** The home board in this language, if the home board is one of the starters; a board of the person's own stays. */
export function homeBoardFor(rootBoardId: string, boards: Record<string, ObfBoard>): string {
  const base = STARTER.exec(rootBoardId)?.[1];
  if (!base && boards[rootBoardId]) return rootBoardId;
  const { language } = getContent();
  return `${base ?? 'ttg-daily-care'}${language === 'en' ? '' : `-${language}`}`;
}

export async function chooseLanguage(change: Partial<Choice>): Promise<boolean> {
  const { settings, set, updateSettings } = getApp();
  const next: Choice = { locale: settings.locale ?? 'en-US', gender: settings.gender, ...change };
  try {
    await activateLanguage(next);
  } catch (err) {
    console.warn('[language] could not load', err);
    set({ notice: t('That language could not be loaded. Check the internet, then try again.') });
    return false;
  }
  const { boards: fresh, kept } = startersToInstall(getApp().boards);
  const boards = { ...getApp().boards, ...Object.fromEntries(fresh.map((b) => [b.id, b])) };
  const home = homeBoardFor(settings.rootBoardId, boards);
  // The settings change last: the screens are drawn again with everything in place.
  set({ boards, boardStack: [home], boardQuadrant: null, keyboardGroup: null, autoFix: null });
  updateSettings({ ...next, rootBoardId: home });
  goListen('home'); // a list of stations or podcasts would still be the other country's
  await saveBoards({ put: fresh }).catch(() => set({ notice: t('This change could not be saved, so it will be gone when the app is closed. This device may be out of space.') }));
  await loadMessageBank(); // "My voice" gets its labels in this language
  if (fresh.length) await relinkRecordings();
  bootOfflineVoice();
  preparer.reset();
  preparer.kick();
  if (kept) set({ notice: t('Your boards have your own changes, so their words were left as they are.') });
  return true;
}

/** Not yet checked by native speakers? Then the person should know. */
export const isDraft = (locale: string | null): boolean => !!locale && languageOf(locale).draft;
