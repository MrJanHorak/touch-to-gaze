import { UtteranceBar } from './UtteranceBar';
import { PredictionStrip } from './PredictionStrip';
import { PhraseGrid } from './PhraseGrid';
import { SideControls } from './SideControls';
import { goSend } from '../state/send';
import { useApp } from '../state/store';
import { ErrorBoundary } from './ErrorBoundary';
import { MediaView } from './MediaView';
import { KeyboardArea } from './keyboards/KeyboardArea';

/**
 * The single invariant layout. Region positions never change between input
 * modes; only the keyboard region swaps its *contents* to suit the precision
 * of the active input.
 *
 *  ┌──────────── message + speak ────────────┐┌ pause ┐
 *  ├──────────── predictions ────────────────┤│       │
 *  ├──── phrase board (.obf) ──┬─ keyboard ──┤├ setts ┤
 *  └───────────────────────────┴─────────────┘└───────┘
 */
export function Workspace() {
  const media = useApp((s) => s.send.open && s.send.view === 'media' && !s.editor);
  return (
    <div className="flex h-dvh w-screen gap-2 p-2">
      <main className="grid min-h-0 min-w-0 flex-1 grid-rows-[13vh_11vh_minmax(0,1fr)] gap-2">
        <UtteranceBar />
        {media ? (
          <ErrorBoundary onError={() => goSend('inbox')}>
            <MediaView />
          </ErrorBoundary>
        ) : (
          <>
            <PredictionStrip />
            <div className="grid min-h-0 grid-cols-2 gap-3">
              <PhraseGrid />
              <KeyboardArea />
            </div>
          </>
        )}
      </main>
      <SideControls />
    </div>
  );
}
