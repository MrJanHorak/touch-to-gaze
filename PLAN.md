# PLAN.md

Living roadmap. Agents: tick items as you finish them, add what you discover, and keep "Open decisions" current. Requirement IDs (R-xx) are in `docs/REQUIREMENTS.md`.

**Current stage: Stage 2 in progress.** 2026-12-23: offline voice confirmed by the owner (D-020); head-pointer feedback addressed (D-021); phrases now prepared ahead in the person's voice so everyday speech is instant (D-022). Step-by-step *Make my voice* screen with listen-and-compare and the wishes-for-later preference done (D-023). Safety review done (D-025). Backup and restore done (D-026). Board editor and sharing done (D-027); own music and radio done (D-028). German and French first drafts with regions done (D-030). Next: the owner has German and French checked (`docs/LANGUAGES.md`, checklist), and real-world testing. Podcasts done (D-032); ElevenLabs (own key, optional) moves to the end. Webcam gaze still needs a real-camera test. The Autonomy stage follows Stage 2.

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
- [x] ~~`PhononEngine` (D-017)~~ replaced the same day by Pocket TTS (D-020): Phonon's browser build cannot make a voice from recordings.
- [x] **Offline own voice, made on the device (D-020):** `PocketEngine` (pocket-tts-onnx, Kyutai Pocket TTS), same-origin files only, gapless `PcmPlayer`, cancel-safe; *Make my voice from my recordings* (earliest recordings first) or *Use an old video or voicemail* (helper); voice levelled to match the built-in voices; *Remove my voice*; wiped with clips; *Test speed* in Developer with plain advice; cross-origin isolation for CPU threads; device voice speaks while it loads or if it fails
  - [x] **Owner test 2026-12-23:** installed, voice made from the message bank, sounds like him. (Fixed on the way: the model manifest holds 16-character checksum prefixes; `fetch-voice-model` now accepts a matching prefix and saves full checksums in `SOURCE.json`.)
  - [ ] Test on a typical family laptop, a Chromebook and an Android tablet; record speed results here. iPad/Safari runs single-threaded.
  - [x] **Prepared phrases (D-022):** while idle, board buttons without a recording, the person's own phrases by use and 120 starter phrases are made in the offline voice and stored locally; a matching message plays instantly; real speech interrupts preparation; new voice → starts again, old voice's phrases deleted; wiped with clips; progress under *Offline voice*; toggle in Developer.
  - [ ] Owner: leave the app idle for a few minutes after making the voice, then tap board phrases — they should speak instantly. Note how long a full pass took and whether the pointer felt less smooth while it ran.
  - [x] **Make my voice screen (D-023):** one step at a time: who is choosing (the person, a helper with their permission, or earlier wishes) → where the voice comes from (earliest recordings, reading a short passage now, or an old video/voicemail chosen by a helper) → listen to the real voice next to the new one → *Keep it* or *Try another* (the previous voice comes back) → wishes for later. Consent is saved with the voice sample.
  - [x] Owner 2026-12-23: all three sources sound decent when the recording is good; **reading the passage sounds best**, so it is now first and marked "usually sounds best".
- [ ] `ElevenLabsEngine` (`elevenlabs-byok`): streaming endpoint, `eleven_flash_v2_5`, consent gate, key in `secrets` store, offline fallback (R-18, R-21)
- [x] Message bank (R-19, D-015): Settings → Voice → *Record messages in my voice*. 340-phrase library in our own words across 17 topics (`src/messageBank/library.ts`), including "your own words" prompts and legacy messages; a daily goal (default 10) with a gentle "rest your voice" card and *Record 5 more anyway*; topics, Later, Not for me; record in the app (no noise suppression) or import from a handheld recorder or phone; level check; silence trimmed; stored as 16-bit mono WAV; links itself to every board button that says the same thing, and a typed message that matches a banked phrase plays the recording; *My recordings* to play or delete; *Export all* as a zip of WAVs + `messages.csv` for safe keeping or voice banking ("double dipping").
  - [x] "My voice" board (D-016): generated from the recordings, opened from a side tile that is in the same place in every mode and on every board; Yes / No / Back / Snooze / Speak in the starter boards' cells; recordings oldest first so nothing moves when one is added; own-words recordings in a different colour; *More ▸* pages; never stored, rebuilt on every change.
  - [ ] Real-world test: record with a real microphone and a handheld-recorder import; check the level thresholds feel right.
- [x] Legacy / post-mortem voice preference (R-22, D-023): asked once after a voice is kept; shown and changeable in *Settings → Privacy → My voice, later*; written into the message-bank export as *My wishes for my voice.txt*. A note for family; the app never acts on it by itself.
- [ ] Optional BYOK LLM `ExpansionProvider` with consent (R-14)

## Autonomy stage — watch, listen, message (after Stage 2) ⬜

Goal: the person can choose what to watch, hear and say to whom, on their own, without leaving the safety of the app (D-019, R-25–R-30). Rules for every item: Help and Pause stay on top at fixed positions; while watching, controls hide until a deliberate gesture; nothing private is logged or shown to caregivers; each networked service is opt-in with a consent screen and its host added to the CSP.

### A. Inside the app (no installs)
- [x] *Listen* area in the keyboard region's slot (board positions unchanged), opened from a side tile (D-028)
- [x] Internet radio with favourites (opt-in, no account); local music files; music drops low while speaking
  - [x] The live station directory answers from the owner's computer (checked 2026-12-24)
  - [ ] Owner: try a few real stations
- [ ] YouTube via the IFrame Player API: big play/pause, back/forward 10 s, volume, next; favourites list built from Tiles
- [x] Podcasts: popular, by topic, by name, follow, go on where you stopped (D-032)
  - [ ] Owner: play a few real episodes and say whether 30 seconds is the right jump
- [ ] Local video files from the device
- [ ] Spotify via the Web Playback SDK: Premium only; Development Mode allows 5 authorised users per developer, so a family registers its own app (document the steps); show a plain message for non-Premium accounts
- [ ] Watching mode: controls hidden; bring back with a long look at a corner or the two-step wake; auto-pause when no face is seen (reuse the tracker)
- [x] Messages: *Send* tile, choose a person, confirm; email from the person's own Gmail (R-28, D-036)
  - [x] Owner 2026-12-24: sending and receiving work with a real Gmail account
  - [x] Read and answer emails from the same people in the app; quiet when offline (D-037)
  - [ ] Owner: try it with the internet switched off and on; say where the guide was unclear
  - [x] Photos in emails, large, with Help and Pause; one script for sending, reading and photos (D-039)
  - [x] One standard set-up for sending, reading, photos and videos (D-040)
  - [ ] Owner: replace the script once (*Messages → People and settings → A newer script*) and try a short video, also a photo and a video from an iPhone
  - [ ] If iPhone photos (HEIC) or videos (HEVC) don't show on usual devices: convert them on the device
  - [ ] Ideas: send a photo back; save a photo to look at again
  - [ ] Ask people who use it: should a new email also make a sound?
  - [x] Google's warning explained, click by click and with when to stop; guide in German, French and Spanish (D-038)
  - [ ] Native speakers: check the guides, and the names of Google's buttons in your language
  - [ ] Telegram beside email, with answers shown and read aloud in the app: needs someone with Telegram to test

### B. Browser extension companion (Chrome / Edge)
- [ ] Overlay our dwell tiles on Netflix, Prime Video, Amazon Music, Spotify Web, WhatsApp Web and webmail; press each site's own keyboard shortcuts (Netflix: Space, F, arrows, M, S)
- [ ] Make site buttons and links dwell-selectable with snap-to-item
- [ ] Shared settings with the app (dwell time, Pause, Help)

### C. Desktop companion (only if B is not enough)
- [ ] Drive the system pointer from our head / gaze tracker (as Project Gameface does), launch apps, media keys
- [ ] Meanwhile point people to free system options: Windows eye control (needs an IR tracker), Apple Eye Tracking (iPad/iPhone), Project Gameface (Windows/Android head mouse)

## Stage 3 — Accessibility & OBF audit ⬜

- [x] `.obf` / `.obz` import and export with sounds, round-trip tests (R-24, D-027). Pictures are kept in the file; **showing them on buttons is still to do**.
- [x] **Board editor (R-32, D-027):** on the main screen in every input mode; words, short name, recording, colour, link to a board, move / swap, remove; new boards from a template; rename, home board, delete; undo and earlier versions; share with or without recordings
  - [ ] Owner: make a board by head pointer only, and say where it felt slow
  - [ ] A speech therapist opens a board made here in another AAC app, and sends one back
  - [ ] Change the grid size (fewer, larger buttons); starting ideas for new boards
- [ ] Audit: every drawer/modal fully navigable by switch and webcam gaze, no traps (R-12); automated test that walks scan groups through every settings section
- [x] Screen size measured with a bank card (*Settings → Developer → Screen size*), so sizes in cm are true
  - [ ] Owner: set it once on each screen
- [x] Automated accessibility scan (axe) of the main screens: contrast, heading, live regions fixed; reduced motion respected everywhere
- [ ] Try the app with a real screen reader (NVDA, VoiceOver)
- [x] Offline in a real browser (2026-12-24): after one visit, restarting, typing, spelling help and changing between English, German and French all work without internet; Listen says plainly that it can't
- [x] **The offline voice, also the person's own, starts without internet** (found and fixed 2026-12-24): two small description files were not kept, so the app fell back to the device voice. Checked in a real browser with the real model and a stored voice.
- [ ] The same as an installed app after restarting the computer, listening to the voice
- [x] The screen stays on while the app is open (R-34)
  - [ ] Owner: leave the app alone for longer than your screen's usual time, and check that it stays on
- [ ] Usability session with an SLP and at least one person living with ALS/MND before calling anything "done"

## Before inviting families

Checked 2026-12-24. In this order.

**Needed first**

- [ ] **A web address anyone can open** (open decision 7). Today someone needs Node and a terminal. Suggested: Cloudflare Pages, which allows the two headers the voice needs; files there may have at most 25 MiB, so the voice model (177 MB) would be split into pieces and put together in the app. Nothing would come from a third company's address.
- [ ] **First start:** who is this for, language, touch or something else, voice, backup. A few large tiles, all skippable. Today the app simply opens.
- [ ] **A sound that calls someone** from the next room (*Help now* speaks at normal volume, once).
- [ ] **Tablets held upright and phones:** upright tablets get very narrow keys; on phones in any direction tiles cover each other or fall off the screen. At least a kind "please turn the screen".
- [ ] **Five or so people try it with someone at their side** before it is announced: at least one speech therapist and one person living with ALS/MND.
- [ ] **A private way to give feedback:** GitHub needs an account and is public. An email address only for this project would do.

**Soon after**

- [ ] Webcam gaze with a real camera and different faces, glasses, light
- [ ] An ordinary laptop, a Chromebook, an Android tablet, an iPad: does the voice keep up?
- [ ] Restore a backup on a second device
- [ ] Native speakers check German, French, Spanish; then the user guide in these languages
- [ ] A reminder when recordings have not been backed up for a while
- [ ] Fewer, larger buttons per board; pictures on buttons

**Inviting developers**

- [x] Licence text, contributing guide, code of conduct, security contact, issue forms, pull request checklist
- [x] README for families first; user guide with "your own words"; pictures taken by a script (`scripts/screenshots.cjs`)
- [ ] Owner, in the GitHub settings: turn on *Private vulnerability reporting* (Settings → Advanced Security), protect `main`, create the labels `feedback` and `language`
- [ ] A few small issues marked *good first issue*

## Owner feedback 2026-12-23 (head pointer test) — D-021

- [x] Head pointer too quick / jittery → One Euro smoothing, *Steadiness* setting, default range 20°, sticky targets
- [x] Keyboard too small for head movement → *Keyboard: compact / larger keys / largest keys* for head pointer and eye trackers
- [x] Suggestions repeated board phrases → phrases on the current board are left out
- [x] Learning → word use and word order learned from what the person says; next-word prediction; completions that fit the previous word
- [x] Misspellings from head movement spoke wrongly → slip-aware auto-correct on space / Speak, undo with backspace, amber "fix:" suggestions, toggle in Timing
- [ ] Owner: try *Steadiness: Medium* then *Strong*, and *Head movement* 20–25°; report which felt right, to set better defaults
- [x] **Owner report: "hello" became "help", "world" became "would" (D-024).** Cause: auto-correct only knew the starter lists and what the person had said, so any other real word looked like a slip. Fixed: an English word list (~63,000 words, offline) means real words are never changed; only small pointer slips are fixed by themselves; two equally close words → no change, both offered; a *keep: …* tile puts back what was typed, and kept words are saved on the device.
- [ ] Next for typing: a "Say it again / I meant…" repair phrase set; spelled-out numbers and names in the voice's pronunciation list

## Safety and code review 2026-12-23 — D-025

- [x] Keeping a new voice can no longer lose the old one
- [x] Ask the browser to protect recordings; show in Privacy whether it agreed
- [x] A display error never takes speech away: per-screen recovery, safe board, last-resort buttons
- [x] *Forget what I’ve said*; spoken messages included in *Delete all personal data*
- [x] Lint with layering rules; checks on every push; "no touch traps" test for every settings section in all five modes
- [x] **Backup and restore (D-026):** one checked `.zip` with recordings, voice, boards, settings and wishes; restoring only adds, all or nothing
  - [ ] Owner: save a backup, restore it in another browser or computer, and check that your voice and recordings play
  - [ ] Try a very large message bank (1,000+) on a small tablet
- [x] A damaged built-in board is repaired at start-up and re-linked to the recordings
- [ ] Split `MessageBankScreen`, `SettingsDrawer` and `VoiceStudio` as they are next worked on; share their recording and playback code (one hook)
- [ ] Pass settings and callbacks into `InputManager`, `VoiceManager` and `MediaPipeTracker` instead of importing the store
- [x] Tests for `InputManager`: dwell, rest areas, pause layer, snap, one-switch scan

## Found while building Stage 2

- [x] **Calibration is lost on every reload** → decided (D-013): saved on the device; one-dot start-up check; drift corrected from every selection; full calibration only when things have clearly moved.
- [x] Calibrations per position (wheelchair, bed, recliner), picked by the one-dot start-up check; new positions calibrated automatically; Settings → Positions (D-014).
- [x] Webcam gaze snaps to tiles by the accuracy measured at calibration, never more than expected for a webcam.
- [ ] The overview of the board quadrant zoom looks like real buttons; watch for this in user testing.
- [x] Flaky test (found 2026-12-23): two recordings in the same millisecond could swap order. Fixed: `createdAt` is now strictly increasing.
- [ ] On the owner's computer, `node_modules/@types/node/v8.d.ts` is cut off, so `npm run typecheck` fails there. Fix: delete `node_modules` and run `npm ci`.
- [x] Follow-ups from D-018: boards whose tiles add to the message (D-033); dimmed look for spoken text.

## Languages (D-030)

- [x] All app text translatable; tests fail on a missing text
- [x] German (DE, AT, CH) and French (FR, BE, CH, CA) first drafts: boards, phrases, recording ideas, keyboards, spelling, voices
- [x] Owner 2026-12-24: the German offline voice works and sounds fine, even with a voice made from English speech
- [ ] Owner: listen to the French one
- [x] Owner report: suggestions stayed English after changing to German. Fixed: what the person said is remembered per language (D-034)
- [ ] Native speakers check both (checklist in `docs/LANGUAGES.md`); then remove the draft mark
- [x] Guide and starter command for people adding a language (`docs/ADDING-A-LANGUAGE.md`); a language is one folder
- [ ] Needed first for more languages: right-to-left layout; more than two plural forms
- [x] Spanish first draft: Spain, Mexico, United States (D-035)
  - [ ] Owner: `npm run voice-model -- es`, listen; find a native speaker to check it
- [x] Radio and podcasts start with the country of the chosen language (D-041)
- [ ] More languages the offline voice supports: Italian, Portuguese

---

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
2. ✅ **DECIDED 2026-12-23 (D-018): phrase tiles keep speaking immediately.** Add a per-board option "tiles add to the message" for sentence-building boards.
3. ✅ **DECIDED 2026-12-23 (D-018): after Speak, the next letter starts a new message; Speak repeats.** Add a dimmed look for spoken text.
4. ✅ **DECIDED 2026-12-23 (D-018): stay GPL-3.0-or-later for now.** Revisit (MPL-2.0 / Apache-2.0) only if an App Store build becomes a real plan; get legal advice before publishing.
5. ✅ **DECIDED 2026-12-15: keep gaze calibration between sessions** (owner: "the easiest option for the ALS user"). See D-013.
6. ✅ **DECIDED 2026-12-23 (D-020): family-first voice, made on the device with Pocket TTS.** VoxCPM (owner's `voiceover-automation` + `voxcpm-realtime`) and ElevenLabs stay as optional upgrades.
7. **Where to host the voice model for families** (new, D-020). The model file is ~177 MB, larger than many free static hosts accept for a single file. Options: (a) download it from Hugging Face on first use (a public file download; no personal data is sent, but it is a third-party request and needs its host in the CSP and a line in the privacy notes); (b) an object store on the app's own domain (e.g. Cloudflare R2 behind the same domain); (c) a desktop build that ships the files. Decide before the first public release.
8. ✅ **DECIDED 2026-12-24: German and French first** (D-030), with regions; the owner arranges testing. Always *du / tu*, with the polite form one tile away (D-031); the screens too (D-038). Still open for the reviewers: ask about gender at the first start? See the checklist in `docs/LANGUAGES.md`.
9. ✅ **DECIDED 2026-12-24: sending messages by email from the person's own Gmail first** (D-036); Telegram later, when someone can test it.
