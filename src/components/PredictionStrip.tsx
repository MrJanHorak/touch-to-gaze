import { useMemo } from 'react';
import { useApp } from '../state/store';
import { predict } from '../prediction/abbreviation';
import { STARTER_PHRASES, STARTER_WORDS } from '../prediction/phrases';
import { learnedPhrases, phraseUsage } from '../prediction/usage';
import { setUtterance } from '../state/actions';
import { requiresCoarseKeyboard } from '../input/geometry';
import { Tile } from './Tile';

/** Fixed slots so prediction tiles never move; coarse gaze gets fewer, larger slots. */
export function PredictionStrip() {
  const utterance = useApp((s) => s.utterance);
  const mode = useApp((s) => s.settings.inputMode);
  const slots = requiresCoarseKeyboard(mode) ? 3 : 5;

  const preds = useMemo(
    () =>
      predict(utterance, {
        phrases: [...learnedPhrases, ...STARTER_PHRASES],
        words: STARTER_WORDS,
        usage: phraseUsage,
        max: slots,
      }),
    [utterance, slots],
  );

  return (
    <div className="grid min-h-0 gap-2" style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
      {Array.from({ length: slots }, (_, i) => {
        const p = preds[i];
        return (
          <Tile
            key={i}
            id={`pred-${i}`}
            label={p ? p.label : 'No suggestion'}
            group="predictions"
            groupOrder={200}
            order={i}
            disabled={!p}
            preview={p?.label}
            onActivate={() => p && setUtterance(p.apply)}
            className={`text-[clamp(1rem,1.8vw,1.6rem)] ${p?.kind === 'phrase' ? 'text-accent' : ''}`}
          >
            <span className="pointer-events-none line-clamp-2">{p ? p.label : ''}</span>
          </Tile>
        );
      })}
    </div>
  );
}
