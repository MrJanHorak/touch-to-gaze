import { useApp } from './state/store';
import { Workspace } from './components/Workspace';
import { SnoozeOverlay } from './components/SnoozeOverlay';
import { SettingsDrawer } from './components/settings/SettingsDrawer';
import { PointerOverlay } from './components/PointerOverlay';
import { GeometryOverlay } from './components/GeometryOverlay';
import { Notice } from './components/Notice';
import { GazeCalibration } from './components/GazeCalibration';
import { MessageBankScreen } from './components/MessageBankScreen';
import { VoiceStudio } from './components/VoiceStudio';

export default function App() {
  const ready = useApp((s) => s.settingsLoaded);
  if (!ready) return <div className="flex h-dvh items-center justify-center text-2xl text-muted">Loading…</div>;
  return (
    <>
      <Workspace />
      <SettingsDrawer />
      <SnoozeOverlay />
      <GeometryOverlay />
      <PointerOverlay />
      <MessageBankScreen />
      <VoiceStudio />
      <GazeCalibration />
      <Notice />
    </>
  );
}
