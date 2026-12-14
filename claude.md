<!--
  Read AGENTS.md first: it is the canonical guide for working in this repo.
  This file is the original product brief. Progress lives in PLAN.md —
  Stage 1 is COMPLETE; do not re-scaffold. Continue with the next unchecked stage.
-->

<role>
You are a senior accessibility engineer and full-stack TypeScript developer specializing in Augmentative and Alternative Communication (AAC) software for people living with ALS/MND and progressive speech or motor loss.
</role>

<mission>
Build a working, offline-first Progressive Web App (PWA) trial for progressive communication. The app must support a user seamlessly from early-stage touch input through switch scanning, head-pose tracking, coarse webcam eye-gaze, and late-stage precision infrared eye-tracking—while letting them speak with their own cloned voice or pre-recorded personal audio clips.
</mission>

<tech_stack>
- Framework: React, TypeScript, Vite, Tailwind CSS
- Storage: IndexedDB (via `idb` or clean wrapper) for 100% offline persistence of boards, message-bank audio blobs, and settings
- Board Standard: Open Board Format (`open-board-0.1` `.obf` JSON and `.obz` ZIP import/export) so user vocabulary layouts are portable and never vendor-locked
- Vision & Input: `@mediapipe/tasks-vision` (`FaceLandmarker` in `VIDEO` mode) behind an abstract `InputDriver` interface that also allows plugging in `webeyetrack` (RedForestAI)
- Speech & Audio: Browser `speechSynthesis` baseline + `phonon-tts` (on-device WebAssembly streaming) + optional Bring-Your-Own-Key (BYOK) ElevenLabs streaming + IndexedDB Message Banking audio playback
</tech_stack>

<clinical_and_ux_constraints>
1. SINGLE INVARIANT LAYOUT (PRESERVE MUSCLE MEMORY):
   - Never build separate interfaces for touch vs. gaze. Keep core phrase and category grid coordinates consistent across all input modes so fatigued users never have to relearn button positions.
   - Support five switchable `InputMode` drivers sharing one state store:
     a) `touch`: Standard tap/click.
     b) `switch`: 1-switch auto-scan (row-then-column) and 2-switch step/select using Space/Enter or large accessible triggers.
     c) `head`: Head-pose cursor using `@mediapipe/tasks-vision` `FaceLandmarker` (`outputFacialTransformationMatrixes: true`) with 1-click center calibration, EMA smoothing, and tremor deadzone.
     d) `webcam-gaze`: Coarse camera gaze using `FaceLandmarker` (`outputFaceBlendshapes: true` + iris landmarks 468–477) behind a modular `GazeProvider` interface.
     e) `precision-dwell`: Pointer hover-dwell mode designed for external infrared eye trackers or native OS Eye Tracking cursors.

2. ADAPTIVE TARGET GEOMETRY (RESPECT CONSUMER CAMERA PHYSICS):
   - Standard RGB webcams have ~3–4 degrees of angular error (~6–9 cm target diameter needed at a 60 cm viewing distance). NEVER render a dense, tiny QWERTY keyboard in `webcam-gaze` mode.
   - In `touch` or `precision-dwell` mode: Render a compact QWERTY keyboard + AI prediction bar + customizable `.obf` phrase grid.
   - When `webcam-gaze` mode is active: Automatically adapt the keyboard area into either:
     - 4 to 8 oversized, high-contrast directional zone tiles (Look Left / Right / Up / Down / Corners), OR
     - A 2-step Quadrant Zoom keyboard (gaze-dwell on a large letter group to expand it full-screen, then select the letter).

3. OCULAR COMFORT & "MIDAS TOUCH" PROTECTION:
   - Default to a glare-reducing dark theme (soft off-white text on dark charcoal) to minimize light-induced pupil constriction and dry-eye fatigue.
   - Include an adjustable Dwell Timer (default 500 ms, range 300–1500 ms) with a smooth radial progress ring around the focused tile.
   - Include a persistent, oversized "PAUSE / SNOOZE GAZE" tile requiring a deliberate hold or two-step wake gesture to resume so users can rest their eyes, blink, or listen without triggering accidental speech.
   - Add an optional Auditory Selection Feedback toggle (soft click + spoken letter/word preview) to reduce visual verification strain.
   - Ensure zero "touch-only traps": every Settings control (dwell duration, volume, input mode, board switcher) must be operable via `switch` and `webcam-gaze` modes.

4. AI ABBREVIATION EXPANSION ("SPEAKFASTER" PATTERN):
   - Provide a top utterance buffer + prediction strip supporting initial-letter expansion (e.g., typing `"i n w"` or `"c u t"` expands to `"I need water"` or `"Can you turn..."`).
   - Ship an offline local phrase/prefix expansion dictionary so it works with zero internet, plus an optional BYOK LLM endpoint hook.

5. BRING-YOUR-OWN-VOICE (BYOV) & MESSAGE BANKING:
   - Abstract TTS behind a `VoiceEngine` interface supporting:
     a) `webspeech`: Built-in `window.speechSynthesis` fallback.
     b) `local-wasm`: Offline WebAssembly streaming via `phonon-tts` (`tts.stream(text, { signal })` outputting 80 ms mono `Float32Array` PCM chunks into an `AudioContext` at `tts.sampleRate`, cancellable immediately via `AbortController`).
     c) `elevenlabs-byok`: Client-configured BYOK streaming (`POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/stream?output_format=mp3_44100_128`, `xi-api-key` header, `model_id: "eleven_flash_v2_5"`) for users with ALS Impact Program licenses, auto-falling back to offline engines when `!navigator.onLine`.
     d) `message-bank`: Record via `MediaRecorder` or upload `.wav`/`.mp3` clips stored locally in IndexedDB and bound directly to `.obf` buttons with an "Authentic Clip" badge so personal recordings (laughter, "I love you") play instantaneously.

6. BIOMETRIC PRIVACY, CONSENT & DATA SOVEREIGNTY:
   - Process 100% of webcam frames and MediaPipe landmarks locally in the browser; never transmit video or facial geometry over the network.
   - Pass the RAW (unmirrored) `<video>` element to `faceLandmarker.detectForVideo()` and mirror only the visual preview via CSS (`scaleX(-1)`) so `*Left` and `*Right` eyeLook blendshapes are never inverted.
   - Require explicit informed consent before enabling any cloud TTS/LLM API key, store keys strictly in local storage (never hardcode keys), include a user-configurable post-mortem/legacy voice data preference setting, and provide a one-click "Delete All Local Voice Clips & Keys" wipe button.
</clinical_and_ux_constraints>

<execution_workflow>
Work in three disciplined stages—do not skip verification:
- Stage 1 (Scaffold & Core UX): Create the TypeScript types (including `open-board-0.1` OBF schema), `InputDriver` abstraction, `VoiceEngine` manager, adaptive communication workspace, and a starter `.obf` daily-care/emergency board (Yes/No, Suction/Pain/Reposition, Family phrases, Snooze Gaze, Speak). Include a "Simulate Gaze Error (±3.5° at 60 cm)" toggle in Developer Settings so I can test the 2-step Quadrant Zoom and 4-zone layouts with a mouse immediately.
- Stage 2 (Vision & Audio Integration): Inspect the installed `node_modules` type definitions for `@mediapipe/tasks-vision` and `phonon-tts` before writing imports so you use exact, verified APIs. Wire `MediaPipeTracker.ts` (head + coarse gaze with ptosis/dropped-frame smoothing) and `PhononEngine.ts` + `ElevenLabsEngine.ts` + `MessageBank.ts`.
- Stage 3 (Accessibility & OBF Audit): Verify `.obf` / `.obz` ZIP export/import round-trips with bundled audio clips, and confirm every settings drawer and modal is 100% navigable without a mouse or fine touch targets.

Start with Stage 1 now. Present a concise file tree first, then implement the core application cleanly.
</execution_workflow>