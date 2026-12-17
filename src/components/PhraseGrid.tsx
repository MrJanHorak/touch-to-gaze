import type { ReactNode } from 'react';
import { getApp, useApp } from '../state/store';
import { hasAuthenticClip, pressBoardButton } from '../state/actions';
import { resolveGrid } from '../obf/validate';
import { needsQuadrantZoom, quadrantRanges, quadrantSize, sliceQuadrant } from '../obf/quadrants';
import type { ObfBoard, ObfButton } from '../types/obf';
import { Tile } from './Tile';

/**
 * Renders the current Open Board Format board. Cell coordinates come straight
 * from `grid.order` and never change with the input mode (muscle memory).
 *
 * Under webcam gaze the board uses quadrant zoom (R-05a): four large quadrant
 * tiles that keep each cell's relative position, then the chosen quadrant at
 * full size. Same cells, same places — just one extra, much larger step.
 */
export function PhraseGrid() {
  const board = useApp((s) => {
    const id = s.boardStack[s.boardStack.length - 1];
    return id ? s.boards[id] : undefined;
  });
  const mode = useApp((s) => s.settings.inputMode);
  const quadrant = useApp((s) => s.boardQuadrant);
  if (!board) return <div className="rounded-2xl bg-panel" />;
  const cells = resolveGrid(board);
  const { rows, columns } = board.grid;

  if (mode !== 'webcam-gaze' || !needsQuadrantZoom(rows, columns)) {
    return (
      <GridSection board={board} rows={rows} cols={columns}>
        {cells.flatMap((row, r) => row.map((b, c) => <Cell key={key(board, b, r, c)} board={board} b={b} r={r} c={c} />))}
      </GridSection>
    );
  }

  const ranges = quadrantRanges(rows, columns);
  const zoomed = quadrant !== null ? ranges[quadrant] : undefined;

  if (!zoomed) {
    return (
      <section aria-label={`${board.name ?? 'Board'}: choose an area`} className="grid min-h-0 grid-cols-2 grid-rows-2 gap-3">
        {ranges.map((q, i) => {
          const part = sliceQuadrant(cells, q);
          const size = quadrantSize(q);
          const labels = part.flat().map((b) => (b ? (b.label ?? b.vocalization ?? '') : ''));
          if (!labels.some(Boolean)) return <div key={i} className="rounded-2xl bg-panel/50" aria-hidden />;
          return (
            <Tile
              key={`${board.id}:q${i}`}
              id={`board-quad-${i}`}
              label={`Phrases: ${labels.filter(Boolean).join(', ')}`}
              group={`board-quad-r${Math.floor(i / 2)}`}
              groupOrder={300 + Math.floor(i / 2)}
              order={i % 2}
              preview={labels.filter(Boolean).slice(0, 2).join(', ')}
              onActivate={() => getApp().set({ boardQuadrant: i })}
              className="p-2"
            >
              {/* Miniature of the quadrant: cells sit where they will be once zoomed. */}
              <span
                className="pointer-events-none grid h-full w-full gap-1.5"
                style={{
                  gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${size.rows}, minmax(0, 1fr))`,
                }}
              >
                {part.flat().map((b, j) => (
                  <span
                    key={j}
                    className="flex items-center justify-center overflow-hidden rounded-xl bg-ink/30 px-1 text-center text-[clamp(0.9rem,1.6vw,1.5rem)] leading-tight"
                    style={b?.background_color ? { backgroundColor: b.background_color } : undefined}
                  >
                    {b ? (b.label ?? b.vocalization ?? '') : ''}
                  </span>
                ))}
              </span>
            </Tile>
          );
        })}
      </section>
    );
  }

  const size = quadrantSize(zoomed);
  const back = () => getApp().set({ boardQuadrant: null });
  return (
    <section
      aria-label={board.name ?? 'Board'}
      className="grid min-h-0 gap-3"
      style={{
        gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))`,
        // Back strip spans the full width so it stays a large gaze target.
        gridTemplateRows: `minmax(0, 0.6fr) repeat(${size.rows}, minmax(0, 1fr))`,
      }}
    >
      <Tile
        id="board-quad-back"
        label="Back to all phrases"
        group="board-quad-back"
        groupOrder={299}
        preview="back"
        onActivate={back}
        className="text-2xl"
        style={{ gridColumn: `1 / span ${size.cols}` }}
      >
        ◀ all phrases
      </Tile>
      {sliceQuadrant(cells, zoomed).flatMap((row, rr) =>
        row.map((b, cc) => {
          const r = zoomed.r0 + rr;
          const c = zoomed.c0 + cc;
          return <Cell key={key(board, b, r, c)} board={board} b={b} r={r} c={c} big onDone={back} />;
        }),
      )}
    </section>
  );
}

function key(board: ObfBoard, b: ObfButton | null | undefined, r: number, c: number): string {
  return b ? `${board.id}:${b.id}` : `${r}-${c}`;
}

function GridSection(p: { board: ObfBoard; rows: number; cols: number; children: ReactNode }) {
  return (
    <section
      aria-label={p.board.name ?? 'Board'}
      className="grid min-h-0 gap-2"
      style={{
        gridTemplateColumns: `repeat(${p.cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${p.rows}, minmax(0, 1fr))`,
      }}
    >
      {p.children}
    </section>
  );
}

function Cell(p: { board: ObfBoard; b: ObfButton | null | undefined; r: number; c: number; big?: boolean; onDone?: () => void }) {
  const { board, b, r, c } = p;
  if (!b) return <div className="rounded-2xl bg-panel/50" aria-hidden />;
  return (
    <Tile
      id={`cell-${r}-${c}`}
      label={b.label ?? b.vocalization ?? ''}
      group={`grid-r${r}`}
      groupOrder={300 + r}
      order={c}
      bg={b.background_color}
      onActivate={() => {
        // Return to the overview first; opening a sub-board resets it anyway.
        p.onDone?.();
        pressBoardButton(board, b);
      }}
      className={labelSize(b.label ?? b.vocalization ?? '', !!p.big)}
      badge={
        // On the generated "My voice" board every button is the person's voice, so the badge would only cover the words.
        hasAuthenticClip(board, b) && !board.ext_ttg_generated ? (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-ink" title="Authentic clip">
            ● my voice
          </span>
        ) : b.load_board ? (
          <span className="text-lg text-muted">▸</span>
        ) : undefined
      }
    />
  );
}

/** Long phrases (common on "My voice") get smaller text so they are not cut off. */
function labelSize(label: string, big: boolean): string {
  if (label.length > 28) return big ? 'text-[clamp(1.1rem,2.2vw,2.2rem)]' : 'text-[clamp(0.8rem,1.3vw,1.3rem)]';
  if (label.length > 14) return big ? 'text-[clamp(1.25rem,2.6vw,2.6rem)]' : 'text-[clamp(0.9rem,1.6vw,1.6rem)]';
  return big ? 'text-[clamp(1.4rem,3vw,3rem)]' : 'text-[clamp(1rem,2vw,1.9rem)]';
}
