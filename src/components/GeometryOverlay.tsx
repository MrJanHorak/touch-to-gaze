import { t } from '../i18n';
import { useEffect, useState } from 'react';
import { input } from '../input/InputManager';
import { useApp } from '../state/store';
import { MODE_ERROR_DEG, minTargetPx } from '../input/geometry';

interface Box {
  id: string;
  r: DOMRect;
  ok: boolean;
}

/** Developer overlay: outlines targets that are too small for the current input's precision. */
export function GeometryOverlay() {
  const s = useApp((st) => st.settings);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const deg = s.inputMode === 'webcam-gaze' ? s.simulatedErrorDeg : MODE_ERROR_DEG[s.inputMode];
  const min = minTargetPx(s.inputMode, s.viewingDistanceCm, s.pxPerCm, deg);

  useEffect(() => {
    if (!s.showTargetGeometry) return;
    const tick = () =>
      setBoxes(
        input.registry.live().map((t) => {
          const r = t.el.getBoundingClientRect();
          return { id: t.id, r, ok: Math.min(r.width, r.height) >= min };
        }),
      );
    tick();
    const iv = setInterval(tick, 500);
    return () => clearInterval(iv);
  }, [s.showTargetGeometry, min]);

  if (!s.showTargetGeometry) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[45]">
      {boxes.map((b) => (
        <div
          key={b.id}
          className={`absolute rounded-2xl border-2 ${b.ok ? 'border-accent/60' : 'border-danger'}`}
          style={{ left: b.r.left, top: b.r.top, width: b.r.width, height: b.r.height }}
        >
          {!b.ok && (
            <span className="absolute bottom-0.5 left-1 rounded bg-danger px-1 text-[10px] text-ink">
              {(b.r.width / s.pxPerCm).toFixed(1)}×{(b.r.height / s.pxPerCm).toFixed(1)} cm
            </span>
          )}
        </div>
      ))}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded bg-panel px-3 py-1 text-xs text-muted">
        {t('Smallest target: {0} cm ({1}° at {2} cm)', (min / s.pxPerCm).toFixed(1), deg, s.viewingDistanceCm)}
      </div>
    </div>
  );
}
