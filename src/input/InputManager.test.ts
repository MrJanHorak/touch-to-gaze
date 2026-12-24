import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { voice } from '../voice/VoiceManager';
import { getApp } from '../state/store';
import { DEFAULT_SETTINGS, type Settings } from '../types/settings';
import type { InputContext } from '../types/input';
import { InputManager } from './InputManager';
import type { TargetScope } from './targets';

/*
 * The one place that decides whether something is selected, for every input mode.
 * Two tiles side by side, 200 px wide with a 40 px gap.
 */
let m: InputManager;
let stop: () => void;
let ctx: InputContext;
let now = 0;
const fired: string[] = [];

function tile(id: string, left: number, o: { scope?: TargetScope; dwellMs?: number; rest?: boolean } = {}): () => void {
  const el = document.createElement('div');
  const rect = { left, top: 100, right: left + 200, bottom: 300, width: 200, height: 200, x: left, y: 100 } as DOMRect;
  el.getBoundingClientRect = () => rect;
  document.body.append(el);
  const off = m.registry.register({ id, el, scope: o.scope ?? 'main', group: 'g', groupOrder: 1, order: left, label: id, dwellMs: o.dwellMs, onActivate: () => fired.push(id) });
  return () => {
    off();
    el.remove();
  };
}
/** Rest the pointer on a spot for a while, at 50 points a second. */
function look(x: number, ms: number, more: { y?: number; confidence?: number } = {}): void {
  for (const end = now + ms; now < end; now += 20) ctx.emitPoint({ x, y: more.y ?? 200, confidence: more.confidence ?? 1, timestamp: now } as never);
}
const use = (s: Partial<Settings>) => getApp().updateSettings(s);

beforeEach(() => {
  vi.useFakeTimers();
  fired.length = 0;
  now = 1000;
  document.elementFromPoint = () => document.body;
  m = new InputManager();
  ctx = (m as unknown as { ctx: InputContext }).ctx;
  getApp().set({ settings: { ...DEFAULT_SETTINGS, inputMode: 'precision-dwell', dwellMs: 500, auditoryFeedback: false }, focusId: null, gazeAccuracyPx: null });
  stop = m.init();
  tile('a', 100);
  tile('b', 340);
});
afterEach(() => {
  use({ inputMode: 'touch' });
  stop();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('selecting by looking', () => {
  it('needs the full time, and selects once however long the look goes on', () => {
    look(200, 400);
    expect(fired).toEqual([]);
    look(200, 5000);
    expect(fired).toEqual(['a']);
  });

  it('passing over a tile selects nothing', () => {
    for (let i = 0; i < 10; i++) {
      look(200, 200);
      look(440, 200);
    }
    expect(fired).toEqual([]);
  });

  it('what opens in the same place is not selected until the look has moved away', () => {
    // As on screen: the tile is replaced by a menu, right where the person is looking.
    const close = tile('open', 580);
    m.registry.get('open')!.onActivate = () => {
      fired.push('open');
      close();
      tile('menu', 580);
    };
    look(680, 5000);
    expect(fired).toEqual(['open']);
    look(440, 100);
    look(680, 600);
    expect(fired).toEqual(['open', 'menu']);
  });

  it('after a tap or click the same holds', () => {
    m.activate('a', 'click');
    look(200, 3000);
    expect(fired).toEqual(['a']);
  });

  it('rest areas never select anything, even right beside a tile', () => {
    const rest = document.createElement('div');
    rest.dataset.rest = '';
    document.elementFromPoint = () => rest;
    look(200, 5000);
    expect(fired).toEqual([]);
  });

  it('a doubtful point (eyes half closed) does not count', () => {
    look(200, 5000, { confidence: 0.2 });
    expect(fired).toEqual([]);
  });

  it('a slower tile keeps its own time', () => {
    tile('wake', 580, { dwellMs: 1500 });
    look(680, 1300);
    expect(fired).toEqual([]);
    look(680, 400);
    expect(fired).toEqual(['wake']);
  });

  it('touch mode ignores where the pointer rests', () => {
    use({ inputMode: 'touch' });
    look(200, 5000);
    expect(fired).toEqual([]);
  });

  it('webcam gaze forgives a near miss by the measured accuracy; an eye tracker does not', () => {
    look(70, 1000); // 30 px left of tile a
    expect(fired).toEqual([]);
    use({ inputMode: 'webcam-gaze' });
    getApp().set({ gazeAccuracyPx: 80 }); // snaps up to 40 px
    look(70, 1000);
    expect(fired).toEqual(['a']);
    fired.length = 0;
    look(900, 100);
    getApp().set({ gazeAccuracyPx: 40 }); // a better calibration: up to 20 px
    look(70, 1000);
    expect(fired).toEqual([]);
  });
});

describe('the one gate for every way of selecting', () => {
  it('only the top layer can be selected: nothing speaks while paused', () => {
    tile('confirm', 580, { scope: 'snooze' });
    m.registry.pushScope('snooze');
    look(200, 2000);
    for (const how of ['click', 'dwell', 'switch'] as const) m.activate('a', how);
    expect(fired).toEqual([]);
    m.activate('confirm', 'switch');
    m.registry.popScope('snooze');
    m.activate('a', 'switch');
    expect(fired).toEqual(['confirm', 'a']);
  });

  it('a tile that has gone cannot be selected', () => {
    tile('gone', 580)();
    m.activate('gone', 'click');
    expect(fired).toEqual([]);
  });

  it('reads tiles out only if the person wants that', () => {
    const preview = vi.spyOn(voice, 'preview').mockReturnValue();
    m.registry.get('a')!.preview = 'A';
    m.activate('a', 'switch');
    expect(preview).not.toHaveBeenCalled();
    use({ auditoryFeedback: true });
    m.activate('a', 'switch');
    expect(preview).toHaveBeenCalledWith('A');
    preview.mockRestore();
  });
});

describe('one switch', () => {
  it('waits for the first press, then goes round: row, then tile', () => {
    use({ inputMode: 'switch', switchCount: 1, scanIntervalMs: 1000 });
    vi.advanceTimersByTime(5000);
    expect(fired).toEqual([]);
    ctx.scanSelect(); // start, or choose the only row
    for (let i = 0; i < 6 && !fired.length; i++) {
      if (getApp().scanLevel === 'items' && getApp().scanIds[0] === 'b') ctx.scanSelect();
      else if (getApp().scanLevel !== 'items') ctx.scanSelect();
      else vi.advanceTimersByTime(1000);
    }
    expect(fired).toEqual(['b']);
  });

  it('leaving switch mode stops the scan at once', () => {
    use({ inputMode: 'switch', switchCount: 1, scanIntervalMs: 1000 });
    ctx.scanSelect();
    use({ inputMode: 'touch' });
    vi.advanceTimersByTime(5000);
    expect(getApp().scanIds).toEqual([]);
  });
});
