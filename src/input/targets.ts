/**
 * Registry of everything selectable. Tiles register themselves with a scope
 * (main / settings / snooze / calibration) and a scan group. Only the top scope is live, so
 * modals and the snooze state work identically for touch, switch, head and gaze.
 */
/** 'calibration' sits above everything while gaze calibration runs, so nothing underneath can fire. */
export type TargetScope = 'main' | 'settings' | 'snooze' | 'calibration' | 'bank' | 'voice';

export interface Target {
  id: string;
  el: HTMLElement;
  scope: TargetScope;
  /** Scan group key, e.g. "grid-r2". */
  group: string;
  /** Lower = scanned earlier. */
  groupOrder: number;
  /** Position within the group (falls back to on-screen x/y). */
  order?: number;
  label: string;
  disabled?: boolean;
  /** Custom dwell duration (e.g. deliberate wake hold). */
  dwellMs?: number;
  /** Short text spoken as auditory selection feedback (letters, words, menu items). */
  preview?: string;
  onActivate: () => void;
}

export class TargetRegistry {
  private targets = new Map<string, Target>();
  private scopes: TargetScope[] = ['main'];
  private listeners = new Set<() => void>();
  private version = 0;

  register(t: Target): () => void {
    this.targets.set(t.id, t);
    this.changed();
    return () => {
      if (this.targets.get(t.id) === t) {
        this.targets.delete(t.id);
        this.changed();
      }
    };
  }

  get(id: string): Target | undefined {
    return this.targets.get(id);
  }

  pushScope(s: TargetScope): void {
    if (this.activeScope() !== s) this.scopes.push(s);
    this.changed();
  }

  popScope(s: TargetScope): void {
    const i = this.scopes.lastIndexOf(s);
    if (i > 0) this.scopes.splice(i, 1);
    this.changed();
  }

  activeScope(): TargetScope {
    return this.scopes[this.scopes.length - 1] ?? 'main';
  }

  live(): Target[] {
    const scope = this.activeScope();
    return [...this.targets.values()].filter((t) => t.scope === scope && !t.disabled && t.el.isConnected);
  }

  isLive(id: string): boolean {
    const t = this.targets.get(id);
    return !!t && t.scope === this.activeScope() && !t.disabled && t.el.isConnected;
  }

  /**
   * Find the live target under a point. If none is directly under it, snap to the
   * nearest target whose edge is within `snapPx` ("snap to item").
   */
  hitTest(x: number, y: number, snapPx = 0): Target | null {
    let best: Target | null = null;
    let bestDist = Infinity;
    for (const t of this.live()) {
      const r = t.el.getBoundingClientRect();
      const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      const d = Math.hypot(dx, dy);
      if (d === 0) return t;
      if (d <= snapPx && d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    return best;
  }

  /** Live targets grouped for row/column scanning, in scan order. */
  scanGroups(): string[][] {
    const groups = new Map<string, { order: number; items: { t: Target; r: DOMRect }[] }>();
    for (const t of this.live()) {
      const g = groups.get(t.group) ?? { order: t.groupOrder, items: [] };
      g.items.push({ t, r: t.el.getBoundingClientRect() });
      groups.set(t.group, g);
    }
    return [...groups.values()]
      .sort((a, b) => a.order - b.order)
      .map((g) =>
        g.items
          .sort((a, b) => (a.t.order ?? 0) - (b.t.order ?? 0) || a.r.top - b.r.top || a.r.left - b.r.left)
          .map((i) => i.t.id),
      );
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getVersion(): number {
    return this.version;
  }

  private changed(): void {
    this.version++;
    for (const fn of this.listeners) fn();
  }
}
