# AGENTS.md — Touch to Gaze

Universal instructions for any coding agent (Claude, Codex, Copilot, Cursor, Gemini, …) and for human contributors. `claude.md` holds the original product brief; **this file is canonical for how to work in the repo.**

## What this is

An offline-first Progressive Web App that helps people living with ALS/MND keep communicating for as long, and as easily, as possible — ideally in their own voice. One layout carries the user from touch → switch scanning → head pointer → coarse webcam gaze → infrared eye tracker without relearning button positions.

Who it serves: people with ALS/MND (often fatigued, sometimes with cognitive change), their caregivers, and SLPs who set it up. Assume the user may be exhausted, have dry eyes, and be unable to use a mouse or touch.

## Read before changing anything

| Doc | Why |
| --- | --- |
| `PLAN.md` | Staged roadmap, current status, open decisions. **Update it when you finish or change work.** |
| `docs/REQUIREMENTS.md` | Numbered clinical/UX requirements (R-xx) traced to the research. Cite R-ids in PRs. |
| `docs/ARCHITECTURE.md` | Module map, data flow, extension points (new input drivers, voice engines). |
| `docs/PRIVACY.md` | Biometric/voice data rules. Non-negotiable. |
| `docs/DECISIONS.md` | Why things are the way they are (ADR log). Add an entry for any significant choice. |
| `docs/reasearch.md` | The underlying clinical and technical research (filename typo is intentional history). |

## Commands

```bash
npm install
npm run dev        # Vite dev server
npm run lint       # eslint: hooks, forgotten promises, layering rules
npm run typecheck  # tsc -b
npm test           # vitest (unit tests for pure logic)
npm run build      # typecheck + production build + service worker
npm run check      # lint + typecheck + tests + build — run before every commit; GitHub runs it on every push
```

Node 22+. No backend. No environment variables required.

## Non-negotiables (break one of these and the change is wrong)

1. **Single invariant layout (R-01).** Never create a separate screen per input mode. Region positions and board cell coordinates are identical in every mode. Only the *keyboard region's contents* may adapt to input precision.
2. **Every selectable thing is a `Tile` (or uses `useTarget`).** Raw `<button onClick>` / sliders / dropdowns / text inputs bypass dwell, scanning, snooze and scope — they create touch-only traps (R-12). If you need a new control, compose it from Tiles (see `components/settings/controls.tsx`). `noTouchTraps.test.tsx` enforces this; add new screens to it. Only exception: `LastResort.tsx`, shown when the app itself has failed.
3. **All activations go through `InputManager.activate()`.** That is the single gate enforcing scope (modals) and snooze. Don't call action functions from DOM events directly.
4. **No dense QWERTY in `webcam-gaze` mode (R-04).** Coarse gaze gets Quadrant Zoom or Look Zones only.
5. **Midas-touch safety (R-06–R-08).** Preserve: dwell lock until exit, exit-rect suppression after a selection, rest areas (`data-rest`), two-step wake, destructive actions need a confirm placed *away* from where the user is looking.
6. **Offline first (R-15).** Core phrases, keyboard, prediction and a device voice must work with zero network. Anything networked must degrade silently to an offline path.
7. **Privacy (docs/PRIVACY.md).** Camera frames and landmarks never leave the device. No analytics, no telemetry, no third-party requests without explicit opt-in. API keys are user-supplied, stored locally, never hardcoded, never logged.
8. **Verify real APIs before using them.** For `@mediapipe/tasks-vision`, `pocket-tts-onnx`, `webeyetrack`: read the installed `node_modules/**/*.d.ts` first. Do not write imports from memory.
9. **Open Board Format stays portable.** Boards are `open-board-0.1`. App-specific data goes in `ext_ttg_*` fields; unknown `ext_*` fields must survive a round-trip.

## Code conventions

- TypeScript strict (`noUncheckedIndexedAccess` on). No `any` without a comment explaining why.
- Pure logic (dwell, scanning, geometry, prediction, OBF parsing) lives in framework-free modules with unit tests beside them (`*.test.ts`). UI components stay thin.
- Layers (enforced by `eslint.config.js`): screens reach storage only through `src/state`; `prediction`, `obf`, `messageBank`, `media`, `backup`, `types` and `storage` never import app state; nothing below the screens imports a component.
- New full-screen parts get their own `ErrorBoundary` in `App.tsx` and an entry in `state/recovery.ts` (D-025).
- State: one zustand store (`src/state/store.ts`). User-visible behaviour lives in `src/state/actions.ts` so every input mode triggers identical logic.
- Tailwind v4 with theme tokens in `src/index.css` (`ink`, `panel`, `tile`, `text`, `muted`, `accent`, `scan`, `danger`). Dark, low-glare by default; avoid pure white and saturated large areas.
- Every text a person can see or hear goes through `t('English text', …)` from `src/i18n` (`msg('…')` in module-level tables, `tn(one, many, n)` for counts). Whole sentences only, never glued from parts. Then run `npm run language -- update` and fill in the empty texts in every `src/i18n/packs/*/messages.json`; the test names what is missing. Starter phrases and boards live in the packs (D-030).
- Copy is plain, short and kind. Errors never blame the user. Nothing flashes.
- Comments explain *why* (clinical reason, research figure), not *what*.

## Definition of done

- [ ] `npm run check` passes.
- [ ] New pure logic has unit tests; behaviour changes to dwell/scan/snooze have tests.
- [ ] Works in **all five input modes** — try touch, switch (Space/Enter), and webcam-gaze with *Developer → Simulate gaze error* on.
- [ ] Nothing new is reachable only by mouse/touch.
- [ ] Works with the network disabled (DevTools → Offline) if it is on the speaking path.
- [ ] What people see has changed? `docs/USER-GUIDE.md` still fits, and its pictures are renewed (`scripts/screenshots.cjs`).
- [ ] `PLAN.md` updated; `docs/DECISIONS.md` entry if a design choice was made.

## Git

Small, focused commits with imperative messages referencing requirements, e.g. `Add head-pose driver (R-03)`. Never commit `.env`, API keys, voice recordings or personal boards.
