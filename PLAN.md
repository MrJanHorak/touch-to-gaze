# PLAN.md

Living roadmap. Agents: tick items as you finish them, add what you discover, and keep "Open decisions" current. Requirement IDs (R-xx) are in `docs/REQUIREMENTS.md`.

**Current stage: Stage 2 in progress.** Vision side done 2026-12-16 (head pointer, webcam gaze, saved calibrations per position); voice side next. Both camera modes still need testing with a real face and camera.

---

## Stage 1 — Scaffold & core UX ✅

- [x] Vite 8 + React 19 + TypeScript 6 + Tailwind 4 + PWA (vite-plugin-pwa, offline precache)
- [x] OBF `open-board-0.1` types, validator (`parseObf`), grid resolver
- [x] Starter boards: *Daily care* (Yes/No, Help, Suction, Pain, Reposition, Water, breathing, toilet, family, Snooze, Speak) and *Family*; shared cells keep identical coordinates (R-01)
- [x] `InputDriver` abstraction + `InputManager` (targets, scopes, dwell, scanning, single activation gate)
- [x] Drivers: Touch, Switch (1-switch auto-scan, 2-switch step/select, debounce, key-repeat guard), PointerDwell (precision-dwell / IR trackers), SimulatedGaze (±3.5° at 60 cm, OU drift + jitter)
- [x] Head and webcam-gaze modes run on a labelled mouse stand-in until Stage 2
- [x] Adaptive keyboard region: QWERTY ↔ Quadrant Zoom ↔ 4/6/8 Look Zones (R-04)
- [x] Dwell ring, dwell lock, exit-rect suppression, rest areas, dropout grace (R-06, R-08, R-11)
- [x] Persistent Pause tile + two-step wake (R-07)
- [x] Abbreviation expansion + word completion + local learning, offline (R-13)
- [x] `VoiceManager` with fallback chain; Web Speech engine; message-bank playback + "my voice" badge
- [x] Settings drawer built entirely from Tiles: input, timing, voice, boards, developer, privacy (R-12)
- [x] Developer: simulate gaze error, viewing distance, pointer + target-size overlays
- [x] IndexedDB persistence (settings, boards, clips, secrets, usage) + "Delete all voice clips & keys"
- [x] 33 unit tests (OBF, dwell, scanner, geometry, prediction, gaze keyboards, privacy wipe)

## Stage 2 — Vision & audio integration ⬜

Before writing imports: install the packages and read their `.d.ts` files (AGENTS.md rule 8).

- [x] `npm i @mediapipe/tasks-vision phonon-tts` (+ evaluate `webeyetrack`); record verified API notes in `docs/ARCHITECTURE.md` — webeyetrack not adopted (D-008)
- [x] Self-host MediaPipe WASM + `face_landmarker.task` model under `public/` so camera modes work offline (precache) — `npm run vision-assets`, D-009
- [x] `src/vision/MediaPipeTracker.ts`: `FaceLandmarker` in `VIDEO` mode, `outputFacialTransformationMatrixes`, `outputFaceBlendshapes`; raw unmirrored `<video>` to `detectForVideo`, CSS-mirrored preview only (R-20)
- [x] `HeadPoseDriver` (R-03): yaw/pitch → screen, 1-click centre calibration, EMA, deadzone, gain setting — auto-centres on first steady second; *Flip left/right* toggle in case a camera's axis is the other way round. **Needs a test with a real face and camera.**
- [x] Block MediaPipe's built-in usage logging → done via CSP `connect-src 'self'` (D-011). Any networked feature must add its host there with its consent screen.
- [x] Webcam gaze: iris landmarks 468–477 + eyeLook blendshapes + head pose → ridge regression, 5 or 9 point calibration (auto-starts when a face is first seen), held-out accuracy shown in Settings. Built as `GazeDriver` + `src/vision/gaze*.ts` (D-012) rather than a `GazeProvider`, which stays for alternatives such as WebEyeTrack. **Needs a test with a real face and camera.**
- [x] Ptosis / dropped-frame handling: confidence from eye-openness blendshapes; hold last point within grace; "tracking lost" indicator; auto-pause after N seconds without a face — one-eye fallback models; calibration stops early if the eyes can't be seen
- [x] Camera consent + status UI (tile-based); camera never starts without a visible indicator
- [ ] `PhononEngine` (`local-wasm`): streamed PCM into `AudioContext`, cancel via `AbortController`; voice-file import UI
  - **Found 2026-12-16:** the browser build of `phonon-tts` cannot make a voice from recordings; it only loads ready-made voice `.safetensors` files. Phonon's `scripts/clone-voice.py` makes one from ~10 s of clear speech, but needs a Gradium account and API key (a cloud step). So "your own voice" on-device = clone once (with consent) elsewhere, then import the file here; after that it speaks offline. The voice-file import UI matters more than expected.
- [ ] `ElevenLabsEngine` (`elevenlabs-byok`): streaming endpoint, `eleven_flash_v2_5`, consent gate, key in `secrets` store, offline fallback (R-18, R-21)
- [x] Message bank (R-19, D-015): Settings → Voice → *Record messages in my voice*. 340-phrase library in our own words across 17 topics (`src/messageBank/library.ts`), including "your own words" prompts and legacy messages; a daily goal (default 10) with a gentle "rest your voice" card and *Record 5 more anyway*; topics, Later, Not for me; record in the app (no noise suppression) or import from a handheld recorder or phone; level check; silence trimmed; stored as 16-bit mono WAV; links itself to every board button that says the same thing, and a typed message that matches a banked phrase plays the recording; *My recordings* to play or delete; *Export all* as a zip of WAVs + `messages.csv` for safe keeping or voice banking ("double dipping").
  - [x] "My voice" board (D-016): generated from the recordings, opened from a side tile that is in the same place in every mode and on every board; Yes / No / Back / Snooze / Speak in the starter boards' cells; recordings oldest first so nothing moves when one is added; own-words recordings in a different colour; *More ▸* pages; never stored, rebuilt on every change.
  - [ ] Real-world test: record with a real microphone and a handheld-recorder import; check the level thresholds feel right.
- [ ] Legacy / post-mortem voice preference in Privacy (R-22)
- [ ] Optional BYOK LLM `ExpansionProvider` with consent (R-14)

## Stage 3 — Accessibility & OBF audit ⬜

- [ ] `.obf` import/export; `.obz` (JSZip) import/export with bundled images + sound clips; round-trip tests (R-24)
- [ ] Board editor operable without fine touch (add/rename/recolour cells, bind clips). Requested by the owner 2026-12-16 ("should people be able to make their own boards?" → yes). Design notes:
  - Two ways in: *quick edit* on the board itself for the person (long dwell on a cell → change words / pick a recording / move / remove), and a fuller editor for family and SLPs.
  - Everything from Tiles; typing uses the app's own keyboard (no text fields).
  - New boards start from a template (4×4 with Yes / No / Back / Snooze / Speak already in their usual cells), so muscle memory survives custom boards (R-01).
  - Pin a recording from *My voice* onto any board.
  - Undo for every change; never lose a board (keep the previous version).
  - Export / import `.obf` / `.obz` so an SLP can prepare boards elsewhere (R-24).
- [ ] Audit: every drawer/modal fully navigable by switch and webcam gaze, no traps (R-12); automated test that walks scan groups through every settings section
- [ ] Screen-size calibration (credit-card width) for accurate px/cm
- [ ] Screen reader pass (labels, live regions); prefers-reduced-motion respected
- [ ] Offline test: install PWA, go offline, reboot, speak
- [ ] Usability session with an SLP and at least one person living with ALS/MND before calling anything "done"

## Found while building Stage 2

- [x] **Calibration is lost on every reload** → decided (D-013): saved on the device; one-dot start-up check; drift corrected from every selection; full calibration only when things have clearly moved.
- [x] Calibrations per position (wheelchair, bed, recliner), picked by the one-dot start-up check; new positions calibrated automatically; Settings → Positions (D-014).
- [ ] Snap radius under webcam gaze still uses the *simulated* error setting; switch it to the measured calibration accuracy.
- [ ] The overview of the board quadrant zoom looks like real buttons; watch for this in user testing.

## Later / ideas

- Contextual quick replies (SceneTalk-style) — local only
- Partner-facing second display / large-text mirror
- Desktop bridge for IR trackers that cannot drive the OS pointer
- Native wrappers (Capacitor) to reach Apple Personal Voice

---

## Open decisions (need the project owner)

1. ✅ **DECIDED 2026-12-14: option a, board quadrant zoom — built** (`src/obf/quadrants.ts` + tests, `PhraseGrid`; `boardQuadrant` in the store, reset on board change, mode change and snooze). Still to do: try it in the browser with *Simulate gaze error* on, and with real webcam gaze in Stage 2. **Phrase board under webcam gaze (R-05a).** On a 15" laptop the 4×4 board gives ~4 cm cells; ±3.5° at 60 cm needs ~7.3 cm. The keyboard already adapts; the board does not. Options:
   - **a. Board quadrant zoom** (recommended): in webcam-gaze, the board shows four 2×2 quadrants; dwell zooms one to full size. Positions stay relative, so muscle memory survives.
   - b. Show only the top-left 2×2 core (Yes/No/Help/Suction) enlarged in webcam-gaze.
   - c. Rely on snap-to-item and accept errors.
2. **Phrase tiles speak immediately** (current) vs. add to the message first. Current choice favours urgent needs; could become a per-board setting.
3. **After Speak**, the next keystroke starts a new message (current). Alternative: auto-clear.
4. **Licence.** `package.json` says GPL-3.0-or-later (matches OptiKey/Cboard). Confirm before publishing.
5. ✅ **DECIDED 2026-12-15: keep gaze calibration between sessions** (owner: "the easiest option for the ALS user"). See D-013.
