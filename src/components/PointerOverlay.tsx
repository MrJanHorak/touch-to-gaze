import { useEffect, useRef } from 'react';
import { input } from '../input/InputManager';
import { useApp } from '../state/store';
import { errorRadiusCm, usesDwell } from '../input/geometry';

/** Shows where the tracker thinks the user is looking, plus the simulated error radius. */
export function PointerOverlay() {
  const mode = useApp((s) => s.settings.inputMode);
  const show = useApp((s) => s.settings.showPointer);
  const sim = useApp((s) => s.settings.simulateGazeError && s.settings.inputMode === 'webcam-gaze');
  const radius = useApp((s) => errorRadiusCm(s.settings.simulatedErrorDeg, s.settings.viewingDistanceCm) * s.settings.pxPerCm);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const visible = show && usesDwell(mode);

  useEffect(() => {
    if (!visible) return;
    return input.onPointer((p) => {
      for (const el of [dot.current, ring.current]) {
        if (!el) continue;
        el.style.opacity = p ? '1' : '0';
        if (p) el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      }
    });
  }, [visible]);

  if (!visible) return null;
  return (
    <>
      {sim && (
        <div
          ref={ring}
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-50 rounded-full border-2 border-dashed border-scan/50"
          style={{ width: radius * 2, height: radius * 2, opacity: 0 }}
        />
      )}
      <div
        ref={dot}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-50 h-6 w-6 rounded-full border-2 border-accent bg-accent/30"
        style={{ opacity: 0 }}
      />
    </>
  );
}
