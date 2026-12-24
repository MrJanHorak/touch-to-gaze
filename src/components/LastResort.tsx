/**
 * If even the safe board fails: plain buttons that talk straight to the device voice.
 * Deliberately uses nothing else from the app (no Tile, store or input manager), as any
 * of those may be what broke. The one exception to "everything is a Tile" (AGENTS.md rule 2):
 * it works by tap, click and Tab + Space / Enter, not by gaze or scanning.
 */
const PHRASES = ['Yes', 'No', 'I need help right now, please.', 'I need suction, please.', 'I am having trouble breathing.', 'I am in pain.'];

function say(text: string): void {
  try {
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  } catch {
    /* no device voice: the words are still on the button to point at */
  }
}

export function LastResort() {
  const big = 'flex-1 rounded-2xl bg-tile text-3xl font-semibold focus:ring-8 focus:ring-scan';
  return (
    <div className="flex h-dvh w-screen flex-col gap-2 p-2">
      <p className="px-2 text-xl text-muted" role="alert">
        The app had a problem. These still speak. A helper can press “Start again”.
      </p>
      {PHRASES.map((p) => (
        <button key={p} type="button" className={big} onClick={() => say(p)}>
          {p}
        </button>
      ))}
      <button type="button" className={big} onClick={() => window.location.reload()}>
        ↻ Start again
      </button>
    </div>
  );
}
