import { describe, expect, it } from 'vitest';
import { Scanner } from './scanner';

const groups = [['a1', 'a2', 'a3'], ['b1'], ['c1', 'c2']];

describe('Scanner (row-then-column)', () => {
  it('first select starts scanning on the first group', () => {
    const s = new Scanner();
    s.setGroups(groups);
    expect(s.view().highlighted).toEqual([]);
    expect(s.select()).toBeNull();
    expect(s.view()).toEqual({ level: 'groups', highlighted: ['a1', 'a2', 'a3'] });
  });

  it('steps groups, enters a group, selects an item', () => {
    const s = new Scanner();
    s.setGroups(groups);
    s.select(); // start on group a
    s.step(); // b
    s.step(); // c
    expect(s.view().highlighted).toEqual(['c1', 'c2']);
    expect(s.select()).toBeNull(); // enter c
    expect(s.view()).toEqual({ level: 'items', highlighted: ['c1'] });
    s.step();
    expect(s.select()).toBe('c2');
    expect(s.view().level).toBe('groups');
  });

  it('activates single-item groups directly', () => {
    const s = new Scanner();
    s.setGroups(groups);
    s.select();
    s.step();
    expect(s.select()).toBe('b1');
  });

  it('backs out of a group after the configured number of loops', () => {
    const s = new Scanner(1);
    s.setGroups(groups);
    s.select();
    s.select(); // enter a
    s.step(); // a2
    s.step(); // a3
    s.step(); // wrap → back out
    expect(s.view()).toEqual({ level: 'groups', highlighted: ['a1', 'a2', 'a3'] });
  });

  it('wraps around groups and ignores empty ones', () => {
    const s = new Scanner();
    s.setGroups([['x'], [], ['y']]);
    s.select();
    s.step();
    s.step();
    expect(s.view().highlighted).toEqual(['x']);
  });

  it('keeps position when groups are re-supplied unchanged', () => {
    const s = new Scanner();
    s.setGroups(groups);
    s.select();
    s.step();
    s.setGroups(groups.map((g) => [...g]));
    expect(s.view().highlighted).toEqual(['b1']);
  });
});
