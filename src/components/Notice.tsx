import { useEffect } from 'react';
import { useApp } from '../state/store';

export function Notice() {
  const notice = useApp((s) => s.notice);
  const set = useApp((s) => s.set);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => set({ notice: null }), 5000);
    return () => clearTimeout(t);
  }, [notice, set]);
  if (!notice) return null;
  return (
    <div role="status" className="pointer-events-none fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-tile-hi px-5 py-3 text-lg shadow-lg">
      {notice}
    </div>
  );
}
