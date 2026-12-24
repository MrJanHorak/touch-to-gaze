import { expect } from 'vitest';
import { Scanner } from '../input/scanner';
import { input } from '../input/InputManager';

/*
 * R-12: nothing may be reachable only by touch or mouse. Every enabled control must be a
 * registered target (so dwell can select it) and must be reachable with one switch.
 */

const INTERACTIVE = 'button, a[href], select, textarea, input, summary, [contenteditable], [role="button"], [role="slider"], [tabindex]';

/** Everything a single switch can reach: walk the real scanner through every group and item. */
export function reachableBySwitch(): Set<string> {
  const groups = input.registry.scanGroups();
  const found = new Set<string>();
  groups.forEach((g, gi) =>
    g.forEach((_, ii) => {
      const s = new Scanner(2);
      s.setGroups(groups);
      for (let i = 0; i <= gi; i++) s.step();
      let id = s.select(); // enters the group, or picks its only item
      if (id === null) {
        for (let i = 0; i < ii; i++) s.step();
        id = s.select();
      }
      if (id) found.add(id);
    }),
  );
  return found;
}

export function expectNoTraps(el: HTMLElement): void {
  const reachable = reachableBySwitch();
  const controls = [...el.querySelectorAll<HTMLElement>(INTERACTIVE)].filter(
    // A hidden file picker is opened by its own Tile.
    (c) => !c.matches('input[type="file"].hidden') && !c.matches(':disabled'),
  );
  expect(controls.length).toBeGreaterThan(0);
  for (const c of controls) {
    const id = c.dataset.targetId;
    expect(id, `not a Tile, so touch-only: ${c.outerHTML.slice(0, 120)}`).toBeTruthy();
    expect(input.registry.isLive(id!), `${id} cannot be selected by dwell`).toBe(true);
    expect(reachable.has(id!), `${id} cannot be reached by switch`).toBe(true);
    expect(c.getAttribute('aria-label'), `${id} has no name`).toBeTruthy();
  }
}
