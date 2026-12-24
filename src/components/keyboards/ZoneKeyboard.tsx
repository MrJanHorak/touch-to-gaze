import { t } from '../../i18n';
import { useApp } from '../../state/store';
import { getContent } from '../../i18n/content';
import { typeText } from '../../state/actions';
import { Tile } from '../Tile';

/**
 * Directional zone keyboard (Look-to-Speak style) for the coarsest gaze.
 * 4, 6 or 8 oversized zones around a central rest area that is never a target,
 * so the user can look at the middle of the screen without selecting anything.
 * Letters are frequency-ordered and split hierarchically until one remains.
 */

/** 3×3 cell indexes used for each zone count (4 = centre is rest). */
const POSITIONS: Record<4 | 6 | 8, number[]> = {
  4: [1, 3, 5, 7],
  6: [0, 3, 6, 2, 5, 8],
  8: [0, 1, 2, 3, 5, 6, 7, 8],
};

/** Split `s` into at most `k` contiguous, near-equal chunks. */
export function splitGroups(s: string, k: number): string[] {
  const n = Math.min(k, s.length);
  const out: string[] = [];
  let i = 0;
  for (let g = 0; g < n; g++) {
    const size = Math.ceil((s.length - i) / (n - g));
    out.push(s.slice(i, i + size));
    i += size;
  }
  return out;
}

export function ZoneKeyboard() {
  const zoneCount = useApp((s) => s.settings.zoneCount);
  const node = useApp((s) => s.keyboardGroup);
  const set = useApp((s) => s.set);
  const ZONE_LETTERS = getContent().keyboard.zones;
  const current = node && ZONE_LETTERS.includes(node) ? node : ZONE_LETTERS;
  const atRoot = current === ZONE_LETTERS;
  const children = splitGroups(current, zoneCount - 1);

  type Z = { id: string; label: string; content: string; act: () => void; preview: string; big?: boolean };
  const zones: Z[] = children.map((g, i) =>
    g.length === 1
      ? {
          id: `zone-${i}`,
          label: g,
          content: g,
          preview: g,
          big: true,
          act: () => {
            typeText(g);
            set({ keyboardGroup: null });
          },
        }
      : { id: `zone-${i}`, label: t('Letters {0}', g), content: g.split('').join(' '), preview: g.slice(0, 3), act: () => set({ keyboardGroup: g }) },
  );
  zones.push(
    atRoot
      ? { id: 'zone-last', label: t('Space'), content: t('space'), preview: 'space', act: () => typeText(' ') }
      : { id: 'zone-last', label: t('Back'), content: t('◀ back'), preview: 'back', act: () => set({ keyboardGroup: null }) },
  );

  const positions = POSITIONS[zoneCount];
  const restCells = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => !positions.includes(c));
  const unused = positions.slice(zones.length - 1, -1);
  return (
    <section aria-label={t('Gaze zones')} className="grid min-h-0 grid-cols-3 grid-rows-3 gap-3">
      {zones.map((z, i) => {
        // Space / Back always sit in the last zone so their position never changes.
        const isLast = i === zones.length - 1;
        const cell = (isLast ? positions[positions.length - 1] : positions[i]) ?? 4;
        return (
          <Tile
            key={z.id}
            id={z.id}
            label={z.label}
            group={`zones-r${Math.floor(cell / 3)}`}
            groupOrder={400 + Math.floor(cell / 3)}
            order={cell % 3}
            preview={z.preview}
            onActivate={z.act}
            style={{ gridRow: Math.floor(cell / 3) + 1, gridColumn: (cell % 3) + 1 }}
            className={z.big ? 'text-[clamp(2rem,5vw,4.5rem)] uppercase' : 'text-[clamp(1rem,2vw,1.8rem)] uppercase tracking-widest'}
          >
            <span className="pointer-events-none">{z.content}</span>
          </Tile>
        );
      })}
      {restCells.map((c) => (
        <div
          key={`rest-${c}`}
          aria-hidden
          data-rest
          style={{ gridRow: Math.floor(c / 3) + 1, gridColumn: (c % 3) + 1 }}
          className="flex items-center justify-center rounded-2xl border border-dashed border-tile-hi text-center text-sm text-muted"
        >
          {c === 4 ? (atRoot ? t('rest here') : current.split('').join(' ').toUpperCase()) : ''}
        </div>
      ))}
      {unused.map((c) => (
        <div key={`empty-${c}`} aria-hidden data-rest style={{ gridRow: Math.floor(c / 3) + 1, gridColumn: (c % 3) + 1 }} />
      ))}
    </section>
  );
}
