# Touch to Gaze

A free app that helps people living with ALS/MND keep talking, for as long and as easily as possible, and in **their own voice** if they wish.

You touch buttons and type, and the app speaks. When touching gets harder, you go on with a switch, with small head movements or with your eyes. **The buttons stay in the same place,** so there is nothing to learn again. It works without internet, and your voice and camera picture stay on your device.

![The main screen: phrases on the left, the keyboard in the middle; "inw" offers "I need water"](docs/screenshots/touch-typing.png)

**[How to use it](docs/USER-GUIDE.md)** · **[Add your own words](docs/USER-GUIDE.md#adding-your-own-words-and-phrases)** · **[Starting the app](#starting-the-app)** · **[Privacy](#privacy)** · **[Help build it](CONTRIBUTING.md)**

> **Please read this first.** This is an early version. It is not a medical device, and it has not yet been tested by people living with ALS or by speech therapists. Always keep a second way to call for help, such as a bell or a call button. If you have a speech therapist, try it together.

## What it can do

| | |
| --- | --- |
| **Speak at once** | Buttons for what matters most: *Yes, No, Help now, Suction, Pain, Water*. |
| **Say anything** | Type a few first letters: `inw` becomes *I need water*. It learns how you talk, on your device. |
| **Your own words** | Change any phrase, add boards for your family, your meals or your football club, and share them. |
| **Your own voice** | Record phrases while you can, a few a day. Or make a voice from a few seconds of speech that says everything you type. |
| **Five ways to use it** | Touch, switch, head pointer, webcam gaze, or an eye tracker. |
| **Stay in touch** | Send emails by yourself, and read what your family writes, with their photos and videos. |
| **Listen** | Your music, radio and podcasts, chosen by you. |
| **Rest** | One large *Pause* button. Nothing happens by accident while you close your eyes. |
| **Languages** | English, and first drafts in German, French and Spanish. |

| | |
| --- | --- |
| ![Changing a button: the words, a recording, the colour, the place](docs/screenshots/edit-button.png) | ![Message bank: tips for recording your voice, a few phrases a day](docs/screenshots/message-bank-tips.png) |
| **Your own words.** Choose a button, then what to change. | **Your own voice.** A few phrases a day, with time to rest. |
| ![My voice: a board with every recording](docs/screenshots/my-voice-board.png) | ![An email from Anna, in large text, with Read aloud and Answer](docs/screenshots/messages-email.png) |
| **My voice.** Every recording on one board. | **Messages.** Large text, read aloud, answer. |
| ![Switch scanning: one row is lit up](docs/screenshots/switch-scan.png) | ![Webcam gaze: large areas that open into larger buttons](docs/screenshots/gaze-board-overview.png) |
| **With one switch.** The app lights up rows, then buttons. | **With your eyes.** Large areas open into larger buttons. |
| ![Paused: rest your eyes](docs/screenshots/pause.png) | ![Listen: music, radio and podcasts](docs/screenshots/listen.png) |
| **Pause.** Rest your eyes for as long as you like. | **Listen.** It goes quiet while you speak. |

## Your own words and phrases

**Settings → Boards & backup → Edit boards**, choose a button, choose *Change the words*, type, and *Save*. Every change can be undone. You can also make new boards, use recordings, and share a board with another family. The guide shows it [step by step, with pictures](docs/USER-GUIDE.md#adding-your-own-words-and-phrases).

## Starting the app

**There is no ready-made version to open yet.** For now, someone who is comfortable with a computer has to start it. A web address that anyone can open is the [most important next step](PLAN.md#before-inviting-families).

**You need** a computer (Windows, Mac or Linux) with Chrome or Edge, and internet for the set-up.

1. Install [Node.js](https://nodejs.org), version 22 or later.
2. On this page, choose **Code → Download ZIP**, and unpack it.
3. Open a terminal in that folder. On Windows: right-click in the folder, then *Open in Terminal*.
4. Type these lines, one after the other:

   ```bash
   npm install
   npm run voice-model
   npm run build
   npm run preview
   ```

   The second line downloads the offline voice, about 220 MB. For German, French and Spanish: `npm run voice-model -- de fr es`.
5. Open the address it shows, usually `http://localhost:4173`.
6. In the browser's address bar, choose **Install**. The app gets its own window and icon.

Next time, only `npm run preview` is needed. To go on, see [How to use it](docs/USER-GUIDE.md).

## Has it been tested?

| | |
| --- | --- |
| **Used by the developer** | Touch, typing, the head pointer, recording, the made voice, the German voice, email in both directions |
| **Checked by automatic tests** | More than 400 tests on every change, including that the settings and the other screens can be used with a switch alone |
| **Not yet tested** | By people living with ALS/MND or speech therapists. Webcam gaze with a real camera. Tablets, Chromebooks and slower laptops. German, French and Spanish by native speakers |

It is made for a screen that is wider than tall. Phones, and tablets held upright, don't work well yet.

**You can help** by [telling us](https://github.com/MrJanHorak/touch-to-gaze/issues/new/choose) what works and what doesn't. No programming needed. What you write there is public, so please leave out names, photos and medical details.

## Languages, regions and culture

The app starts in the browser's language if it has it. To change it, choose the 🌐 tile in *Settings*: it always shows the language's own name, so it can be found even from a language you can't read.

| Language | Regions | Status |
| --- | --- | --- |
| English | US | In use |
| German | Germany, Austria, Switzerland | **First draft**, not yet checked by native speakers and speech therapists |
| French | France, Belgium, Switzerland, Canada | **First draft**, not yet checked by native speakers and speech therapists |
| Spanish | Spain, Mexico, United States | **First draft**, not yet checked by native speakers and speech therapists |

A language changes everything together: app text, starter boards, phrases, recording ideas, keyboard, spelling help and the voice. Yes, No, Help, Suction, Pain, Speak and Pause stay in the same place in every language. Boards you have changed yourself are never overwritten.

**The word lists come with the app.** German, French and Spanish each have 60,000 words for spelling help and word suggestions. The right list loads by itself with the language and works without internet; there is nothing to download. Only the offline voice is a separate download ([Starting the app](#starting-the-app)).

**Phrases are written for each language, not translated word for word.** Some differences that matter:

- **Who you are talking to.** German, French and Spanish have two words for "you". The app always starts with the close form, *du*, *tu* and *tú*, because most talk is with family and friends. When a sentence also has a polite form, one tile above the board offers it: *Sie: Können Sie mir helfen*. Care buttons need neither, so they are right for whoever comes to help. Customs differ: in French-speaking care *vous* is [generally expected](https://arodes.hes-so.ch/record/15006/files/Loffeier_2024_vieillesse_le_langage_pour_ameliorer.pdf) between staff and patients, while in Quebec *tu* at a first meeting is [much more common](https://vitrinelinguistique.oqlf.gouv.qc.ca/25140/la-redaction-et-la-communication/protocole-et-activites-publiques/contextes-demploi-du-vouvoiement-et-du-tutoiement). The app itself says *du*, *tu* and *tú* to you as well.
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
| ![German: phrase board and QWERTZ keyboard with umlauts; "muede" has become "müde"](docs/screenshots/language-german.png) | ![Spanish: phrase board and keyboard with ñ and accents](docs/screenshots/language-spanish.png) |

## Privacy

Everything runs in the browser on your own device. There is no account, no server of ours and no usage statistics.

- **Camera:** off until you allow it. The picture is used for a moment to find your face or eyes. It is never saved or sent.
- **Your voice, your recordings and what you say** stay on the device. *Settings → Privacy* deletes them all.
- **The internet is used only for what you turn on:** messages, radio and podcasts. Each one asks first and says what is sent, and to whom.

The full rules are in [`docs/PRIVACY.md`](docs/PRIVACY.md).

## Help build it

Families, therapists, translators, testers and developers are all welcome: [`CONTRIBUTING.md`](CONTRIBUTING.md) says how to begin. What comes next is in [`PLAN.md`](PLAN.md).

**For developers:** React 19, TypeScript, Vite, Tailwind, zustand and IndexedDB. MediaPipe Face Landmarker for head and eyes, Kyutai Pocket TTS for the voice, both on the device. Boards use the [Open Board Format](https://www.openboardformat.org/). Every input method feeds one `InputManager`, so the layout and the safety rules are the same in all of them. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), and [`AGENTS.md`](AGENTS.md) for the rules of the code (for people and AI agents).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Lint, types, tests and build: run before every commit |
| `npm run voice-model -- de fr es` | Download the offline voice for these languages and verify it (without names: English) |
| `npm run language -- check de` | What a language still lacks (also `new` and `update`) |
| `node scripts/screenshots.cjs` | Take the pictures in the documentation again (how: in the file) |

To try the gaze layouts with a mouse: *Settings → Developer → Simulate gaze error*.

## Licence

[GPL-3.0-or-later](LICENSE): free to use, study, change and share. Versions you pass on must stay free in the same way.

## Hosting notes and credits

- Serve every page with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`, as `npm run dev` and `npm run preview` do. Without them the offline voice still works, on one CPU thread, several times slower.
- Run `npm run voice-model` before building, so the offline voice is served with the app.
- Credits: the offline voice uses Kyutai's Pocket TTS (CC BY 4.0) as exported to ONNX by thewh1teagle/pocket-tts-onnx.
- Spelling help uses English word lists from SCOWL, Copyright 2000-2016 by Kevin Atkinson (and the contributors named in its notice), via the `wordlist-english` package; see `node_modules/wordlist-english/Copyright` for the full permission notice.
- The German, French and Spanish word lists (`src/i18n/packs/*/words.json`) are made from [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer (data CC BY-SA 4.0), keeping only words accepted by the igerman98 dictionary (Björn Jacke, GPL-2.0 or GPL-3.0) for German and the *Dictionnaires orthographiques français* (Grammalecte / Dicollecte, MPL 2.0) for French, and the LibreOffice Spanish dictionary by RLA-ES (GPL-3.0, LGPL-3.0 or MPL 1.1) for Spanish. The lists are shared under CC BY-SA 4.0. `scripts/build-word-lists.py` rebuilds them.
