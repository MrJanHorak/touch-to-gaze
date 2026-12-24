# Touch to Gaze

An offline-first communication aid (AAC) for people living with ALS/MND. One layout carries you from **touch → switch → head pointer → webcam gaze → eye tracker**, so you never have to relearn where things are as your abilities change. The goal is to keep you talking for as long and as easily as possible, ideally in **your own voice**.

> **Status: early prototype, Stage 2 in progress.** Head pointer and webcam gaze are new and have not yet been tried with a real face and camera. Not a medical device and not yet tested with people living with ALS. Use it alongside your speech-language pathologist, never as your only way to call for help.

![Touch mode: phrase board on the left, keyboard on the right, "inw" expanded to "I need water"](docs/screenshots/touch-typing.png)

## What works today

| Area | Status |
| --- | --- |
| **Touch** | Tap any tile. Phrase tiles speak immediately; the keyboard builds a message you speak with *Speak*. |
| **Switch scanning** | 1 switch (auto-scan) or 2 switches (step / select), with debounce and key-repeat protection. Space and Enter act as switches. |
| **Head pointer** | Real camera tracking with MediaPipe. Turn your head to move the pointer and look at a tile to select it. Centres itself automatically. Adjustable range and a left/right flip. *Needs testing with real users.* |
| **Webcam gaze** | Eye tracking with an ordinary webcam. A short calibration (look at 5 or 9 dots) starts by itself the first time and reports its accuracy. After that it is remembered, separately for each position you use (wheelchair, bed, recliner, up to four). Each session starts with one dot that picks the right one; a full calibration only runs for a position it hasn't seen before, and small drift corrects itself as you select tiles. Keeps working with one drooping eyelid, rides through blinks, and pauses itself if it can't see your eyes for a while. The phrase board and keyboard zoom in two large steps to suit webcam accuracy. *Needs testing with real users.* |
| **Eye tracker / dwell** | Works with any IR eye tracker or pointing device that moves the system pointer. |
| **Fast typing** | Type first letters (`inw`) and pick *I need water*. Word completion learns from what you say, on the device. |
| **Voice** | The device's built-in voice, offline. **Message bank:** record phrases in your own voice while you can, a few a day, guided by a list of over 300 phrases across 17 topics (everyday words, care needs, love and names, humour, sounds, legacy messages and more). Recordings play automatically on matching board buttons (marked *● my voice*) and when you type the same words, every recording is on the **My voice** board (side tile, same place in every mode), and they can be exported as WAV files. **Your own voice:** *Make my voice* builds a voice from a few seconds of your speech, on the device, and speaks everything you type with it. |
| **Listen** | Your own music, internet radio and podcasts, chosen by yourself in every input mode. It goes quiet while you speak. Podcasts go on where you stopped. |
| **Messages** | Send what you wrote as an email, by yourself, to people you chose, from your own Gmail. If you like, their emails also appear in the app: large text, photos, short videos, read aloud, answer. A helper [sets it up once](docs/EMAIL-SETUP.md). *Works with a real Gmail account; not yet tried by people living with ALS.* |
| **Safety** | Large, always-visible *Pause*. Waking needs a hold and then a confirm in the opposite corner. Several layers stop accidental selections while you are just looking around. |
| **Offline** | Installable app (PWA). Boards, keyboard, prediction, device voice and the camera models work with no network. |

### Screenshots

| | |
| --- | --- |
| ![Switch scanning highlights one row of the phrase board](docs/screenshots/switch-scan.png) | ![Webcam gaze: the phrase board as four large areas, and the keyboard as four letter groups](docs/screenshots/gaze-board-overview.png) |
| **Switch scanning:** rows, then tiles. Same layout as touch. | **Webcam gaze, step 1:** the board becomes four large areas, each a miniature of its phrases. |
| ![Webcam gaze: one area zoomed to four big phrase tiles, letters A–G large](docs/screenshots/gaze-board-zoomed.png) | ![Settings for the head pointer: allow camera, centre, head movement range, flip](docs/screenshots/settings-head-pointer.png) |
| **Webcam gaze, step 2:** the chosen area fills the board, with every phrase in the same relative position. | **Settings** are built from the same large tiles, so they work with gaze and switches too. |
| ![Gaze calibration: one dot at a time, with a warning when the eyes can't be seen](docs/screenshots/gaze-calibration.png) | ![Settings for webcam gaze: allow camera, calibrate, 5 or 9 dots, pause after lost tracking](docs/screenshots/settings-webcam-gaze.png) |
| **Gaze calibration:** look at each dot. It warns if it can't see your eyes and stops early rather than wearing you out. | **Webcam gaze settings:** calibrate again, fewer dots for tired days, and how soon to pause when tracking is lost. |
| ![Settings, Positions: saved calibrations for In bed and Wheelchair, names to pick from, recalibrate, new position, forget](docs/screenshots/settings-gaze-positions.png) | |
| **Positions:** one calibration per place you use the app. Names are picked, never typed. | |
| ![Paused: rest your eyes; hold Wake then Confirm to resume](docs/screenshots/pause.png) | |
| **Pause:** rest your eyes without selecting anything. | |
| ![Message bank: before you start, tips and how many phrases a day](docs/screenshots/message-bank-tips.png) | ![Message bank: the phrase Yes with Record, Import a file, Later, Not for me](docs/screenshots/message-bank-prompt.png) |
| **Message bank tips:** little and often, with a daily goal you choose. | **Recording:** one phrase at a time, with coaching. Import from a handheld recorder too. |
| ![Message bank topics: 17 topics with how many are recorded](docs/screenshots/message-bank-topics.png) | ![Message bank: That's 5 today. Well done. Rest your voice now.](docs/screenshots/message-bank-rest.png) |
| **Topics:** pick one, or let today's mix choose the most useful first. | **Rest:** after the day's goal it suggests stopping, without forcing it. |
| ![My voice board: every recording, own-words ones in brown, Yes No Back Snooze Speak in their usual places](docs/screenshots/my-voice-board.png) | |
| **My voice:** every recording one look away. Yes, No, Snooze and Speak stay where they always are. | |

## Languages, regions and culture

The app starts in the browser's language if it has it. To change it, choose the 🌐 tile in *Settings*: it always shows the language's own name, so it can be found even from a language you can't read.

| Language | Regions | Status |
| --- | --- | --- |
| English | US | In use |
| German | Germany, Austria, Switzerland | **First draft**, not yet checked by native speakers and speech therapists |
| French | France, Belgium, Switzerland, Canada | **First draft**, not yet checked by native speakers and speech therapists |
| Spanish | Spain, Mexico, United States | **First draft**, not yet checked by native speakers and speech therapists |

A language changes everything together: app text, starter boards, phrases, recording ideas, keyboard, spelling help and the voice. Yes, No, Help, Suction, Pain, Speak and Pause stay in the same place in every language. Boards you have changed yourself are never overwritten.

**The word lists come with the app.** German, French and Spanish each have 60,000 words for spelling help and word suggestions. The right list loads by itself with the language and works without internet; there is nothing to download. Only the offline voice is a separate download (`npm run voice-model -- de fr es`).

**Phrases are written for each language, not translated word for word.** Some differences that matter:

- **Who you are talking to.** German, French and Spanish have two words for "you". The app always starts with the close form, *du*, *tu* and *tú*, because most talk is with family and friends. When a sentence also has a polite form, one tile above the board offers it: *Sie: Können Sie mir helfen*. Care buttons need neither, so they are right for whoever comes to help. Customs differ: in French-speaking care *vous* is [generally expected](https://arodes.hes-so.ch/record/15006/files/Loffeier_2024_vieillesse_le_langage_pour_ameliorer.pdf) between staff and patients, while in Quebec *tu* at a first meeting is [much more common](https://vitrinelinguistique.oqlf.gouv.qc.ca/25140/la-redaction-et-la-communication/protocole-et-activites-publiques/contextes-demploi-du-vouvoiement-et-du-tutoiement). The app itself speaks to you politely (*Sie*, *vous*, *usted*).
- **Who is speaking.** In French and Spanish, *fatigué* or *fatiguée*, *cansado* or *cansada* depends on the speaker, so you choose once.
- **Love has more than one phrase.** In German, *Ich liebe dich* is mostly for a partner. The family board says *Ich hab dich lieb*, for children, parents and friends.
- **Asking for care.** German requests such as *Bitte absaugen* (suction, please) are short, polite and right for everyone.
- **The same word can mean something else next door.** *Dîner* is the evening meal in France but [the midday meal in Belgium, Switzerland and Quebec](https://vitrinelinguistique.oqlf.gouv.qc.ca/redirection/ficheuid/26511882), where the evening meal is *souper*. A *Sessel* is an armchair in Germany and [an ordinary chair in Austria](https://de.wiktionary.org/wiki/Sessel).
- **Everyday words.** Pillow: *Kissen*, in Austria *Polster*. Mobile phone: *portable*, *GSM* (Belgium), *natel* (Switzerland), *cellulaire* (Canada). Hospital: *Krankenhaus*, in Switzerland *Spital*. Glasses: *gafas* in Spain, *lentes* in Mexico and the United States.
- **How one asks about the day.** Spain says *¿Cómo te ha ido hoy?*, Mexico *¿Cómo te fue hoy?*
- **Spelling.** Switzerland writes [ss, never ß](https://ata-divisions.org/GLD/wp-content/uploads/Deutsch-ist-nicht-gleich-Deutsch-Rainer-Dykowski.pdf); its keyboard and spelling help do the same. Accents, umlauts and the capitals of German nouns are filled in as you type: `muede` → *müde*, `jai` → *j'ai*.
- **Dialect is yours.** No computer voice speaks your Swiss German, Bavarian or Québécois. The message bank asks for phrases just as you really say them.

**Want to help?** No programming needed for either:

- **Check German, French or Spanish:** the checklist is in [`docs/LANGUAGES.md`](docs/LANGUAGES.md).
- **Add your language:** step by step in [`docs/ADDING-A-LANGUAGE.md`](docs/ADDING-A-LANGUAGE.md). It starts with one command: `npm run language -- new it "Italiano" it-IT "Italia"`.

| | |
| --- | --- |
| ![German: phrase board and QWERTZ keyboard with umlauts; "muede" has become "müde"](docs/screenshots/language-german.png) | ![Language settings in French: language, region, masculine or feminine](docs/screenshots/language-settings-french.png) |

## Try it

Needs Node 22 or later.

```bash
npm install
npm run dev
```

Open the printed URL.

- **Webcam gaze:** *Settings → Input → Webcam gaze → Allow camera*. Calibration starts when your face is found: look at each dot until it moves. Next time, a single dot checks it's still right. Sit about 60 cm away with light on your face. Calibrate again any time from the same screen.
- **Gaze layouts with a mouse:** *Settings → Developer → Simulate gaze error*, then hover over tiles without clicking.
- **Head pointer:** *Settings → Input → Head pointer → Allow camera*. Look at the middle of the screen for a second to centre, then turn your head. If the pointer moves the wrong way, turn on *Flip left/right*.
- **Switch:** *Settings → Input → Switch scan*. Press Space to start and select. With 2 switches, Space moves on and Enter selects.
- **Message bank:** *Settings → Voice → Record messages in my voice*. Start with the tips, then record a few. Each kept recording plays on any board button with the same words.
- **Pause:** the big *Pause gaze* tile. To wake, hold on *Wake*, then select *Confirm* in the bottom-left.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server (copies the MediaPipe runtime into `public/` first) |
| `npm test` | Unit tests (Vitest) |
| `npm run voice-model` | Once, with internet: download the English offline voice (Kyutai Pocket TTS, CC BY 4.0) into `public/models/` and verify it (D-020) |
| `npm run voice-model -- de fr es` | The same for German, French and Spanish (name only the ones you need) |
| `npm run language -- check de` | What a language still lacks (also `new` and `update`) |
| `npm run check` | Typecheck, tests and production build: run before every commit |
| `npm run build` | Production build with an offline service worker |

## Privacy

Everything runs in the browser on your own device. There is no server, no account and no analytics. Messages leave it only if you set up *Send* and choose to send one.

- **Camera:** off until someone turns on *Allow camera*. While it is on, a mirrored preview stays on screen. Video and face data are processed in memory only, never saved or sent. Only the gaze calibration is saved (a set of numbers, no images), so you don't have to repeat it. Turning the camera off deletes it.
- **No outside requests:** the page only allows network requests to its own site and, only after you say yes, to the radio directory (Radio Browser) and the podcast directory (Apple), and to your own email script at Google. This also blocks the usage statistics that Google's MediaPipe library would otherwise send.
- **Voice recordings, keys and gaze calibration** stay on the device. *Settings → Privacy* deletes them all.

The full rules are in [`docs/PRIVACY.md`](docs/PRIVACY.md).

## Roadmap

1. **Stage 1: layout, input and safety** ✅
2. **Stage 2: vision and voice** (in progress)
   - ✅ Camera consent, offline face model, head pointer
   - ✅ Webcam eye gaze with calibration, and handling for drooping eyelids and lost tracking
   - ✅ Saved calibrations for each position (wheelchair, bed, recliner)
   - ⬜ Testing both camera modes with real users
   - ✅ Your own voice on the device (Pocket TTS); ⬜ optionally ElevenLabs with your own key
   - ✅ Message banking: guided phrase list, a few a day, record or import, plays on matching buttons, export as WAV
   - ✅ My voice board with every recording
   - ✅ Wishes for your voice data after death
   - ✅ Backup and restore, own music, radio and podcasts
   - ✅ Sending, reading and answering emails
   - ✅ German, French and Spanish first drafts; ⬜ checked by native speakers
3. **Stage 3: accessibility audit:** ✅ board editor and board sharing (`.obf` / `.obz`); ⬜ screen-reader pass and a usability session with an SLP and people living with ALS/MND

Details and open questions are in [`PLAN.md`](PLAN.md).

## How it is built

React 19, TypeScript, Vite, Tailwind, zustand and IndexedDB. Face tracking uses MediaPipe Face Landmarker, served from the app itself. Boards use the [Open Board Format](https://www.openboardformat.org/), so they can move to and from other AAC apps.

Every input method feeds one `InputManager`, which owns dwell, scanning and the single activation gate. That is how the layout stays identical across modes and the safety rules apply to all of them. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## For contributors and AI agents

Start with [`AGENTS.md`](AGENTS.md), then [`PLAN.md`](PLAN.md). Requirements are in [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md), decisions in [`docs/DECISIONS.md`](docs/DECISIONS.md), and the underlying research in [`docs/reasearch.md`](docs/reasearch.md).

## Licence

GPL-3.0-or-later (see `package.json`).

## Hosting notes

- Serve every page with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`, as `npm run dev` and `npm run preview` do. Without them the offline voice still works, on one CPU thread, several times slower.
- Run `npm run voice-model` before building, so the offline voice is served with the app.
- Credits: the offline voice uses Kyutai's Pocket TTS (CC BY 4.0) as exported to ONNX by thewh1teagle/pocket-tts-onnx.
- Spelling help uses English word lists from SCOWL, Copyright 2000-2016 by Kevin Atkinson (and the contributors named in its notice), via the `wordlist-english` package; see `node_modules/wordlist-english/Copyright` for the full permission notice.
- The German, French and Spanish word lists (`src/i18n/packs/*/words.json`) are made from [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer (data CC BY-SA 4.0), keeping only words accepted by the igerman98 dictionary (Björn Jacke, GPL-2.0 or GPL-3.0) for German and the *Dictionnaires orthographiques français* (Grammalecte / Dicollecte, MPL 2.0) for French, and the LibreOffice Spanish dictionary by RLA-ES (GPL-3.0, LGPL-3.0 or MPL 1.1) for Spanish. The lists are shared under CC BY-SA 4.0. `scripts/build-word-lists.py` rebuilds them.
