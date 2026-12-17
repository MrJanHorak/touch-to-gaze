# Decision log

Short ADRs. Newest last. Format: context → decision → consequences.

## D-001 Web PWA, not native (2026-12)
**Context:** Must run on Windows, Android, iPad, Linux; avoid store friction and cost. **Decision:** React + Vite PWA, offline precache. **Consequences:** No Apple Personal Voice and no direct IR tracker SDKs; IR trackers are supported through the OS pointer (`precision-dwell`). Native wrapper possible later.

## D-002 One InputManager, drivers report intent only (2026-12)
**Context:** R-01 forbids per-mode UIs. **Decision:** Drivers emit points or switch events; a single manager owns targets, dwell, scanning and activation. **Consequences:** New modes cost one driver class; safety rules (scope, snooze, dwell lock) apply everywhere automatically.

## D-003 Settings built only from Tiles (2026-12)
**Context:** Sliders/dropdowns are touch-only traps. **Decision:** Steppers, choices and toggles composed of Tiles. **Consequences:** Settings are verbose but fully switch/gaze operable.

## D-004 Midas-touch layering (2026-12)
**Decision:** (1) dwell lock until exit, (2) exit-rect suppression after any selection so newly rendered tiles under the gaze don't fire, (3) `[data-rest]` areas never snap or select (message text, zone centre), (4) two-step wake with confirm in the opposite corner, (5) destructive confirms placed away from the arming tile. **Consequences:** Typing a double letter needs a glance away and back; this is intended.

## D-005 Quick phrases speak immediately (2026-12)
**Context:** Urgent needs (suction, pain) must cost one selection. **Decision:** Board tiles speak on selection; the keyboard builds a message that is spoken with Speak. **Consequences:** Open decision 2 in PLAN.md.

## D-006 Snap radius = ¼ minimum target in webcam gaze (2026-12)
**Context:** ½ target snapped onto neighbours from rest areas. **Decision:** ¼ of min target size, and never from a rest area.

## D-007 Toolchain (2026-12)
Vite 8, React 19, TypeScript 6.0 (not 7: the Go-based compiler is too new for the plugin ecosystem), Tailwind 4, zustand, idb, vitest + fake-indexeddb, vite-plugin-pwa (prompt mode: updates never reload mid-conversation).

## D-008 MediaPipe directly; WebEyeTrack not adopted yet (2026-12-15)
**Context:** `webeyetrack` 0.0.2 is a very early release that pulls in TensorFlow.js and an older `@mediapipe/tasks-vision` (^0.10) alongside ours (1.4.0): two copies of the face model and a much larger offline bundle. **Decision:** Build head pointer and coarse gaze on `@mediapipe/tasks-vision` alone, behind `GazeProvider`. **Consequences:** We write our own iris calibration. WebEyeTrack can be re-evaluated later as a second `GazeProvider` without touching the UI.

## D-009 Self-hosted vision assets (2026-12-15)
**Context:** Camera modes must work offline (R-15), and frames must never leave the device. **Decision:** `scripts/copy-vision-assets.mjs` copies the MediaPipe WASM from `node_modules` into `public/mediapipe/` before dev and build (git-ignored, ~15 MB); the face model is committed at `public/models/face_landmarker.task` (Apache-2.0, ~3.7 MB). Both are precached by the service worker. No CDN URLs. **Consequences:** First install is larger; camera modes then start with no network.

## D-010 Head pointer from the facial transformation matrix (2026-12-15)
**Context:** R-03 head pointer. Landmark-based nose tracking drifts with expression. **Decision:** Yaw/pitch from `facialTransformationMatrixes`, relative to a one-tap centre calibration, mapped through a gain (degrees of head turn to cross the screen) with EMA + deadzone. Pure maths in `src/vision/headPose.ts` with tests. **Consequences:** Small head movements are enough; gain is a setting for people with limited neck range.

## D-011 Network allowlist via Content-Security-Policy (2026-12-15)
**Context:** `@mediapipe/tasks-vision` 1.4.0 creates a usage logger for every task that POSTs performance statistics to `odml.pa.googleapis.com` every 60 s, with no option to turn it off (found in a real browser run). PRIVACY rule 3 forbids third-party requests without opt-in. **Decision:** `index.html` sets `connect-src 'self'`, so the browser blocks every fetch/XHR/WebSocket to another host, whatever a dependency does. **Consequences:** A networked feature (BYOK ElevenLabs, a Hugging Face model download) must add its host here in the same change as its consent screen. MediaPipe logs one failed request to the console and then stops trying; that is expected.

## D-012 Webcam gaze: features + ridge regression, one-eye fallback (2026-12-15)
**Context:** R-02/R-11. Consumer webcams give ~3–4° at best; people with ALS often have one drooping eyelid, dry eyes and limited head control, and cannot reach Settings without working gaze. **Decision:** Features per frame = iris position within each eye (relative to eye width), MediaPipe eyeLook blendshapes, head yaw/pitch. A ridge regression (standardised, λ = 1) maps them to screen px; three models are fitted (both eyes, image-left eye only, image-right eye only) and the frame uses whichever eyes are ≥ 35 % open. Calibration starts by itself the first time a face is seen, shows one dot at a time (centre first), and stops after two dots in a row without usable eyes. Accuracy is a leave-one-point-out estimate, shown in cm. The model lives in memory only. **Consequences:** No ML training dependencies, fast, testable with synthetic faces. Linear only: if real-world accuracy at screen edges is poor, add quadratic iris terms. Re-calibration after every reload (open decision 5).

## D-013 Save gaze calibration; one-dot start-up check; learn from selections (2026-12-15)
**Context:** Open decision 5. The project owner's guidance: the easiest experience for the person with ALS comes first. Eye movement is usually among the last functions ALS affects, so the eyes themselves rarely force recalibration; what changes is posture (chair vs bed), camera position, lighting, glasses, eyelid droop and fatigue. **Decision:** (1) Store the fitted model locally (numbers only) under camera consent; delete it on revoke and in the privacy wipe. (2) On start with a saved model, show one centre dot (~2.5 s): if the saved model is within max(2.5 × its calibration error, 3 cm), its offset becomes the drift correction; otherwise the full calibration runs by itself; if the eyes cannot be seen, keep the saved model. (3) After every dwell selection, move the drift correction 10 % of the way towards the tile centre, capped at 15 % of the shorter screen side. Predictions scale with window size. **Consequences:** After the first calibration, most sessions cost one dot. A wrong selection can only shift the pointer a little. Database version 2 adds the `calibration` store (additive upgrade). PRIVACY rule 1 amended.

## D-014 Gaze calibrations per position (2026-12-16)
**Context:** Owner's request, "to make life easier for all involved". People with ALS move between wheelchair, bed and recliner; the camera sees the eyes differently in each, so one calibration fits only one of them. **Decision:** Up to 4 saved positions (`state/gazePositions.ts`, pure rules in `vision/gazeProfiles.ts`). The one-dot start-up check tries every saved position on the same frames and uses the one whose offset is smallest relative to its own tolerance; if none fits, it is a new position: the full calibration runs and is saved as "Position N". When the list is full, the position used longest ago is replaced. Names come from a short list (Sitting up, Wheelchair, In bed, Recliner, Usual position) so nobody has to type. A calibration saved before this change loads as "Usual position". **Consequences:** Moving between known positions costs one dot. One dot can only judge an offset, so two positions with similar centre offsets but different shapes could be confused; if that happens in testing, use a two-dot check. The `calibration` store now holds one record per position.

## D-015 Message bank: own phrase library, daily goal, WAV, auto-linking (2026-12-16)
**Context:** R-19, and the owner's request for "as many phrases as we can find", with guidance not to record everything in one day. SLP programmes (e.g. Boston Children's Hospital) publish example lists from people with ALS, but those collections are copyrighted and are meant as ideas, not scripts. Their advice: record in `.wav`, preferably on a handheld recorder; minimise fatigue. People have banked from about 150 to over 4,000 messages. **Decision:** (1) A library of 340 prompts written for this project across 17 topics, ordered most-useful first and interleaved so sessions vary; about a quarter are "your own words" prompts (names, catchphrases, stories) because those are what families value most. (2) A daily goal (5–30, default 10): after it, a "rest your voice" card with *Record 5 more anyway*, never a hard stop. (3) Record in-app with noise suppression, echo cancellation and auto-gain off, or import files (handheld recorders); decode → level check → trim silence → 16-bit mono WAV. (4) A kept recording links itself to every non-control board button with the same words (case, punctuation and contractions ignored; prompts carry alternative wordings for the starter buttons), and a typed message that equals a banked phrase plays the recording. Own-words recordings are not matched. (5) Export all as zip (WAV + CSV) using JSZip. Database v3 adds the `bank` store. **Consequences:** Works offline; recordings are ready for voice-banking services. Own-words recordings need a board to be reachable during conversation (next step).
