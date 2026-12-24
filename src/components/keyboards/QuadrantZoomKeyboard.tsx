import { t } from '../../i18n';
import { useApp } from '../../state/store';
import { getContent } from '../../i18n/content';
import { typeText } from '../../state/actions';
import { Tile } from '../Tile';

/**
 * Two-step keyboard for coarse webcam gaze (~3–4° error).
 * Step 1: dwell on one of four large letter quadrants.
 * Step 2: that quadrant expands to fill the keyboard area as a 3×3 grid.
 */

export function QuadrantZoomKeyboard() {
  const group = useApp((s) => s.keyboardGroup);
  const set = useApp((s) => s.set);
  const QUADRANTS = getContent().keyboard.quadrants;
  const expanded = group !== null && QUADRANTS.includes(group) ? group : null;

  if (expanded === null) {
    return (
      <section aria-label={t('Letter groups')} className="grid min-h-0 grid-cols-2 grid-rows-2 gap-3">
        {QUADRANTS.map((q, i) => (
          <Tile
            key={q}
            id={`quad-${i}`}
            label={t('Letters {0}', q.split('').join(' '))}
            group={`quad-r${Math.floor(i / 2)}`}
            groupOrder={400 + Math.floor(i / 2)}
            order={i % 2}
            preview={t('{0} to {1}', q[0], q[q.length - 1])}
            onActivate={() => set({ keyboardGroup: q })}
            className="text-[clamp(1.4rem,3vw,3rem)] uppercase tracking-[0.25em]"
          >
            <span className="pointer-events-none">{q.split('').join(' ')}</span>
          </Tile>
        ))}
      </section>
    );
  }

  const cells: { id: string; label: string; content: string; act: () => void; preview: string }[] = [
    ...[...expanded].map((ch) => ({
      id: `zoom-${ch}`,
      label: ch,
      content: ch,
      preview: ch,
      act: () => {
        typeText(ch);
        set({ keyboardGroup: null });
      },
    })),
    {
      id: 'zoom-space',
      label: t('Space'),
      content: t('space'),
      preview: 'space',
      act: () => {
        typeText(' ');
        set({ keyboardGroup: null });
      },
    },
    { id: 'zoom-back', label: t('Back to letter groups'), content: t('◀ back'), preview: 'back', act: () => set({ keyboardGroup: null }) },
  ];
  return (
    <section aria-label={t('Letters')} className="grid min-h-0 grid-cols-3 grid-rows-3 gap-3">
      {cells.map((c, i) => (
        <Tile
          key={c.id}
          id={c.id}
          label={c.label}
          group={`zoom-r${Math.floor(i / 3)}`}
          groupOrder={400 + Math.floor(i / 3)}
          order={i % 3}
          preview={c.preview}
          onActivate={c.act}
          className={`${c.content.length === 1 ? 'text-[clamp(2rem,5vw,4.5rem)] uppercase' : 'text-2xl'}`}
        >
          {c.content}
        </Tile>
      ))}
    </section>
  );
}
