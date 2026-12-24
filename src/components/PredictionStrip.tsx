import { t } from '../i18n';
import { useMemo } from 'react';
import { useApp } from '../state/store';
import { normalizePhrase, predict } from '../prediction/abbreviation';
import { getContent, otherAddress } from '../i18n/content';
import { getVocabulary, learnedPhrases, phraseUsage } from '../prediction/usage';
import { boardWords, setUtterance, undoAutoFix } from '../state/actions';
import { isTyping } from '../state/boardEditor';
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
  const autoFix = useApp((s) => s.autoFix);
  const undoable = autoFix && autoFix.after === utterance ? autoFix : null;

  const editor = useApp((s) => s.editor);
  const quiet = editor !== null && !isTyping(editor); // nothing is being typed

  const preds = useMemo(() => {
    if (quiet) return [];
    // Phrases already on the board in front of the person are one look away: don't repeat them here.
    const exclude = new Set((board?.buttons ?? []).flatMap((b) => [normalizePhrase(buttonText(b)), normalizePhrase(b.label ?? '')]).filter(Boolean));
    return predict(utterance, {
      phrases: [...learnedPhrases, ...getContent().phrases],
      words: getContent().words,
      vocab: getVocabulary(boardWords()),
      usage: phraseUsage,
      exclude,
      max: undoable ? slots - 1 : slots,
    });
    // `boards` changes when boards or recordings change; `board` when the person moves between boards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [utterance, slots, board, boards, undoable, quiet]);

  // du ↔ Sie: always the last slot, and only when this sentence exists both ways (D-031).
  const other = quiet ? null : otherAddress(utterance);

  return (
    <div className="grid min-h-0 gap-2" style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
      {Array.from({ length: slots }, (_, i) => {
        // Right after an automatic spelling fix, the first slot puts back what was typed.
        if (undoable && i === 0) {
          return (
            <Tile key="undo" id="pred-0" label={t('Keep {0}, not {1}', undoable.original, undoable.fixed)} group="predictions" groupOrder={200} order={0} preview={undoable.original} onActivate={undoAutoFix} className="text-[clamp(1rem,1.8vw,1.6rem)] text-scan">
              <span className="pointer-events-none line-clamp-2">
                <span className="mr-1 text-sm font-normal text-muted">{t('keep:')}</span>
                {undoable.original}
              </span>
            </Tile>
          );
        }
        if (other && i === slots - 1) {
          return (
            <Tile key="address" id={`pred-${i}`} label={`${other.name}: ${other.text}`} group="predictions" groupOrder={200} order={i} preview={other.text} onActivate={() => setUtterance(other.text)} className="text-[clamp(1rem,1.8vw,1.6rem)]">
              <span className="pointer-events-none line-clamp-2">
                <span className="mr-1 text-sm font-normal text-muted">{other.name}:</span>
                {other.text}
              </span>
            </Tile>
          );
        }
        const p = preds[undoable ? i - 1 : i];
        return (
          <Tile
            key={i}
            id={`pred-${i}`}
            label={p ? p.label : t('No suggestion')}
            group="predictions"
            groupOrder={200}
            order={i}
            disabled={!p}
            preview={p?.label}
            onActivate={() => p && setUtterance(p.apply)}
            className={`text-[clamp(1rem,1.8vw,1.6rem)] ${p?.kind === 'phrase' ? 'text-accent' : p?.kind === 'correction' ? 'text-scan' : ''}`}
          >
            <span className="pointer-events-none line-clamp-2">
              {p?.kind === 'correction' && <span className="mr-1 text-sm font-normal text-muted">{t('fix:')}</span>}
              {p ? p.label : ''}
            </span>
          </Tile>
        );
      })}
    </div>
  );
}
