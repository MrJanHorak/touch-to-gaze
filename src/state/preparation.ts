import { currentLocale } from '../i18n';
import { getApp, useApp } from './store';
import { voice } from '../voice/VoiceManager';
import { PhrasePreparer } from '../voice/PhrasePreparer';
import { getContent } from '../i18n/content';
import { phraseUsage } from '../prediction/usage';
import { buttonActions, buttonText } from '../obf/validate';
import { isMyVoiceBoard } from '../messageBank/myVoiceBoard';
import { encodeWav } from '../messageBank/audio';
import { deletePreparedExcept, getPrepared, preparedKeysFor, putPrepared } from '../storage/db';
import type { ObfBoard } from '../types/obf';
import { prepareQueue, type PrepareSources } from '../voice/prepared';

/* Wires the phrase preparer (D-022) to the app: what to prepare, and when to look again. */

/** Spoken text of every button that says something and has no real recording bound to it. */
function boardPhrases(board: ObfBoard): string[] {
  const out: string[] = [];
  for (const b of board.buttons) {
    if (b.hidden || b.load_board || buttonActions(b).length) continue;
    const clip = b.sound_id && board.sounds.find((s) => s.id === b.sound_id)?.ext_ttg_clip_id;
    if (clip) continue; // a real recording plays instead
    const t = buttonText(b);
    if (t) out.push(t);
  }
  return out;
}

/** The offline voice speaks one language; boards in another use the device voice. */
const sameLanguage = (locale = currentLocale()): boolean => locale.slice(0, 2) === currentLocale().slice(0, 2);

function sources(): PrepareSources {
  const { boards, settings, bankClips } = getApp();
  const home = boards[settings.rootBoardId];
  const ordered = [home, ...Object.values(boards).filter((b) => b !== home && !isMyVoiceBoard(b.id))].filter((b): b is ObfBoard => !!b && sameLanguage(b.locale));
  return {
    boardTexts: ordered.flatMap(boardPhrases),
    learned: phraseUsage,
    starter: getContent().phrases,
    recorded: new Set(bankClips.filter((c) => c.kind !== 'yours').map((c) => c.text)),
  };
}

/** Everything worth keeping prepared audio for right now (used when the person's messages are forgotten). */
export function preparedTextsToKeep(): Set<string> {
  return new Set(prepareQueue(sources()));
}

/** Bake the voice's loudness level into the stored audio (players can't boost above 100%). */
function encode(pcm: Float32Array, sampleRate: number, gain: number): Blob {
  const out = gain === 1 ? pcm : pcm.map((v) => Math.max(-1, Math.min(1, v * gain)));
  return new Blob([encodeWav(out, sampleRate)], { type: 'audio/wav' });
}

export const preparer = new PhrasePreparer({
  engine: voice.offline,
  store: {
    keysFor: preparedKeysFor,
    get: async (key) => (await getPrepared(key))?.blob ?? null,
    put: (key, voiceKey, text, blob) => putPrepared({ key, voiceKey, text, blob, createdAt: Date.now() }),
    keepOnly: async (vk) => void (await deletePreparedExcept(vk)),
  },
  sources,
  enabled: () => {
    const s = getApp().settings;
    return s.preparePhrases && s.voiceEngine === 'local-wasm';
  },
  busy: () => {
    const st = getApp();
    // Not while a voice is being made or compared: the voice in use may be a candidate.
    return st.speaking || st.offlineVoice.personalBusy || st.voiceStudio !== null || st.calibration !== null;
  },
  encode,
  onProgress: (prepared) => getApp().set({ prepared }),
});

/** Start preparing at boot, and look again whenever the voice, boards or recordings change. */
export function bootPreparation(): void {
  voice.prepared = preparer;
  useApp.subscribe((s, prev) => {
    const o = s.offlineVoice;
    const po = prev.offlineVoice;
    if (
      o.status !== po.status ||
      o.personalReady !== po.personalReady ||
      s.boards !== prev.boards ||
      s.bankClips !== prev.bankClips ||
      s.settings.offlineVoiceName !== prev.settings.offlineVoiceName ||
      s.settings.voiceEngine !== prev.settings.voiceEngine ||
      s.settings.preparePhrases !== prev.settings.preparePhrases ||
      s.settings.rootBoardId !== prev.settings.rootBoardId
    ) {
      preparer.kick();
    }
  });
  preparer.kick();
}
