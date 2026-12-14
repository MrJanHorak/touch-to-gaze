import { useApp } from '../state/store';
import { hasAuthenticClip, pressBoardButton } from '../state/actions';
import { resolveGrid } from '../obf/validate';
import { Tile } from './Tile';

/**
 * Renders the current Open Board Format board. Cell coordinates come straight
 * from `grid.order` and never change with the input mode (muscle memory).
 */
export function PhraseGrid() {
  const board = useApp((s) => {
    const id = s.boardStack[s.boardStack.length - 1];
    return id ? s.boards[id] : undefined;
  });
  if (!board) return <div className="rounded-2xl bg-panel" />;
  const cells = resolveGrid(board);

  return (
    <section
      aria-label={board.name ?? 'Board'}
      className="grid min-h-0 gap-2"
      style={{
        gridTemplateColumns: `repeat(${board.grid.columns}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${board.grid.rows}, minmax(0, 1fr))`,
      }}
    >
      {cells.flatMap((row, r) =>
        row.map((b, c) =>
          b ? (
            <Tile
              key={`${board.id}:${b.id}`}
              id={`cell-${r}-${c}`}
              label={b.label ?? b.vocalization ?? ''}
              group={`grid-r${r}`}
              groupOrder={300 + r}
              order={c}
              bg={b.background_color}
              onActivate={() => pressBoardButton(board, b)}
              className="text-[clamp(1rem,2vw,1.9rem)]"
              badge={
                hasAuthenticClip(board, b) ? (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-ink" title="Authentic clip">
                    ● my voice
                  </span>
                ) : b.load_board ? (
                  <span className="text-lg text-muted">▸</span>
                ) : undefined
              }
            />
          ) : (
            <div key={`${r}-${c}`} className="rounded-2xl bg-panel/50" aria-hidden />
          ),
        ),
      )}
    </section>
  );
}
