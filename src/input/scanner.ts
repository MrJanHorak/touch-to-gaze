/**
 * Row-then-column switch scanning (pure, unit tested).
 * Level "groups": highlight whole groups (rows). Select → enter group.
 * Level "items": highlight items in the group. Select → activate item.
 * Auto-scan backs out to groups after `loops` unanswered passes through a group.
 * Single-item groups are activated directly on group select.
 */
export interface ScanView {
  level: 'groups' | 'items';
  highlighted: string[];
}

export class Scanner {
  private groups: string[][] = [];
  private level: 'groups' | 'items' = 'groups';
  private groupIdx = -1;
  private itemIdx = -1;
  private itemPasses = 0;

  constructor(public loops = 2) {}

  setGroups(groups: string[][]): void {
    const nonEmpty = groups.filter((g) => g.length > 0);
    const sameShape =
      nonEmpty.length === this.groups.length && nonEmpty.every((g, i) => g.join('|') === this.groups[i]?.join('|'));
    this.groups = nonEmpty;
    if (!sameShape) this.reset();
  }

  reset(): void {
    this.level = 'groups';
    this.groupIdx = -1;
    this.itemIdx = -1;
    this.itemPasses = 0;
  }

  view(): ScanView {
    if (this.level === 'groups') {
      return { level: 'groups', highlighted: this.groups[this.groupIdx] ?? [] };
    }
    const id = this.groups[this.groupIdx]?.[this.itemIdx];
    return { level: 'items', highlighted: id ? [id] : [] };
  }

  step(): ScanView {
    if (this.groups.length === 0) return this.view();
    if (this.level === 'groups') {
      this.groupIdx = (this.groupIdx + 1) % this.groups.length;
    } else {
      const g = this.groups[this.groupIdx] ?? [];
      this.itemIdx += 1;
      if (this.itemIdx >= g.length) {
        this.itemIdx = 0;
        this.itemPasses += 1;
        if (this.itemPasses >= this.loops) {
          // Nothing chosen: back out to group level on the same group.
          this.level = 'groups';
          this.itemPasses = 0;
          this.itemIdx = -1;
        }
      }
    }
    return this.view();
  }

  /** Returns the id to activate, if any. */
  select(): string | null {
    if (this.groups.length === 0) return null;
    if (this.level === 'groups') {
      if (this.groupIdx < 0) {
        this.groupIdx = 0; // first press starts scanning
        return null;
      }
      const g = this.groups[this.groupIdx] ?? [];
      if (g.length === 1) {
        const id = g[0] ?? null;
        this.reset();
        return id;
      }
      this.level = 'items';
      this.itemIdx = 0;
      this.itemPasses = 0;
      return null;
    }
    const id = this.groups[this.groupIdx]?.[this.itemIdx] ?? null;
    this.reset();
    return id;
  }
}
