/**
 * Keep the screen on (R-34). Looking, head movement and switches through an adapter may not
 * count as activity, so the device would go dark mid-sentence, and the person may have no
 * way to wake it. The browser lets go whenever the page is hidden, so ask again when it is back.
 */
let wanted = false;
let lock: WakeLockSentinel | null = null;
let asking = false;

async function ask(): Promise<void> {
  if (!wanted || lock || asking || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
  asking = true;
  try {
    const got = await navigator.wakeLock.request('screen');
    got.addEventListener('release', () => {
      if (lock === got) lock = null;
    });
    lock = got;
    if (!wanted) release();
  } catch {
    /* low battery or not allowed: the device's own setting applies */
  } finally {
    asking = false;
  }
}

function release(): void {
  const l = lock;
  lock = null;
  void l?.release().catch(() => {});
}

export function keepAwake(on: boolean): void {
  wanted = on;
  if (on) void ask();
  else release();
}

export function initKeepAwake(): void {
  document.addEventListener('visibilitychange', () => void ask());
  // Some browsers refuse until the page has been used once, and some let go on a low battery.
  document.addEventListener('pointerdown', () => void ask());
  setInterval(() => void ask(), 60_000);
}
