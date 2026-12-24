# Architecture

## Data flow

```
 ┌─────────────── Input drivers ────────────────┐
 │ Touch · Switch · PointerDwell · SimulatedGaze │
 │ HeadPose · Gaze  ← MediaPipeTracker (camera)   │
 └───────┬───────────────┬──────────────────────┘
         │ emitPoint()   │ scanStep()/scanSelect()
         ▼               ▼
 ┌────────────────── InputManager ─────────────────┐
 │ TargetRegistry (scopes: main/settings/snooze)    │
 │ hit-test + snap + rest areas → DwellController   │
 │ Scanner (row → item)                             │
 │ activate(id)  ← the ONLY activation gate         │
 └───────────────────────┬─────────────────────────┘
                         ▼
              Target.onActivate()  →  state/actions.ts
                                         │
            ┌────────────────────────────┼─────────────────────┐
            ▼                            ▼                     ▼
      zustand store              VoiceManager            IndexedDB (idb)
  (settings, utterance,      webspeech · message-bank   boards · clips · settings
   boards, focus, scan)      (+ Pocket TTS offline; 11labs next)   secrets · usage · calibration · bank
            │
            ▼
      React components (Tile everywhere)
```

## Modules

| Path | Responsibility |
| --- | --- |
| `src/types/` | `obf.ts` (Open Board Format), `input.ts` (`InputMode`, `InputDriver`, `GazeProvider`), `voice.ts` (`VoiceEngine`), `settings.ts` |
| `src/obf/` | `parseObf` validation, grid resolution, starter boards |
| `src/input/` | `InputManager`, `TargetRegistry`, `DwellController`, `Scanner`, `geometry`, `smoothing`, `drivers/*` |
| `src/voice/` | `VoiceManager` (fallback chain), `engines/*` |
| `src/prediction/` | Offline abbreviation expansion, word completion, usage learning |
| `src/i18n/` | `t()`, `tn()`, `msg()` and dates; `packs/` (one folder per language, data only); `content.ts` builds boards, phrases and keyboard for the chosen language, region and gender, and pairs du ↔ Sie sentences (D-030, D-031) |
| `src/state/language.ts` | Changing language: text, starter boards, keyboard, spelling, voices, in one step |
| `src/storage/db.ts` | IndexedDB schema (v7, additive upgrades only) and helpers, privacy wipe |
| `src/state/` | `store.ts` (zustand), `actions.ts` (all user-visible behaviour) |
| `src/components/` | `Workspace` layout, `Tile`, `useTarget`, keyboards, settings, overlays |
| `src/vision/` | `MediaPipeTracker` (one camera + FaceLandmarker, shared, ref-counted), pure maths: `headPose`, `gazeFeatures`, `gazeCalibration` |
| `src/state/gazeCalibrationFlow.ts` | Calibration sequence (dots, timing, retries) and one-dot start-up check, in their own `calibration` target scope |
| `src/messageBank/` | Phrase library, daily planner, audio helpers (WAV, trim, level), linking rules, microphone recorder, generated "My voice" board |
| `src/state/messageBank.ts` | Recordings and progress: keep, link to boards, typed-message lookup, export zip, privacy wipe |
| `src/obf/edit.ts`, `share.ts`, `colour.ts` | Changing boards, .obf / .obz files, readable colours (pure); `src/state/boardEditor.ts` runs the editor on the main screen (D-027) |
| `src/media/`, `src/state/listen.ts` | Music player (drops low while speaking, keeps the place in podcasts), radio and podcast directories (pure); Listen screen logic (D-028, D-032) |
| `src/send/`, `src/state/send.ts`, `SendPanel` | `Sender` interface; Gmail through the family's own Apps Script (`gmailScript.gs`, tested here by running it); choosing, confirming, trying again, setting up (D-036) |
| `src/state/mail.ts`, `MailView`, `MediaView` | Emails from the list: checking, new or read, reading aloud (D-037), photos and videos (D-039, D-040); `connection.ts` keeps the link and key; `mailText.ts` removes quoted text |
| `src/util/keepAwake.ts` | Keeps the screen on (R-34) |
| `src/backup/` | Backup file format and checks, and which settings travel (pure); `src/state/backup.ts` saves and restores (D-026) |
| `src/state/recovery.ts`, `ErrorBoundary`, `SafeBoard`, `LastResort` | Keeping speech available after a display error (D-025) |
| `src/state/gazePositions.ts` | Saved gaze calibrations per position (load, pick, rename, forget, persist); rules in `src/vision/gazeProfiles.ts` |
| `src/boot.ts` | Load settings/boards, seed starters, start input |

## Key concepts

**Target.** Anything selectable registers with `TargetRegistry` via `useTarget` (wrapped by `Tile`): id, element, scope, scan group + order, optional custom dwell time, optional spoken preview. Drivers never know about React.

**Scope.** A stack: `main` → `settings` → `snooze` → `calibration`. Only targets in the top scope are live for hit-testing, scanning *and* clicks. This is how modals and Pause are safe for every input method.

**Scan groups.** `groupOrder` sets row order across regions: utterance 100, predictions 200, board rows 300+r, keyboard rows 400+r, side controls 900. Settings sections use 5–30.

**Dwell.** `DwellController` is pure and time-injected. Rules: progress per target; dropout grace (default 250 ms) pauses rather than resets; fired target locked until the pointer leaves; `lock(id)` after a click. `InputManager` adds exit-rect suppression after any selection, and ignores points over `[data-rest]` elements.

**Geometry.** `errorRadius = distance × tan(θ)`, `minTarget = 2 × radius`, converted with `settings.pxPerCm`. Drives snap radius and the developer overlay.

**Layout regions** (fixed in every mode): message bar, prediction strip, board (`.obf` grid), keyboard region, side column (Pause, Settings). Only the keyboard region swaps content: QWERTY / Quadrant Zoom / Look Zones.

## Extension points

### Add an input driver
1. Implement `InputDriver` (`src/types/input.ts`). Pointer-style: call `ctx.emitPoint({x, y, confidence, timestamp})` every frame, `null` when lost. Switch-style: `ctx.scanStep()` / `ctx.scanSelect()`.
2. Construct it in `InputManager.createDriver()`.
3. Never touch the DOM layout or store directly from a driver.

### Driver hooks
Drivers may call `ctx.setStatus()`, `ctx.requestPause()` and `ctx.requestCalibration()`. `boot.ts` wires the last two to app actions, so drivers never import UI code.

### Add a gaze source
Implement `GazeProvider` and wrap it in a pointer-style driver. Return `confidence < 0.3` (or `null`) when eyes are closed/occluded so dwell grace handles blinks and ptosis.

### Add a voice engine
Implement `VoiceEngine`; set `requiresNetwork` honestly; make `speak()` resolve on end and honour `opts.signal`; `voice.register(engine)` at boot. The manager handles fallback and offline skipping.

## Verified third-party APIs

Record verified signatures here (from installed `.d.ts`) before using them — Stage 2.

| Package | Version | Verified API notes |
| --- | --- | --- |
| `@mediapipe/tasks-vision` | 1.4.0 | Verified 2026-12-15 from `vision.d.ts`. `FilesetResolver.forVisionTasks(basePath?, useModule?) → Promise<WasmFileset>` (files must keep their names: `vision_wasm_internal.{js,wasm}`). `FaceLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath, delegate?: 'CPU'\|'GPU' }, runningMode: 'IMAGE'\|'VIDEO', numFaces?, minFaceDetectionConfidence?, minFacePresenceConfidence?, minTrackingConfidence?, outputFaceBlendshapes?, outputFacialTransformationMatrixes? })`. `detectForVideo(frame, timestampMs) → FaceLandmarkerResult` is **synchronous**. Result: `faceLandmarks: NormalizedLandmark[][]` ({x,y,z,visibility}), `faceBlendshapes: Classifications[]` (`categories: {categoryName, score}[]`), `facialTransformationMatrixes: Matrix[]` ({rows, columns, data: number[]}, 4×4, **column-major**, translation in cm). Blendshape Left/Right are the *subject's* sides; a mirrored frame swaps them, so we always pass the raw unmirrored `<video>` (R-20). `close()` frees WASM. |
| `phonon-tts` | — | Removed 2026-12-23 (D-020): its browser build cannot make a voice from recordings. |
| `pocket-tts-onnx` | 0.1.0 | Verified 2026-12-23 from `dist/*.d.ts`. `Engine.load({ language, modelsUrl, ortWasmUrl?, espeakWasmUrl?, worker: () => Worker, onProgress(stage, {loaded,total}) })` (worker via `pocket-tts-onnx/worker?worker` in Vite). `engine.speak(text, voice: string \| Float32Array, {seed, temperature}) → AsyncGenerator<Float32Array>` (80 ms frames at `engine.sampleRate`); `engine.clone(samples)` encodes a voice prompt (≤ 20 s; loads the encoder on first use) and the worker keeps **one** cloned voice, used whenever `voice` is a Float32Array; `engine.cancel()` stops the current take (the worker resets its cancel flag on the next request, so wait for `done` first). `decodeAudioFile`, `resample` in `pocket-tts-onnx/browser`. Reads `manifest.json` in `modelsUrl` and checks each file's SHA-256; caches in the Cache API. Used by `src/voice/engines/PocketEngine.ts`. |
| `webeyetrack` | 0.0.2 | Evaluated, **not installed** (D-008). |
