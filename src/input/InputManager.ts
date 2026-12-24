import { msg } from '../i18n';
import type { ActivationSource, InputContext, InputDriver, InputMode, ScreenPoint } from '../types/input';
import type { Settings } from '../types/settings';
import { getApp, useApp } from '../state/store';
import { softClick } from '../audio/feedback';
import { voice } from '../voice/VoiceManager';
import { DwellController } from './dwell';
import { insideWithMargin, stickyMargin } from './smoothing';
import { Scanner } from './scanner';
import { TargetRegistry } from './targets';
import { gazeSnapPx, minTargetPx, usesDwell } from './geometry';
import { TouchDriver } from './drivers/TouchDriver';
import { PointerDwellDriver } from './drivers/PointerDwellDriver';
import { SimulatedGazeDriver } from './drivers/SimulatedGazeDriver';
import { SwitchDriver } from './drivers/SwitchDriver';
import { HeadPoseDriver } from './drivers/HeadPoseDriver';
import { GazeDriver } from './drivers/GazeDriver';

type PointerListener = (p: ScreenPoint | null) => void;

/**
 * The single hub between input drivers and the UI.
 *
 * Drivers only report *intent* (a point, a switch press). The manager resolves
 * that to a registered target, runs dwell or scanning, and passes every
 * activation through one gate (scope + snooze), so the same layout and the
 * same safety rules apply to every access method.
 */
export class InputManager {
  readonly registry = new TargetRegistry();
  private dwell = new DwellController({ dwellMs: 500, graceMs: 250 });
  private scanner = new Scanner();
  private driver: InputDriver | null = null;
  private scanTimer: ReturnType<typeof setInterval> | null = null;
  private scanActive = false;
  private pointerListeners = new Set<PointerListener>();
  private driverKey = '';
  /** Area of the last selection; dwell is suppressed until the pointer leaves it. */
  private exitRect: DOMRect | null = null;

  constructor() {
    this.dwell.durationFor = (id) => this.registry.get(id)?.dwellMs ?? getApp().settings.dwellMs;
    this.registry.subscribe(() => this.refreshScanGroups());
  }

  /** Start listening to settings; call once at boot. */
  init(): () => void {
    this.applySettings(getApp().settings);
    return useApp.subscribe((s, prev) => {
      if (s.settings !== prev.settings) this.applySettings(s.settings);
    });
  }

  private ctx: InputContext = {
    emitPoint: (p) => this.onPoint(p),
    scanStep: () => this.onScanStep(),
    scanSelect: () => this.onScanSelect(),
    getSettings: () => getApp().settings,
    setStatus: (status) => {
      if (getApp().driverStatus !== status) getApp().set({ driverStatus: status });
    },
    requestPause: () => this.hooks.pause?.(),
    requestCalibration: (kind) => this.hooks.calibrate?.(kind),
  };

  /** App behaviour drivers may ask for; wired in boot.ts so drivers never import UI actions. */
  hooks: { pause?: () => void; calibrate?: (kind: 'full' | 'check') => void } = {};

  private applySettings(s: Settings): void {
    this.dwell.config.dwellMs = s.dwellMs;
    this.scanner.loops = s.scanLoops;
    // Restart the driver only when something it depends on changed.
    const key = [s.inputMode, s.cameraConsent, s.simulateGazeError, s.simulatedErrorDeg, s.viewingDistanceCm, s.pxPerCm].join('|');
    if (key !== this.driverKey) {
      this.driverKey = key;
      this.setDriver(this.createDriver(s));
    }
    this.configureScanTimer(s);
  }

  private createDriver(s: Settings): InputDriver {
    const mode: InputMode = s.inputMode;
    switch (mode) {
      case 'touch':
        return new TouchDriver();
      case 'switch':
        return new SwitchDriver();
      case 'precision-dwell':
        return new PointerDwellDriver(mode, msg('Dwell with your eye tracker or pointer'));
      case 'head':
        return new HeadPoseDriver();
      case 'webcam-gaze':
        // Developer: the mouse with simulated webcam error, for testing layouts without a camera.
        return s.simulateGazeError
          ? new SimulatedGazeDriver(mode, s.simulatedErrorDeg, s.viewingDistanceCm, s.pxPerCm)
          : new GazeDriver();
    }
  }

  private setDriver(d: InputDriver): void {
    this.driver?.stop();
    this.dwell.reset();
    this.exitRect = null;
    this.scanner.reset();
    this.scanActive = false;
    getApp().set({ focusId: null, focusProgress: 0, scanIds: [], pointer: null });
    this.driver = d;
    void d.start(this.ctx);
    getApp().set({ driverStatus: d.status });
  }

  /* ───────────── activation gate ───────────── */

  activate(id: string, source: ActivationSource): void {
    const t = this.registry.get(id);
    // Only targets in the live scope can fire: this is what makes snooze and
    // modal settings safe for every input method.
    if (!t || !this.registry.isLive(id)) return;
    const s = getApp().settings;
    if (s.auditoryFeedback) {
      softClick(s.volume);
      if (t.preview) voice.preview(t.preview);
    }
    if (source === 'click') this.dwell.lock(id);
    // Whatever renders here next (e.g. a zoomed keyboard group) must not be
    // selected just because the user is still looking at the same spot.
    if (source !== 'switch') this.exitRect = t.el.getBoundingClientRect();
    // A dwell selection tells a gaze driver roughly where the user was really looking.
    if (source === 'dwell' && this.exitRect) this.driver?.noteSelection?.(this.exitRect);
    t.onActivate();
  }

  /* ───────────── pointer / dwell ───────────── */

  onPointer(fn: PointerListener): () => void {
    this.pointerListeners.add(fn);
    return () => this.pointerListeners.delete(fn);
  }

  private onPoint(p: ScreenPoint | null): void {
    for (const fn of this.pointerListeners) fn(p);
    const s = getApp().settings;
    if (!usesDwell(s.inputMode)) return;
    const now = p?.timestamp ?? performance.now();
    let hitId: string | null = null;
    if (p && this.exitRect) {
      const r = this.exitRect;
      if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) p = null;
      else this.exitRect = null;
    }
    if (p && (p.confidence ?? 1) > 0.3) {
      // Snap radius: half the minimum target size for this mode's precision.
      // Looking at a rest area (message text, zone centre) never selects anything.
      const under = typeof document !== 'undefined' ? document.elementFromPoint(p.x, p.y) : null;
      if (!under?.closest('[data-rest]')) {
        // Sticky targets: a small wobble past the edge of the tile being dwelled on keeps it.
        const cur = getApp().focusId;
        const curEl = cur && this.registry.isLive(cur) ? this.registry.get(cur)?.el : undefined;
        const r = curEl?.getBoundingClientRect();
        if (cur && r && insideWithMargin(r, p.x, p.y, stickyMargin(r.width, r.height))) {
          hitId = cur;
        } else {
          // Snap-to-item: forgive misses up to half the tracker's error.
          const snap = s.inputMode === 'webcam-gaze' ? gazeSnapPx(minTargetPx('webcam-gaze', s.viewingDistanceCm, s.pxPerCm, s.simulatedErrorDeg), s.simulateGazeError ? null : getApp().gazeAccuracyPx) : 8;
          hitId = this.registry.hitTest(p.x, p.y, snap)?.id ?? null;
        }
      }
    }
    const r = this.dwell.update(hitId, now);
    const st = getApp();
    const progress = Math.round(r.progress * 50) / 50; // throttle store churn
    if (st.focusId !== r.targetId || st.focusProgress !== progress) {
      st.set({ focusId: r.targetId, focusProgress: progress });
    }
    if (r.fired) this.activate(r.fired, 'dwell');
  }

  /* ───────────── switch scanning ───────────── */

  private refreshScanGroups(): void {
    if (getApp().settings.inputMode !== 'switch') return;
    this.scanner.setGroups(this.registry.scanGroups());
    this.publishScan();
  }

  private publishScan(): void {
    const v = this.scanner.view();
    getApp().set({ scanIds: v.highlighted, scanLevel: v.level });
  }

  private onScanStep(): void {
    this.scanner.setGroups(this.registry.scanGroups());
    this.scanner.step();
    this.publishScan();
  }

  private onScanSelect(): void {
    this.scanner.setGroups(this.registry.scanGroups());
    const id = this.scanner.select();
    this.scanActive = true;
    this.publishScan();
    if (id) {
      this.activate(id, 'switch');
      // Let React re-render (e.g. a keyboard group expanding) before re-scanning.
      setTimeout(() => this.refreshScanGroups(), 0);
    }
    this.configureScanTimer(getApp().settings);
  }

  private configureScanTimer(s: Settings): void {
    const want = s.inputMode === 'switch' && s.switchCount === 1 && this.scanActive;
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
    if (want) {
      this.scanTimer = setInterval(() => {
        this.scanner.setGroups(this.registry.scanGroups());
        this.scanner.step();
        this.publishScan();
      }, s.scanIntervalMs);
    }
  }
}

export const input = new InputManager();
