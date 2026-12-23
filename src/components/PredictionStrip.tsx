import { useMemo } from 'react';
import { useApp } from '../state/store';
import { normalizePhrase, predict } from '../prediction/abbreviation';
import { STARTER_PHRASES, STARTER_WORDS } from '../prediction/phrases';
import { getVocabulary, learnedPhrases, phraseUsage } from '../prediction/usage';
import { boardWords, setUtterance } from '../state/actions';
import { buttonText } from '../obf/validate';
import { requiresCoarseKeyboard } from '../input/geometry';
import { Tile } from './Tile';

/** Fixed slots so prediction tiles never move; coarse gaze gets fewer, larger slots. */
export function PredictionStrip() {
  const utterance = useApp((s) => s.utterance);
  const mode = useApp((s) => s.settings.inputMode);
  const slots = requiresCoarseKeyboard(mode) ? 3 : 5;
  const boards = useApp((s) => s.boards);
  const board = useApp((s) => s.boards[s.boardStack[s.boardStack.length - 1] ?? '']);

  const preds = useMemo(() => {
    // Phrases already on the board in front of the person are one look away: don't repeat them here.
    const exclude = new Set((board?.buttons ?? []).flatMap((b) => [normalizePhrase(buttonText(b)), normalizePhrase(b.label ?? '')]).filter(Boolean));
    return predict(utterance, {
      phrases: [...learnedPhrases, ...STARTER_PHRASES],
      words: STARTER_WORDS,
      vocab: getVocabulary(boardWords()),
      usage: phraseUsage,
      exclude,
      max: slots,
    });
    // `boards` changes when boards or recordings change; `board` when the person moves between boards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [utterance, slots, board, boards]);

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
            className={`text-[clamp(1rem,1.8vw,1.6rem)] ${p?.kind === 'phrase' ? 'text-accent' : p?.kind === 'correction' ? 'text-scan' : ''}`}
          >
            <span className="pointer-events-none line-clamp-2">
              {p?.kind === 'correction' && <span className="mr-1 text-sm font-normal text-muted">fix:</span>}
              {p ? p.label : ''}
            </span>
          </Tile>
        );
      })}
    </div>
  );
}
