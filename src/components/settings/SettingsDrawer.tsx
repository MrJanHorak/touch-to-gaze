import { useEffect, useMemo, useState } from 'react';
import { useApp, type SettingsSection } from '../../state/store';
import { addGazePosition, calibrateGaze, openMessageBank, closeSettings, forgetGazePosition, nameGazePosition, selectGazePosition, recentreHead, setCameraConsent, setInputMode, switchRootBoard } from '../../state/actions';
import { INPUT_MODES, INPUT_MODE_LABELS } from '../../types/input';
import { DWELL_MAX_MS, DWELL_MIN_MS, HEAD_RANGE_MAX_DEG, HEAD_RANGE_MIN_DEG, LEGACY_WISH_LABELS } from '../../types/settings';
import { WebSpeechEngine } from '../../voice/engines/WebSpeechEngine';
import { voice } from '../../voice/VoiceManager';
import { SPEED_MESSAGES, bankSpeechMs, chooseVoiceEngine, openVoiceStudio, pickOfflineVoice, prepareOfflineVoice, removePersonalVoice, testVoiceSpeed } from '../../state/voiceActions';
import { forgetSpokenMessages, wipePersonalData } from '../../state/privacyActions';
import { startEditing } from '../../state/boardEditor';
import { PERSONAL_VOICE_ID } from '../../voice/engines/PocketEngine';
import { REFERENCE_MIN_MS } from '../../voice/offlineVoiceModel';
import { POSITION_NAMES } from '../../vision/gazeProfiles';
import { isMyVoiceBoard } from '../../messageBank/myVoiceBoard';
import { Tile } from '../Tile';
import { BackupRows } from './BackupRows';
import { Choice, Row, Stepper, Toggle } from './controls';

const SECTIONS: { id: SettingsSection; label: string; gazeOnly?: boolean }[] = [
  { id: 'input', label: 'Input' },
  { id: 'positions', label: 'Positions', gazeOnly: true },
  { id: 'timing', label: 'Timing' },
  { id: 'voice', label: 'Voice' },
  { id: 'boards', label: 'Boards & backup' },
  { id: 'developer', label: 'Developer' },
  { id: 'privacy', label: 'Privacy' },
];

export function SettingsDrawer() {
  const open = useApp((s) => s.settingsOpen);
  const section = useApp((s) => s.settingsSection);
  const set = useApp((s) => s.set);
  const gaze = useApp((s) => s.settings.inputMode === 'webcam-gaze');
  if (!open) return null;
  const sections = SECTIONS.filter((s) => gaze || !s.gazeOnly);
  const current = section === 'home' || !sections.some((s) => s.id === section) ? 'input' : section;

  return (
    <div className="fixed inset-0 z-30 flex flex-col gap-3 bg-ink p-2" role="dialog" aria-modal="true" aria-label="Settings">
      <nav className="flex h-[12vh] min-h-20 gap-2" aria-label="Settings sections">
        {sections.map((s, i) => (
          <Tile
            key={s.id}
            id={`set-nav-${s.id}`}
            label={s.label}
            scope="settings"
            group="set-nav"
            groupOrder={10}
            order={i}
            selected={current === s.id}
            preview={s.label}
            onActivate={() => set({ settingsSection: s.id })}
            className="flex-1 text-xl"
          />
        ))}
        <Tile id="set-close" label="Close settings" scope="settings" group="set-close" groupOrder={5} preview="close" onActivate={closeSettings} className="w-[15vw] min-w-40 text-xl" bg="#2b4a3c">
          ✕ Close
        </Tile>
      </nav>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-1">
        {current === 'input' && <InputSection />}
        {current === 'positions' && <PositionsSection />}
        {current === 'timing' && <TimingSection />}
        {current === 'voice' && <VoiceSection />}
        {current === 'boards' && <BoardsSection />}
        {current === 'developer' && <DeveloperSection />}
        {current === 'privacy' && <PrivacySection />}
      </div>
    </div>
  );
}

function InputSection() {
  const s = useApp((st) => st.settings);
  const update = useApp((st) => st.updateSettings);
  const accuracy = useApp((st) => st.gazeAccuracyPx);
  const positionName = useApp((st) => st.gazeProfiles.find((p) => p.id === st.gazeProfileId)?.name);
  const usesCamera = s.inputMode === 'head' || s.inputMode === 'webcam-gaze';
  // Only the rows for the chosen method are shown, so every row stays large enough to hit.
  return (
    <>
      <Row title="Input method" hint="The board layout stays the same in every mode">
        <Choice id="mode" groupOrder={20} value={s.inputMode} onChange={setInputMode} options={INPUT_MODES.map((m) => ({ value: m, label: INPUT_MODE_LABELS[m] }))} />
      </Row>
      {s.inputMode === 'switch' && (
        <>
          <Row title="Switches" hint="1 = auto-scan, 2 = Space steps / Enter selects">
            <Choice id="switches" groupOrder={21} value={s.switchCount} onChange={(v) => update({ switchCount: v })} options={[{ value: 1, label: '1 switch' }, { value: 2, label: '2 switches' }]} />
            <Toggle id="mouse-switch" label="Click = switch" groupOrder={21} value={s.mouseAsSwitch} onChange={(v) => update({ mouseAsSwitch: v })} />
          </Row>
          <Row title="Scan speed">
            <Stepper id="scan" label="scan speed" groupOrder={22} value={s.scanIntervalMs} display={`${(s.scanIntervalMs / 1000).toFixed(1)} s per step`} min={500} max={4000} step={100} onChange={(v) => update({ scanIntervalMs: v })} />
          </Row>
        </>
      )}
      {usesCamera && (
        <Row title="Camera" hint="Video is processed on this device only and never recorded or sent. Gaze calibration is saved here so you don’t repeat it.">
          <Toggle id="camera-consent" label="Allow camera" groupOrder={21} value={s.cameraConsent} onChange={setCameraConsent} />
          {s.inputMode === 'webcam-gaze' && (
            <Tile id="gaze-calibrate" label="Calibrate gaze" scope="settings" group="gaze-calibrate" groupOrder={21} preview="calibrate" disabled={!s.cameraConsent} onActivate={calibrateGaze} className="flex-1 text-xl">
              <span className="pointer-events-none flex flex-col items-center">
                <span>◎ Calibrate gaze</span>
                <span className="text-sm font-normal text-muted">
                  {accuracy !== null ? `${positionName ?? 'Last'}: about ${(accuracy / s.pxPerCm).toFixed(1)} cm off` : 'Not calibrated yet'}
                </span>
              </span>
            </Tile>
          )}
          {s.inputMode === 'head' && (
            <Tile id="head-centre" label="Centre head pointer" scope="settings" group="head-centre" groupOrder={21} preview="centre" disabled={!s.cameraConsent} onActivate={recentreHead} className="flex-1 text-xl">
              ◎ Centre head pointer
            </Tile>
          )}
        </Row>
      )}
      {s.inputMode === 'head' && (
        <Row title="Head movement" hint="How far to turn your head to reach the edge of the screen">
          <Stepper id="head-range" label="head movement" groupOrder={22} value={s.headRangeDeg} display={`${s.headRangeDeg}° to the edge`} min={HEAD_RANGE_MIN_DEG} max={HEAD_RANGE_MAX_DEG} step={1} onChange={(v) => update({ headRangeDeg: v })} />
          <Toggle id="head-flip" label="Flip left/right" groupOrder={22} value={s.headInvertX} onChange={(v) => update({ headInvertX: v })} />
        </Row>
      )}
      {s.inputMode === 'head' && (
        <Row title="Steadiness" hint="Steadier: less wobble while you hold still, a little slower to follow">
          <Choice id="head-steady" groupOrder={23} value={s.headSteadiness} onChange={(v) => update({ headSteadiness: v })} options={[{ value: 'light', label: 'Light' }, { value: 'medium', label: 'Medium' }, { value: 'strong', label: 'Strong' }]} />
        </Row>
      )}
      {(s.inputMode === 'head' || s.inputMode === 'precision-dwell') && (
        <Row title="Keyboard" hint="Larger keys take two steps: pick a group of letters, then the letter">
          <Choice id="pointer-kb" groupOrder={24} value={s.pointerKeyboard} onChange={(v) => update({ pointerKeyboard: v })} options={[{ value: 'qwerty', label: 'Compact keyboard' }, { value: 'quadrant', label: 'Larger keys' }, { value: 'zones', label: 'Largest keys' }]} />
        </Row>
      )}
      {s.inputMode === 'webcam-gaze' && (
        <Row title="Calibration and lost tracking" hint="Fewer dots is quicker. Pause after this long without seeing your eyes.">
          <Choice id="calib-points" groupOrder={22} value={s.gazeCalibrationPoints} onChange={(v) => update({ gazeCalibrationPoints: v })} options={[{ value: 5, label: '5 dots' }, { value: 9, label: '9 dots' }]} />
          <Stepper id="gaze-autopause" label="pause after" groupOrder={22} value={s.gazeAutoPauseSec} display={s.gazeAutoPauseSec === 0 ? 'Never pause' : `Pause after ${s.gazeAutoPauseSec} s`} min={0} max={60} step={5} onChange={(v) => update({ gazeAutoPauseSec: v })} />
        </Row>
      )}
      {s.inputMode === 'webcam-gaze' && (
        <Row title="Webcam-gaze keyboard">
          <Choice id="gazekb" groupOrder={23} value={s.gazeKeyboard} onChange={(v) => update({ gazeKeyboard: v })} options={[{ value: 'quadrant', label: 'Quadrant zoom' }, { value: 'zones', label: 'Look zones' }]} />
          <Choice id="zones" groupOrder={23} value={s.zoneCount} onChange={(v) => update({ zoneCount: v })} options={[{ value: 4, label: '4 zones' }, { value: 6, label: '6 zones' }, { value: 8, label: '8 zones' }]} />
        </Row>
      )}
    </>
  );
}

/**
 * Saved gaze calibrations per position (D-014). Everything is a Tile: names are
 * picked from a short list, so nobody has to type.
 */
function PositionsSection() {
  const profiles = useApp((st) => st.gazeProfiles);
  const activeId = useApp((st) => st.gazeProfileId);
  const pxPerCm = useApp((st) => st.settings.pxPerCm);
  const consent = useApp((st) => st.settings.cameraConsent);
  const [confirmForget, setConfirmForget] = useState(false);
  const active = profiles.find((p) => p.id === activeId);
  const cm = (px: number | null) => (px === null ? '' : `about ${(px / pxPerCm).toFixed(1)} cm off`);

  return (
    <>
      <div className="max-w-4xl px-1 text-lg text-muted">
        Calibrate once for each place you use this: wheelchair, bed, recliner. At start-up one dot is enough to pick the right one.
      </div>
      <Row title="Saved positions" hint={profiles.length ? 'Choose to use it now' : 'None yet: calibration starts when your face is found'}>
        {profiles.map((p, i) => (
          <Tile
            key={p.id}
            id={`pos-${p.id}`}
            label={`Use position ${p.name}`}
            scope="settings"
            group="pos-list"
            groupOrder={20}
            order={i}
            selected={p.id === activeId}
            preview={p.name}
            onActivate={() => selectGazePosition(p.id)}
            className="flex-1 text-xl"
          >
            <span className="pointer-events-none flex flex-col items-center">
              <span>{p.name}</span>
              <span className="text-sm font-normal text-muted">{cm(p.errorPx)}</span>
            </span>
          </Tile>
        ))}
        {profiles.length === 0 && <div className="flex-1 rounded-2xl bg-panel/50" />}
      </Row>
      {active && (
        <Row title={`Name for “${active.name}”`}>
          <Choice
            id="pos-name"
            groupOrder={21}
            value={active.name}
            onChange={(name: string) => nameGazePosition(active.id, name)}
            options={POSITION_NAMES.map((n) => ({ value: n as string, label: n }))}
          />
        </Row>
      )}
      <Row title="Calibrate">
        <Tile id="pos-recal" label="Recalibrate this position" scope="settings" group="pos-act" groupOrder={22} order={0} preview="recalibrate" disabled={!consent} onActivate={calibrateGaze} className="flex-1 text-xl">
          ◎ {active ? `Recalibrate “${active.name}”` : 'Calibrate'}
        </Tile>
        <Tile id="pos-add" label="Add a new position" scope="settings" group="pos-act" groupOrder={22} order={1} preview="new position" disabled={!consent} onActivate={addGazePosition} className="flex-1 text-xl">
          ＋ New position
        </Tile>
        {/* Forget needs a confirm, placed away from where the user is looking (R-08). */}
        <Tile
          id={confirmForget ? 'pos-forget-cancel' : 'pos-forget'}
          label={confirmForget ? 'Cancel' : 'Forget this position'}
          scope="settings"
          group="pos-act"
          groupOrder={22}
          order={2}
          disabled={!active}
          onActivate={() => setConfirmForget(!confirmForget)}
          className="flex-1 text-xl"
          bg={confirmForget ? undefined : '#5a2a2a'}
        >
          {confirmForget ? 'Cancel' : 'Forget this position…'}
        </Tile>
      </Row>
      {confirmForget && active && (
        <Row title="">
          <Tile
            id="pos-forget-confirm"
            label={`Yes, forget ${active.name}`}
            scope="settings"
            group="pos-forget-confirm"
            groupOrder={23}
            onActivate={() => {
              forgetGazePosition(active.id);
              setConfirmForget(false);
            }}
            className="w-1/3 text-xl"
            bg="#7a2e2e"
          >
            Yes, forget “{active.name}”
          </Tile>
        </Row>
      )}
    </>
  );
}

function TimingSection() {
  const s = useApp((st) => st.settings);
  const update = useApp((st) => st.updateSettings);
  return (
    <>
      <Row title="Dwell time" hint="How long to look at a tile to select it">
        <Stepper id="dwell" label="dwell time" groupOrder={20} value={s.dwellMs} display={`${s.dwellMs} ms`} min={DWELL_MIN_MS} max={DWELL_MAX_MS} step={100} onChange={(v) => update({ dwellMs: v })} />
      </Row>
      <Row title="Wake hold" hint="Deliberate hold needed to leave Pause">
        <Stepper id="wake" label="wake hold" groupOrder={21} value={s.wakeHoldMs} display={`${(s.wakeHoldMs / 1000).toFixed(2)} s`} min={1000} max={4000} step={250} onChange={(v) => update({ wakeHoldMs: v })} />
      </Row>
      <Row title="Typing help" hint="Fixes obvious slips (a neighbouring key, a doubled letter) when a word is finished. Backspace straight after undoes it and keeps your word.">
        <Toggle id="auto-correct" label="Auto-correct" groupOrder={22} value={s.autoCorrect} onChange={(v) => update({ autoCorrect: v })} />
      </Row>
      <Row title="Selection feedback" hint="Soft click + quiet spoken preview, so you look away to check less">
        <Toggle id="audio-fb" label="Auditory feedback" groupOrder={22} value={s.auditoryFeedback} onChange={(v) => update({ auditoryFeedback: v })} />
      </Row>
    </>
  );
}

function VoiceSection() {
  const s = useApp((st) => st.settings);
  const banked = useApp((st) => st.bankClips.length);
  const update = useApp((st) => st.updateSettings);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => WebSpeechEngine.voices());
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const on = () => setVoices(WebSpeechEngine.voices());
    window.speechSynthesis.addEventListener('voiceschanged', on);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', on);
  }, []);
  const idx = Math.max(0, voices.findIndex((v) => v.voiceURI === s.webVoiceURI));
  const currentVoice = voices[idx];
  const pick = (i: number) => {
    const v = voices[(i + voices.length) % voices.length];
    if (v) update({ webVoiceURI: v.voiceURI });
  };

  return (
    <>
      <Row title="Voice engine" hint="If a voice can't speak, the device voice takes over at once">
        <Choice
          id="engine"
          groupOrder={20}
          value={s.voiceEngine}
          onChange={chooseVoiceEngine}
          options={[
            { value: 'webspeech', label: 'Device voice' },
            { value: 'local-wasm', label: 'Offline voice' },
            { value: 'elevenlabs-byok', label: 'ElevenLabs (own key)', disabled: true },
          ]}
        />
      </Row>
      {s.voiceEngine === 'local-wasm' ? (
        <OfflineVoiceRows />
      ) : (
      <Row title="Device voice" hint={`${voices.length} available`}>
        <Tile id="voice-prev" label="Previous voice" scope="settings" group="voice-pick" groupOrder={21} order={0} disabled={voices.length < 2} onActivate={() => pick(idx - 1)} className="w-28 text-3xl">
          ◀
        </Tile>
        <div className="flex min-w-0 flex-1 items-center justify-center truncate rounded-2xl bg-panel px-3 text-xl">{currentVoice ? `${currentVoice.name} (${currentVoice.lang})` : 'Default voice'}</div>
        <Tile id="voice-next" label="Next voice" scope="settings" group="voice-pick" groupOrder={21} order={1} disabled={voices.length < 2} onActivate={() => pick(idx + 1)} className="w-28 text-3xl">
          ▶
        </Tile>
        <Tile id="voice-test" label="Test voice" scope="settings" group="voice-pick" groupOrder={21} order={2} onActivate={() => void voice.say('Hello, this is my voice.')} className="w-40 text-xl">
          🔊 Test
        </Tile>
      </Row>
      )}
      <Row title="Message bank" hint="Record phrases in your own voice while you can. They play instead of the device voice.">
        <Tile id="bank-open" label={`Record messages, ${banked} saved`} scope="settings" group="bank-open" groupOrder={22} onActivate={openMessageBank} className="flex-1 text-xl">
          <span className="pointer-events-none flex flex-col items-center">
            <span>🎙 Record messages in my voice</span>
            <span className="text-sm font-normal text-muted">{banked ? `${banked} saved` : 'A few phrases a day'}</span>
          </span>
        </Tile>
      </Row>
      <Row title="Volume">
        <Stepper id="volume" label="volume" groupOrder={23} value={s.volume} display={`${Math.round(s.volume * 100)}%`} min={0.1} max={1} step={0.1} onChange={(v) => update({ volume: v })} />
      </Row>
      <Row title="Speaking rate" hint={s.voiceEngine === 'local-wasm' ? 'Device voice only: the offline voice speaks at its natural pace' : undefined}>
        <Stepper id="rate" label="speaking rate" groupOrder={24} value={s.rate} display={`${s.rate.toFixed(1)}×`} min={0.5} max={2} step={0.1} onChange={(v) => update({ rate: v })} />
      </Row>
    </>
  );
}

const OFFLINE_STATUS: Record<string, string> = {
  unchecked: 'Checking…',
  'not-installed': 'Not installed on this computer',
  idle: 'Not loaded yet',
  loading: 'Getting ready…',
  ready: 'Ready, works offline',
  error: 'Could not start',
};

/** Offline voice (Pocket TTS): get it ready, pick a voice, and make the person's own voice on this device. */
function OfflineVoiceRows() {
  const ov = useApp((st) => st.offlineVoice);
  const prepared = useApp((st) => st.prepared);
  const chosen = useApp((st) => st.settings.offlineVoiceName);
  const bankClips = useApp((st) => st.bankClips);
  const bankMs = useMemo(() => bankSpeechMs(bankClips), [bankClips]);
  const [removeArmed, setRemoveArmed] = useState(false);
  const current = ov.voices.find((v) => v.id === (chosen ?? (ov.personalReady ? PERSONAL_VOICE_ID : ''))) ?? ov.voices.find((v) => !v.personal);
  const mb = ov.bytes ? ` (about ${Math.round(ov.bytes / 1e6)} MB, once)` : '';
  const status = ov.status === 'loading' && ov.progress !== null ? `Getting ready… ${Math.round(ov.progress * 100)}%` : (OFFLINE_STATUS[ov.status] ?? ov.status);
  const canPrepare = ov.status === 'idle' || ov.status === 'error';
  const usable = ov.status !== 'not-installed' && ov.status !== 'unchecked';
  const enough = bankMs >= REFERENCE_MIN_MS;

  return (
    <>
      <Row
        title="Offline voice"
        hint={
          ov.status === 'not-installed'
            ? 'A helper runs `npm run voice-model` once on the computer that serves the app'
            : ov.status === 'ready' && prepared.total > 0
              ? `Works without internet. ${prepared.done} of ${prepared.total} common phrases prepared in this voice${prepared.active ? ' (continues while the app is idle)' : ', so they play instantly'}.`
              : `Speaks without internet${mb}. The device voice speaks until it is ready.`
        }
      >
        <Tile id="offline-prepare" label={canPrepare ? 'Get offline voice ready' : status} scope="settings" group="offline-voice" groupOrder={21} order={0} disabled={!canPrepare} onActivate={() => void prepareOfflineVoice()} className="w-56 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>{canPrepare ? (ov.status === 'error' ? '↻ Try again' : '⬇ Get ready') : status}</span>
            {canPrepare && <span className="text-sm font-normal text-muted">{status}</span>}
          </span>
        </Tile>
        <Tile id="offline-prev" label="Previous offline voice" scope="settings" group="offline-voice" groupOrder={21} order={1} disabled={ov.voices.length < 2} onActivate={() => pickOfflineVoice(-1)} className="w-24 text-3xl">
          ◀
        </Tile>
        <div className="flex min-w-0 flex-1 items-center justify-center truncate rounded-2xl bg-panel px-3 text-xl">{current ? current.label : '—'}</div>
        <Tile id="offline-next" label="Next offline voice" scope="settings" group="offline-voice" groupOrder={21} order={2} disabled={ov.voices.length < 2} onActivate={() => pickOfflineVoice(1)} className="w-24 text-3xl">
          ▶
        </Tile>
        <Tile id="offline-test" label="Test voice" scope="settings" group="offline-voice" groupOrder={21} order={3} disabled={ov.status !== 'ready'} onActivate={() => void voice.say('Hello, this is my voice. I am glad you are here.')} className="w-32 text-xl">
          🔊 Test
        </Tile>
      </Row>
      <Row title="My voice" hint={`Made on this device from a few seconds of their speech; nothing is uploaded. Only with the person's consent. Step by step: listen and compare before keeping it.`}>
        <Tile id="voice-studio" label={ov.personalReady ? 'Change my voice' : 'Make my voice'} scope="settings" group="my-voice" groupOrder={22} order={0} disabled={!usable || ov.personalBusy} onActivate={() => openVoiceStudio()} className="flex-1 text-xl">
          <span className="pointer-events-none flex flex-col items-center">
            <span>🎙 {ov.personalReady ? 'Change my voice' : 'Make my voice'} ▸</span>
            <span className="text-sm font-normal text-muted">{ov.personalBusy ? 'Making your voice…' : enough ? 'From recordings, a short reading, or an old video' : 'Read a short passage, or use an old video'}</span>
          </span>
        </Tile>
        {ov.personalReady && (
          <>
            {/* Cancel takes the arming tile's place; the destructive confirm sits elsewhere (D-004). */}
            <Tile id={removeArmed ? 'voice-remove-cancel' : 'voice-remove'} label={removeArmed ? 'Keep my voice' : 'Remove my voice'} scope="settings" group="my-voice" groupOrder={22} order={2} onActivate={() => setRemoveArmed(!removeArmed)} className="w-48 text-lg">
              {removeArmed ? 'Keep it' : '🗑 Remove…'}
            </Tile>
            {removeArmed && (
              <Tile id="voice-remove-confirm" label="Yes, remove my voice" scope="settings" group="my-voice" groupOrder={22} order={3} onActivate={() => { setRemoveArmed(false); void removePersonalVoice(); }} className="w-48 text-lg" bg="#7a2e2e">
                Yes, remove
              </Tile>
            )}
          </>
        )}
      </Row>
    </>
  );
}

function BoardsSection() {
  const boards = useApp((s) => s.boards);
  const root = useApp((s) => s.settings.rootBoardId);
  const choices = Object.values(boards).filter((b) => !isMyVoiceBoard(b.id));
  return (
    <>
      <Row title="Home board" hint="“My voice” is always on the side">
        {choices.length <= 4 ? (
          <Choice id="board" groupOrder={20} value={root} onChange={(id) => { switchRootBoard(id); closeSettings(); }} options={choices.map((b) => ({ value: b.id, label: b.name ?? b.id }))} />
        ) : (
          // Too many to fit as large tiles: chosen in the editor's paged list instead.
          <div className="flex min-w-0 flex-1 items-center rounded-2xl bg-panel px-4 text-xl">{boards[root]?.name ?? root}</div>
        )}
      </Row>
      <Row title="Edit boards" hint="Change words, add phrases and recordings, make new boards, share them. Every change can be undone.">
        <Tile id="edit-boards" label="Edit boards" scope="settings" group="edit-boards" groupOrder={20.5} onActivate={startEditing} className="flex-1 text-xl">
          ✎ Edit boards ▸
        </Tile>
      </Row>
      <BackupRows />
    </>
  );
}

function DeveloperSection() {
  const s = useApp((st) => st.settings);
  const update = useApp((st) => st.updateSettings);
  return (
    <>
      <Row title="Simulate gaze error" hint="Adds webcam-like error to the mouse in Webcam gaze mode">
        <Toggle id="sim" label={`Simulate gaze error (±${s.simulatedErrorDeg}° at ${s.viewingDistanceCm} cm)`} groupOrder={20} value={s.simulateGazeError} onChange={(v) => update({ simulateGazeError: v, ...(v ? { inputMode: 'webcam-gaze' as const } : {}) })} />
      </Row>
      <Row title="Error size">
        <Stepper id="sim-deg" label="error angle" groupOrder={21} value={s.simulatedErrorDeg} display={`±${s.simulatedErrorDeg.toFixed(1)}°`} min={0.5} max={6} step={0.5} onChange={(v) => update({ simulatedErrorDeg: v })} />
      </Row>
      <Row title="Viewing distance">
        <Stepper id="dist" label="viewing distance" groupOrder={22} value={s.viewingDistanceCm} display={`${s.viewingDistanceCm} cm`} min={30} max={100} step={5} onChange={(v) => update({ viewingDistanceCm: v })} />
      </Row>
      <Row title="Offline voice speed" hint="Measures this computer: time to first sound and speed compared with real speech">
        <SpeedTest />
      </Row>
      <Row title="Overlays and background work" hint="Prepare phrases ahead: makes common phrases in the offline voice while idle, so they play instantly">
        <Toggle id="show-pointer" label="Show pointer" groupOrder={23} value={s.showPointer} onChange={(v) => update({ showPointer: v })} />
        <Toggle id="show-geom" label="Show target sizes" groupOrder={23} value={s.showTargetGeometry} onChange={(v) => update({ showTargetGeometry: v })} />
        {/* While idle, board buttons and common phrases are made in the offline voice so they play instantly (D-022). */}
        <Toggle id="prepare-phrases" label="Prepare phrases ahead" groupOrder={23} value={s.preparePhrases} onChange={(v) => update({ preparePhrases: v })} />
      </Row>
    </>
  );
}

function SpeedTest() {
  const ov = useApp((st) => st.offlineVoice);
  const r = ov.speed;
  return (
    <>
      <Tile id="speed-test" label="Test voice speed" scope="settings" group="speed" groupOrder={22} disabled={ov.status === 'not-installed' || ov.status === 'loading'} onActivate={() => void testVoiceSpeed()} className="w-56 text-lg">
        ⏱ Test speed
      </Tile>
      <div className="flex min-w-0 flex-1 flex-col justify-center rounded-2xl bg-panel px-4 text-lg" aria-live="polite">
        {r ? (
          <>
            <span>{SPEED_MESSAGES[r.verdict]}</span>
            <span className="text-sm text-muted">
              First sound after {(r.firstAudioMs / 1000).toFixed(1)} s · {r.rtf < 1 ? `${(1 / r.rtf).toFixed(1)}× faster than speech` : `${r.rtf.toFixed(1)}× slower than speech`} · {r.threads === 'several' ? 'several CPU threads' : 'one CPU thread (the server does not send the isolation headers)'}
            </span>
          </>
        ) : (
          <span className="text-muted">{ov.status === 'not-installed' ? 'Install the offline voice first.' : 'Not tested yet.'}</span>
        )}
      </div>
    </>
  );
}

const PROTECTION_TEXT = {
  protected: 'Your recordings are protected: the browser will not clear them by itself.',
  unprotected: 'The browser could clear recordings if this device runs out of space. Installing the app helps. Keep a backup too: Settings → Boards & backup.',
  unknown: 'This browser can’t promise to keep recordings. Keep a backup: Settings → Boards & backup.',
} as const;

function PrivacySection() {
  const wish = useApp((s) => s.settings.legacyVoiceWish);
  const wishAt = useApp((s) => s.settings.legacyVoiceWishAt);
  const protection = useApp((s) => s.storageProtection);
  return (
    <>
      <div className="max-w-5xl space-y-2 px-1 text-lg text-muted">
        <p>Everything stays on this device. Camera frames and face landmarks are processed locally and never saved or sent anywhere. Only the gaze calibration (a set of numbers, no images) is saved, so you don’t have to repeat it.</p>
        {protection && <p className={protection === 'protected' ? undefined : 'text-scan'}>{PROTECTION_TEXT[protection]}</p>}
      </div>
      <Row title="My voice, later" hint={wishAt ? `Your wishes for your voice after your death. Noted ${new Date(wishAt).toLocaleDateString()}. A note for family; the app never acts on it by itself.` : 'Your wishes for your voice after your death: a note for family. The app never acts on it by itself.'}>
        <div className="flex min-w-0 flex-1 items-center rounded-2xl bg-panel px-4 text-xl">{wish ? LEGACY_WISH_LABELS[wish] : 'Not decided yet'}</div>
        <Tile id="legacy-wish" label="Change my wishes for my voice" scope="settings" group="legacy" groupOrder={19} order={0} onActivate={() => openVoiceStudio('wishes')} className="w-56 text-xl">
          {wish ? 'Change ▸' : 'Decide ▸'}
        </Tile>
      </Row>
      <Row title="Forget what I’ve said" hint="The app remembers messages you speak, on this device only, to improve suggestions. This erases them. Recordings and your voice stay.">
        <ConfirmDelete id="forget" groupOrder={20} label="Forget what I’ve said…" confirm="Yes, forget it all" onConfirm={() => void forgetSpokenMessages()} />
      </Row>
      <Row title="Delete all personal data" hint="Every recording, your voice, what you’ve said, stored API keys and the gaze calibration. Boards and other settings stay, and so do backup files you saved elsewhere.">
        <ConfirmDelete id="wipe" groupOrder={21} label="🗑 Delete all personal data…" confirm="Yes, delete everything" onConfirm={() => void wipePersonalData()} />
      </Row>
    </>
  );
}

/** Two-step delete. Cancel takes the spot the person is already looking at; the confirm is elsewhere (D-004). */
function ConfirmDelete(p: { id: string; groupOrder: number; label: string; confirm: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <>
      <Tile
        id={armed ? `${p.id}-cancel` : `${p.id}-arm`}
        label={armed ? 'Cancel' : p.label}
        scope="settings"
        group={p.id}
        groupOrder={p.groupOrder}
        order={0}
        onActivate={() => setArmed(!armed)}
        className="flex-1 text-xl"
        bg={armed ? undefined : '#5a2a2a'}
      />
      {armed ? (
        <Tile
          id={`${p.id}-confirm`}
          label={p.confirm}
          scope="settings"
          group={p.id}
          groupOrder={p.groupOrder}
          order={1}
          onActivate={() => {
            setArmed(false);
            p.onConfirm();
          }}
          className="flex-1 text-xl"
          bg="#7a2e2e"
        />
      ) : (
        <div className="flex-1" />
      )}
    </>
  );
}
