import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { requiresCoarseKeyboard } from '../input/geometry';
import { useApp } from '../state/store';
import { Tile } from './Tile';

export interface MenuItem {
  id: string;
  label: string;
  sub?: string;
  bg?: string;
  disabled?: boolean;
  selected?: boolean;
  act: () => void;
}

/**
 * A menu in the keyboard's place: eight tiles at a time, or four large ones for webcam
 * gaze, with More for the rest. `place` names the menu; a new one starts at its first page.
 * An item with an empty id leaves its place empty.
 */
export function TileMenu(p: { name: string; prefix: string; place: string; items: MenuItem[] }) {
  const coarse = requiresCoarseKeyboard(useApp((s) => s.settings.inputMode));
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [p.place]);

  const size = coarse ? 4 : 8;
  const paged = p.items.length > size;
  const per = paged ? size - 1 : size;
  const pages = Math.max(1, Math.ceil(p.items.length / per));
  const at = Math.min(page, pages - 1);
  const shown = p.items.slice(at * per, at * per + per);
  // More keeps the last place on every page, so it can be selected again without looking for it.
  if (paged) shown.push(...Array<MenuItem>(per - shown.length).fill({ id: '', label: '', act: () => {} }), { id: 'more', label: at < pages - 1 ? t('More ▸') : t('◂ First page'), sub: t('{0} of {1}', at + 1, pages), act: () => setPage(at < pages - 1 ? at + 1 : 0) });

  return (
    <div role="group" aria-label={p.name} className={`grid h-full min-h-0 grid-cols-2 gap-3 ${coarse ? 'grid-rows-2' : 'grid-rows-4'}`}>
      {shown.map((it, i) =>
        it.id ? (
          <Tile
            key={it.id}
            id={`${p.prefix}-${it.id}`}
            label={it.sub ? `${it.label}, ${it.sub}` : it.label}
            group={`${p.prefix}-r${Math.floor(i / 2)}`}
            groupOrder={400 + Math.floor(i / 2)}
            order={i % 2}
            preview={it.label}
            disabled={it.disabled}
            selected={it.selected}
            bg={it.bg}
            onActivate={it.act}
            className="text-[clamp(1rem,1.7vw,1.6rem)]"
          >
            <span className="pointer-events-none flex min-w-0 flex-col items-center px-1">
              <span className="line-clamp-2">{it.label}</span>
              {it.sub && <span className="line-clamp-1 text-sm font-normal text-muted">{it.sub}</span>}
            </span>
          </Tile>
        ) : (
          <div key={`empty-${i}`} aria-hidden />
        ),
      )}
    </div>
  );
}
