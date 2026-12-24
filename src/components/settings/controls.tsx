import { t } from '../../i18n';
import type { ReactNode } from 'react';
import { Tile } from '../Tile';

/*
 * Settings controls are built only from big Tiles: no sliders, dropdowns or
 * text fields, so there are no touch-only traps for switch or gaze users.
 */

export function Row({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <div className="flex items-baseline gap-3 px-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <span className="text-sm text-muted">{hint}</span>}
      </div>
      <div className="flex min-h-[9vh] gap-2">{children}</div>
    </div>
  );
}

interface StepperProps {
  id: string;
  label: string;
  value: number;
  display: ReactNode;
  min: number;
  max: number;
  step: number;
  groupOrder: number;
  onChange: (v: number) => void;
}

export function Stepper(p: StepperProps) {
  const clamp = (v: number) => Math.min(p.max, Math.max(p.min, Math.round(v / p.step) * p.step));
  return (
    <>
      <Tile
        id={`${p.id}-dec`}
        label={t('Decrease {0}', p.label)}
        scope="settings"
        group={p.id}
        groupOrder={p.groupOrder}
        order={0}
        disabled={p.value <= p.min}
        preview={t('less')}
        onActivate={() => p.onChange(clamp(p.value - p.step))}
        className="w-28 text-4xl"
      >
        −
      </Tile>
      <div className="flex min-w-40 flex-1 items-center justify-center rounded-2xl bg-panel text-2xl" aria-live="polite">
        {p.display}
      </div>
      <Tile
        id={`${p.id}-inc`}
        label={t('Increase {0}', p.label)}
        scope="settings"
        group={p.id}
        groupOrder={p.groupOrder}
        order={1}
        disabled={p.value >= p.max}
        preview={t('more')}
        onActivate={() => p.onChange(clamp(p.value + p.step))}
        className="w-28 text-4xl"
      >
        +
      </Tile>
    </>
  );
}

interface ChoiceProps<T extends string | number> {
  id: string;
  options: { value: T; label: string; disabled?: boolean }[];
  value: T;
  groupOrder: number;
  onChange: (v: T) => void;
}

export function Choice<T extends string | number>(p: ChoiceProps<T>) {
  return (
    <>
      {p.options.map((o, i) => (
        <Tile
          key={String(o.value)}
          id={`${p.id}-${o.value}`}
          label={o.label}
          scope="settings"
          group={p.id}
          groupOrder={p.groupOrder}
          order={i}
          disabled={o.disabled}
          selected={o.value === p.value}
          preview={o.label}
          onActivate={() => p.onChange(o.value)}
          className="flex-1 text-xl"
        />
      ))}
    </>
  );
}

export function Toggle(p: { id: string; label: string; value: boolean; groupOrder: number; onChange: (v: boolean) => void }) {
  return (
    <Tile
      id={p.id}
      label={`${p.label}: ${p.value ? t('on') : t('off')}`}
      scope="settings"
      group={p.id}
      groupOrder={p.groupOrder}
      selected={p.value}
      preview={p.value ? t('off') : t('on')}
      onActivate={() => p.onChange(!p.value)}
      className="flex-1 text-xl"
    >
      <span className="pointer-events-none">
        {p.label}: <b>{p.value ? t('On') : t('Off')}</b>
      </span>
    </Tile>
  );
}
