import { useApp } from './state/store';
import { closeBrokenScreen } from './state/recovery';
import { Workspace } from './components/Workspace';
import { SnoozeOverlay } from './components/SnoozeOverlay';
import { SettingsDrawer } from './components/settings/SettingsDrawer';
import { PointerOverlay } from './components/PointerOverlay';
import { GeometryOverlay } from './components/GeometryOverlay';
import { Notice } from './components/Notice';
import { GazeCalibration } from './components/GazeCalibration';
import { MessageBankScreen } from './components/MessageBankScreen';
import { VoiceStudio } from './components/VoiceStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SafeBoard } from './components/SafeBoard';
import { LastResort } from './components/LastResort';

/** Each part has its own boundary, so one failing screen never takes speech away (D-025). */
export default function App() {
  return (
    <ErrorBoundary fallback={() => <LastResort />}>
      <Screens />
    </ErrorBoundary>
  );
}

function Screens() {
  const ready = useApp((s) => s.settingsLoaded);
  if (!ready) return <div className="flex h-dvh items-center justify-center text-2xl text-muted">Loading…</div>;
  return (
    <>
      <ErrorBoundary fallback={(retry) => <SafeBoard onRetry={retry} />}>
        <Workspace />
      </ErrorBoundary>
      <ErrorBoundary onError={() => closeBrokenScreen('settings')}>
        <SettingsDrawer />
      </ErrorBoundary>
      <ErrorBoundary onError={() => closeBrokenScreen('snooze')}>
        <SnoozeOverlay />
      </ErrorBoundary>
      <ErrorBoundary>
        <GeometryOverlay />
      </ErrorBoundary>
      <ErrorBoundary>
        <PointerOverlay />
      </ErrorBoundary>
      <ErrorBoundary onError={() => closeBrokenScreen('bank')}>
        <MessageBankScreen />
      </ErrorBoundary>
      <ErrorBoundary onError={() => closeBrokenScreen('voice')}>
        <VoiceStudio />
      </ErrorBoundary>
      <ErrorBoundary onError={() => closeBrokenScreen('calibration')}>
        <GazeCalibration />
      </ErrorBoundary>
      <ErrorBoundary>
        <Notice />
      </ErrorBoundary>
    </>
  );
}
