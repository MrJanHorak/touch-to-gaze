import type { LanguageAbout } from '../i18n/packs/types';

/**
 * If even the safe board fails: plain buttons that talk straight to the device voice.
 * Deliberately uses nothing else from the app (no Tile, store or input manager), as any
 * of those may be what broke. The one exception to "everything is a Tile" (AGENTS.md rule 2):
 * it works by tap, click and Tab + Space / Enter, not by gaze or scanning.
 */
type Words = LanguageAbout['lastResort'];
const ENGLISH: Words = {
  about: 'The app had a problem. These still speak. A helper can press “Start again”.',
  again: 'Start again',
  phrases: ['Yes', 'No', 'I need help right now, please.', 'I need suction, please.', 'I am having trouble breathing.', 'I am in pain.'],
};
// Built into the page, as the language itself may not have loaded.
const OTHERS = import.meta.glob<Words>('../i18n/packs/*/about.json', { eager: true, import: 'lastResort' });

function say(text: string): void {
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (document.documentElement.lang) u.lang = document.documentElement.lang;
    window.speechSynthesis.speak(u);
  } catch {
    /* no device voice: the words are still on the button to point at */
  }
}

export function LastResort() {
  const words = OTHERS[`../i18n/packs/${document.documentElement.lang.slice(0, 2)}/about.json`] ?? ENGLISH;
  const big = 'flex-1 rounded-2xl bg-tile text-3xl font-semibold focus:ring-8 focus:ring-scan';
  return (
    <div className="flex h-dvh w-screen flex-col gap-2 p-2">
      <p className="px-2 text-xl text-muted" role="alert">
        {words.about}
      </p>
      {words.phrases.map((p) => (
        <button key={p} type="button" className={big} onClick={() => say(p)}>
          {p}
        </button>
      ))}
      <button type="button" className={big} onClick={() => window.location.reload()}>
        ↻ {words.again}
      </button>
    </div>
  );
}
