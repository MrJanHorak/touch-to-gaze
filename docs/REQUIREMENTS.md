# Requirements

Each requirement is traced to `claude.md` (the brief) and `docs/reasearch.md` (the evidence). Cite IDs in commits and PRs. Status: ✅ done · 🟡 partial · ⬜ not started.

## Access & layout

| ID | Requirement | Why (evidence) | Status |
| --- | --- | --- | --- |
| R-01 | One invariant layout across all input modes; board cell coordinates never move. | Abandonment is driven by usability and relearning; 30–75% of people with ALS develop some cognitive change. Muscle memory lowers load. | ✅ |
| R-02 | Five input modes share one store: `touch`, `switch`, `head`, `webcam-gaze`, `precision-dwell`. | Motor decline forces sequential access changes. | ✅ all five modes real (webcam gaze and head pointer via MediaPipe, 2026-12-15); needs testing with real users |
| R-03 | Head pointer: MediaPipe FaceLandmarker transformation matrix, 1-click centre calibration, EMA smoothing, tremor deadzone. | Head tracking is the usual step between switches and gaze. | ✅ `HeadPoseDriver`, `src/vision/headPose.ts` (auto-centre + Settings re-centre); One Euro smoothing, steadiness setting, sticky targets, larger-key option (D-021) |
| R-04 | Never a dense QWERTY under webcam gaze; use Quadrant Zoom (2-step) or 4–8 Look Zones. | RGB webcams: ~3–4.2° error → ~7–9 cm targets at 60 cm. | ✅ |
| R-05 | Target sizing derived from angular error × viewing distance; dev overlay shows targets that are too small. | `60 cm × tan(θ)` geometry in the research. | ✅ |
| R-05a | Phrase board must also be usable under webcam gaze (cells are ~4 cm on a laptop, need ~7 cm). | Same geometry. | ✅ board quadrant zoom (`src/obf/quadrants.ts`, `PhraseGrid`); needs a test with real webcam gaze |

## Ocular comfort & Midas touch

| ID | Requirement | Why | Status |
| --- | --- | --- | --- |
| R-06 | Dwell timer 300–1500 ms (default 500) with radial/border progress ring. | Standard dwell selection; adjustable for fatigue. | ✅ |
| R-07 | Persistent oversized Pause tile; wake needs a deliberate hold **and** a confirm in the opposite corner. | Prevents accidental selection while resting, blinking or listening. | ✅ |
| R-08 | No repeat-fire while staring; no selection of whatever appears under the gaze after a selection; rest areas never select. | Midas-touch problem. | ✅ |
| R-09 | Glare-reducing dark theme by default. | Light-induced pupil constriction, dry eye. | ✅ |
| R-10 | Optional auditory feedback (soft click + quiet spoken preview). | Cuts look-away verification by more than half in eye-typing trials. | ✅ |
| R-11 | Brief tracking dropouts (blink, ptosis, dropped frames) neither reset nor advance dwell. | Ptosis and dry eye cause intermittent tracking. | ✅ dwell grace + tracker side: gaze holds the last point 400 ms, one-eye fallback for ptosis, auto-pause after N s (`GazeDriver`) |
| R-12 | Zero touch-only traps: every setting operable by switch and gaze. | Users lose touch before they lose the need to change settings. | ✅ settings built only from Tiles; Stage 3 audits |

## Speed

| ID | Requirement | Why | Status |
| --- | --- | --- | --- |
| R-13 | Abbreviation expansion (`i n w` / `inw` → "I need water") fully offline, plus word completion and local learning. | SpeakFaster: −57% motor actions, 20–30 WPM vs ~7–10 WPM. | ✅ + learns the person's words and word order, next-word prediction, slip-aware auto-correct with undo (D-021) |
| R-14 | Optional BYOK LLM expansion behind `ExpansionProvider`, with consent. | Better expansions when online. | ⬜ Stage 2+ |

## Voice

| ID | Requirement | Why | Status |
| --- | --- | --- | --- |
| R-15 | Offline-first PWA; speaking always works with no network. | Hospitals, transit, outages. | ✅ (service worker + device voice) |
| R-16 | `VoiceEngine` abstraction with automatic fallback (cloud → local → device). | Never leave the user voiceless. | ✅ manager; engines below |
| R-17 | Offline own voice, streaming, cancellable; the person's voice made on the device from a short sample. | Own voice, offline, free, no cloud step for families. | 🟡 Pocket TTS engine, in-app voice making (recordings or an old video/voicemail), speed check, fallback built (D-020); not yet heard on real hardware |
| R-18 | `elevenlabs-byok` streaming for Impact Program / Bridging Voice users; auto-fallback offline. | Free Pro licences exist for people with ALS. | ⬜ Stage 2 |
| R-19 | Message banking: record/upload clips, bind to board buttons, "my voice" badge, instant playback. | Authentic laughter, "I love you". | ✅ record/import, guided library + daily goal, auto-link to matching buttons and typed messages, export (D-015); own-words recordings not yet on a board |

## Privacy & consent

| ID | Requirement | Why | Status |
| --- | --- | --- | --- |
| R-20 | Camera frames and landmarks processed locally only; pass the raw unmirrored video to MediaPipe, mirror only the preview. | Biometric law (BIPA, GDPR Art. 9); correct left/right blendshapes. | ✅ `MediaPipeTracker` reads the raw `<video>`; preview mirrored with CSS; CSP blocks all outside requests (D-011) |
| R-21 | Explicit informed consent before any cloud key is used; keys stored locally only. | BIPA / GDPR. | ⬜ Stage 2 |
| R-22 | Post-mortem / legacy voice preference recorded at setup, revocable. | Families face ambiguity otherwise. | ✅ D-023 |
| R-23 | One-tap "Delete all local voice clips & keys" (with confirm). | Data sovereignty. | ✅ |

## Portability

| ID | Requirement | Why | Status |
| --- | --- | --- | --- |
| R-31 | Everything personal can be saved to one file and restored on another device without technical help beyond choosing a file. | A lost device must not mean a lost voice. | ✅ D-026 |
| R-24 | Boards are Open Board Format `open-board-0.1`; `.obf` and `.obz` import/export round-trip including audio. | No vendor lock-in; boards travel between apps. | ✅ D-027 (pictures are kept in the file but not shown yet) |
| R-33 | People can use the app in their own language, with phrases that fit their culture, not a word-for-word translation. | Studies show lists don't carry over by translation. | 🟡 German, French and Spanish first drafts built, waiting for native-speaker review (D-030, `docs/LANGUAGES.md`) |
| R-34 | The screen never goes dark by itself while the app is open. | Looking and head movement don't count as activity for the device, and the person may not be able to wake it. | ✅ *Settings → Timing → Keep the screen on*, on by default |
| R-32 | The person can change their own boards, in every input mode, without a helper; nothing they change is ever lost for good. | Their words, their choice. | ✅ D-027 |

## Autonomy (D-019)

| ID | Requirement | Why | Status |
| --- | --- | --- | --- |
| R-25 | The person can choose and control music, radio, podcasts and video themselves, from the same layout and with every input mode. | Long hours alone; dignity and choice. Established AAC suites (Grid 3, TD Control) include this. | 🟡 own music and radio (D-028), podcasts (D-032); video to do |
| R-26 | While watching, controls stay out of the way: hidden until a deliberate gesture (long look at a corner or the two-step wake), so watching never presses anything. | Midas touch; Windows eye control pauses for the same reason. | ⬜ |
| R-27 | Help and Pause stay reachable on top of any media or site, at fixed positions. | Safety must never depend on leaving a video. | ⬜ |
| R-28 | The person can write messages and email with the app's keyboard and prediction, and send them themselves. | Independence and privacy. | 🟡 email from their own Gmail (D-036), reading and answering (D-037); works with a real account (2026-12-24) |
| R-29 | Messages and media choices are private: not shown to or approved by caregivers, not logged. | Personhood. | ⬜ |
| R-30 | Each networked service is opt-in, named on a consent screen, and added to the CSP in the same change (D-011). | Privacy rule 4. | ⬜ |

