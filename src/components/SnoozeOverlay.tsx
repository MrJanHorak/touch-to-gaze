import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { useApp } from '../state/store';
import { armWake, confirmWake } from '../state/actions';
import { Tile } from './Tile';

/**
 * Midas-touch protection. While paused nothing on the board can be selected.
 * Waking takes two deliberate steps: a long dwell/hold on Wake (same spot as
 * the Pause tile), then Confirm in the opposite corner within a few seconds.
 */
export function SnoozeOverlay() {
  const snoozed = useApp((s) => s.snoozed);
  const armedUntil = useApp((s) => s.wakeArmedUntil);
  const wakeHoldMs = useApp((s) => s.settings.wakeHoldMs);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!armedUntil) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [armedUntil]);

  if (!snoozed) return null;
  const armed = armedUntil > now;
  const secondsLeft = Math.max(0, Math.ceil((armedUntil - now) / 1000));

  return (
    <div className="fixed inset-0 z-40 bg-ink/95" role="dialog" aria-modal="true" aria-label={t('Paused')}>
      <div data-rest className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center text-muted">
        <p className="text-5xl text-text">{t('Paused')}</p>
        <p className="max-w-xl text-xl">{t('Rest your eyes. Nothing will be selected.')}</p>
        <p className="max-w-xl text-lg">
          {t('To resume, hold your gaze on')} <b className="text-text">{t('Wake')}</b> {t('(top right), then select')}{' '}
          <b className="text-text">{t('Confirm')}</b> {t('(bottom left).')}
        </p>
      </div>
      <div className="absolute right-2 top-2 flex w-[15vw] min-w-40">
        <Tile
          id="wake-hold"
          label={t('Wake')}
          scope="snooze"
          group="wake"
          groupOrder={1}
          dwellMs={wakeHoldMs}
          onActivate={armWake}
          className="h-[22vh] min-h-32 w-full text-2xl"
          bg="#3b3550"
        >
          <span className="pointer-events-none flex flex-col items-center gap-1">
            <span className="text-4xl">▶</span>
            <span>{armed ? t('Now confirm ↙') : t('Wake (hold)')}</span>
          </span>
        </Tile>
      </div>
      {armed && (
        <div className="absolute bottom-2 left-2 flex h-[30vh] w-[30vw]">
          <Tile id="wake-confirm" label={t('Confirm wake')} scope="snooze" group="wake-confirm" groupOrder={2} onActivate={confirmWake} className="w-full text-3xl" bg="#2b4a3c">
            <span className="pointer-events-none flex flex-col items-center gap-2">
              <span>{t('Confirm wake')}</span>
              <span className="text-lg font-normal text-muted">{secondsLeft}s</span>
            </span>
          </Tile>
        </div>
      )}
    </div>
  );
}
