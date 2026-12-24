import { t } from '../i18n';
import type { ReactNode } from 'react';
import { getApp, useApp } from '../state/store';
import { isTyping, pickCell, type EditorState } from '../state/boardEditor';
import { allowed, buttonAt, canChange } from '../obf/edit';
import { hasAuthenticClip, pressBoardButton } from '../state/actions';
import { comfortColour } from '../obf/colour';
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
  const editing = useApp((s) => s.editor !== null);
  const typing = useApp((s) => isTyping(s.editor));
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
      <section aria-label={t('{0}: choose an area', board.name ?? t('Board'))} className="grid min-h-0 grid-cols-2 grid-rows-2 gap-3">
        {ranges.map((q, i) => {
          const part = sliceQuadrant(cells, q);
          const size = quadrantSize(q);
          const labels = part.flat().map((b) => (b ? (b.label ?? b.vocalization ?? '') : ''));
          if (!labels.some(Boolean) && !editing) return <div key={i} className="rounded-2xl bg-panel/50" aria-hidden />;
          return (
            <Tile
              key={`${board.id}:q${i}`}
              id={`board-quad-${i}`}
              label={t('Phrases: {0}', labels.filter(Boolean).join(', ') || t('empty places'))}
              disabled={typing}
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
                    style={b?.background_color ? { backgroundColor: comfortColour(b.background_color) } : undefined}
                  >
                    {b ? (b.label ?? b.vocalization ?? '') : editing ? '＋' : ''}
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
      aria-label={board.name ?? t('Board')}
      className="grid min-h-0 gap-3"
      style={{
        gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))`,
        // Back strip spans the full width so it stays a large gaze target.
        gridTemplateRows: `minmax(0, 0.6fr) repeat(${size.rows}, minmax(0, 1fr))`,
      }}
    >
      <Tile
        id="board-quad-back"
        label={t('Back to all phrases')}
        group="board-quad-back"
        groupOrder={299}
        preview={t('back')}
        onActivate={back}
        className="text-2xl"
        style={{ gridColumn: `1 / span ${size.cols}` }}
      >
        {t('◀ all phrases')}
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
      aria-label={p.board.name ?? t('Board')}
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

/** While editing a board: choosing a cell changes it instead of speaking. Empty places can be chosen too. */
function EditCell(p: { e: EditorState; board: ObfBoard; b: ObfButton | null | undefined; r: number; c: number; big?: boolean; onDone?: () => void }) {
  const { e, board, r, c } = p;
  const b = p.b ?? buttonAt(board, [r, c]); // hidden buttons show here, so they can be edited
  const chosen = e.cell?.[0] === r && e.cell[1] === c;
  const open = !isTyping(e) && (e.step === 'move' ? allowed(board, b).place && !chosen : canChange(board, b));
  const label = b ? (b.label ?? b.vocalization ?? '') : '';
  return (
    <Tile
      id={`cell-${r}-${c}`}
      label={b ? t('Edit {0}', label) : t('Empty place, row {0}, column {1}', r + 1, c + 1)}
      group={`grid-r${r}`}
      groupOrder={300 + r}
      order={c}
      disabled={!open}
      selected={chosen}
      bg={b ? comfortColour(b.background_color) : undefined}
      onActivate={() => {
        p.onDone?.();
        void pickCell(r, c);
      }}
      className={b ? labelSize(label, !!p.big) : 'border-2 border-dashed border-tile-hi text-3xl text-muted'}
      badge={b && hasAuthenticClip(board, b) ? <span className="text-sm text-accent">●</span> : b?.load_board ? <span className="text-lg text-muted">▸</span> : undefined}
    >
      <span className="pointer-events-none">{b ? label : '＋'}</span>
    </Tile>
  );
}

function Cell(p: { board: ObfBoard; b: ObfButton | null | undefined; r: number; c: number; big?: boolean; onDone?: () => void }) {
  const { board, b, r, c } = p;
  const editor = useApp((s) => s.editor);
  if (editor) return <EditCell {...p} e={editor} />;
  if (!b) return <div className="rounded-2xl bg-panel/50" aria-hidden />;
  return (
    <Tile
      id={`cell-${r}-${c}`}
      label={b.label ?? b.vocalization ?? ''}
      group={`grid-r${r}`}
      groupOrder={300 + r}
      order={c}
      bg={comfortColour(b.background_color)}
      onActivate={() => {
        // Return to the overview first; opening a sub-board resets it anyway.
        p.onDone?.();
        pressBoardButton(board, b);
      }}
      className={labelSize(b.label ?? b.vocalization ?? '', !!p.big)}
      badge={
        // On the generated "My voice" board every button is the person's voice, so the badge would only cover the words.
        hasAuthenticClip(board, b) && !board.ext_ttg_generated ? (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-ink" title={t('Authentic clip')}>
            {t('● my voice')}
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
  // Long single words (Absaugen, Repositionner) cannot wrap, so they count too.
  const word = Math.max(...label.split(/[\s-]+/).map((w) => w.length));
  if (label.length > 28 || word > 10) return big ? 'text-[clamp(1.1rem,2.2vw,2.2rem)]' : 'text-[clamp(0.8rem,1.3vw,1.3rem)]';
  if (label.length > 14 || word > 7) return big ? 'text-[clamp(1.25rem,2.6vw,2.6rem)]' : 'text-[clamp(0.9rem,1.6vw,1.6rem)]';
  return big ? 'text-[clamp(1.4rem,3vw,3rem)]' : 'text-[clamp(1rem,2vw,1.9rem)]';
}
