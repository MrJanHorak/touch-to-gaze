import { t } from './i18n';
import { Fragment, useEffect, useState } from 'react';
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

/** Storage can be held by an older copy of the app in another tab; say so instead of waiting silently. */
function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 px-8 text-center text-2xl text-muted" role="status">
      <p>{t('Loading…')}</p>
      {slow && <p>{t('If the app is open in another tab or window, please close that one.')}</p>}
    </div>
  );
}

function Screens() {
  const ready = useApp((s) => s.settingsLoaded);
  const language = useApp((s) => `${s.settings.locale}|${s.settings.gender}`);
  if (!ready) return <Loading />;
  return (
    // A new language draws every screen again.
    <Fragment key={language}>
      <header className="sr-only">
        <h1>Touch to Gaze</h1>
      </header>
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
    </Fragment>
  );
}
