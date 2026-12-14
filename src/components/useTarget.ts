import { useLayoutEffect, useRef } from 'react';
import { input } from '../input/InputManager';
import { useApp } from '../state/store';
import type { Target } from '../input/targets';

export type TargetOptions = Omit<Target, 'el'>;

/** Register an element as a selectable target for every input mode. */
export function useTarget<E extends HTMLElement>(opts: TargetOptions) {
  const ref = useRef<E | null>(null);
  const latest = useRef(opts);
  latest.current = opts;

  const { id, scope, group, groupOrder, order, disabled, dwellMs, label, preview } = opts;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return input.registry.register({
      id,
      el,
      scope,
      group,
      groupOrder,
      order,
      disabled,
      dwellMs,
      label,
      preview,
      onActivate: () => latest.current.onActivate(),
    });
  }, [id, scope, group, groupOrder, order, disabled, dwellMs, label, preview]);

  const progress = useApp((s) => (s.focusId === id ? s.focusProgress : 0));
  const focused = useApp((s) => s.focusId === id);
  const scanned = useApp((s) => s.scanIds.includes(id));
  const scanLevel = useApp((s) => s.scanLevel);
  return { ref, progress, focused, scanned, scanLevel };
}
