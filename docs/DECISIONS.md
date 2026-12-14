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
