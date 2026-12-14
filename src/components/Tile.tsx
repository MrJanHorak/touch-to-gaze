import type { CSSProperties, ReactNode } from 'react';
import { input } from '../input/InputManager';
import { getApp } from '../state/store';
import type { TargetScope } from '../input/targets';
import { useTarget } from './useTarget';

export interface TileProps {
  id: string;
  label: string;
  children?: ReactNode;
  onActivate: () => void;
  group: string;
  groupOrder: number;
  order?: number;
  scope?: TargetScope;
  disabled?: boolean;
  dwellMs?: number;
  preview?: string;
  selected?: boolean;
  badge?: ReactNode;
  className?: string;
  style?: CSSProperties;
  bg?: string;
}

/**
 * The one selectable primitive. Works identically for tap, dwell and scanning:
 * a dwell ring traces the border, scanning draws a thick amber outline.
 */
export function Tile(p: TileProps) {
  const { ref, progress, focused, scanned, scanLevel } = useTarget<HTMLButtonElement>({
    id: p.id,
    scope: p.scope ?? 'main',
    group: p.group,
    groupOrder: p.groupOrder,
    order: p.order,
    disabled: p.disabled,
    dwellMs: p.dwellMs,
    label: p.label,
    preview: p.preview,
    onActivate: p.onActivate,
  });

  const onClick = () => {
    const s = getApp().settings;
    if (s.inputMode === 'switch' && s.mouseAsSwitch) return; // the switch driver owns clicks
    input.activate(p.id, 'click');
  };

  const scanItem = scanned && scanLevel === 'items';
  return (
    <button
      ref={ref}
      type="button"
      aria-label={p.label}
      aria-pressed={p.selected}
      disabled={p.disabled}
      onClick={onClick}
      data-target-id={p.id}
      style={{ ...(p.bg ? { backgroundColor: p.bg } : null), ...p.style }}
      className={[
        'relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-2xl px-2 text-center font-semibold leading-tight',
        'outline-none focus-visible:ring-4 focus-visible:ring-accent',
        p.bg ? '' : p.selected ? 'bg-accent/25' : 'bg-tile',
        p.selected ? 'ring-4 ring-accent' : '',
        focused && !p.disabled ? 'brightness-125' : '',
        scanned ? (scanItem ? 'ring-8 ring-scan z-10' : 'ring-4 ring-scan') : '',
        p.disabled ? 'opacity-35' : 'active:brightness-125',
        p.className ?? '',
      ].join(' ')}
    >
      {p.children ?? <span className="pointer-events-none">{p.label}</span>}
      {p.badge && <span className="pointer-events-none absolute right-1.5 top-1.5">{p.badge}</span>}
      {progress > 0 && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx="16"
            pathLength={1}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={12}
            strokeDasharray={1}
            strokeDashoffset={1 - progress}
            className="dwell-rect"
          />
        </svg>
      )}
    </button>
  );
}
