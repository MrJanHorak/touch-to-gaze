/**
 * If even the safe board fails: plain buttons that talk straight to the device voice.
 * Deliberately uses nothing else from the app (no Tile, store or input manager), as any
 * of those may be what broke. The one exception to "everything is a Tile" (AGENTS.md rule 2):
 * it works by tap, click and Tab + Space / Enter, not by gaze or scanning.
 */
// Its own few words in each language, as the language packs may not have loaded.
const WORDS: Record<string, { about: string; again: string; phrases: string[] }> = {
  en: {
    about: 'The app had a problem. These still speak. A helper can press “Start again”.',
    again: 'Start again',
    phrases: ['Yes', 'No', 'I need help right now, please.', 'I need suction, please.', 'I am having trouble breathing.', 'I am in pain.'],
  },
  de: {
    about: 'Die App hatte ein Problem. Diese Tasten sprechen weiter. Eine Hilfsperson kann „Neu starten“ drücken.',
    again: 'Neu starten',
    phrases: ['Ja', 'Nein', 'Ich brauche bitte sofort Hilfe.', 'Bitte absaugen.', 'Ich bekomme schlecht Luft.', 'Ich habe Schmerzen.'],
  },
  fr: {
    about: 'L’application a eu un problème. Ces touches parlent encore. Un aidant peut appuyer sur « Redémarrer ».',
    again: 'Redémarrer',
    phrases: ['Oui', 'Non', "J'ai besoin d'aide tout de suite.", "J'ai besoin d'une aspiration.", "J'ai du mal à respirer.", "J'ai mal."],
  },
};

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
  const words = WORDS[document.documentElement.lang.slice(0, 2)] ?? WORDS.en!;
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
