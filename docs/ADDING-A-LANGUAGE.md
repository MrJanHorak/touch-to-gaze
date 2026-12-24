# Adding a language

Thank you. Someone will be able to say "I love you" and "I can't breathe" in their own language because of this.

There are two kinds of work, and they can be two different people:

- **Words** (most of it): what people in your country really say. No programming. You write into a few text files, or into a table that someone else copies in.
- **A little setup** (half an hour): running a few commands and sending the result.

**If you only do words:** ask for a table by opening an [issue](https://github.com/MrJanHorak/touch-to-gaze/issues) with your language and region. If you'd rather correct German, French or Spanish than start a language, use the checklist in [LANGUAGES.md](LANGUAGES.md).

## Before you start

- You should speak the language as your own, or work with someone who does. Machine translation is fine as a first draft for the *app's text*, never for the *urgent phrases*.
- Try to find two people to check it: a speech therapist, and someone living with ALS/MND or a family member. You can start without them.
- This works well today for languages written left to right with an alphabet, with a word for one and a word for many. **Not ready yet:** right-to-left languages (Arabic, Hebrew), languages typed by choosing characters (Chinese, Japanese, Korean), and languages with more than two plural forms (Polish, Czech, Russian). These need changes to the app first: please open an issue and we'll plan it together.

## Step by step

You need [Node 22 or later](https://nodejs.org) and Git. The example is Italian; the German, French and Spanish folders show finished ones.

### 1. Start the language

```bash
git clone https://github.com/MrJanHorak/touch-to-gaze
cd touch-to-gaze
npm install
npm run language -- new it "Italiano" it-IT "Italia"
```

`it` is the two-letter code of the language, `it-IT` is language and region. This makes one folder, `src/i18n/packs/it/`. Everything about your language lives there. You don't need to change anything else.

### 2. The urgent phrases (`index.ts`, `care`)

Start here, while you are fresh. The English is written beside each line:

```ts
help: ['', ''], // 'Help now': 'I need help right now, please.'
```

The first is written on the button (about 12 letters fit best), the second is spoken:

```ts
help: ['Aiuto', 'Ho bisogno di aiuto subito, per favore.'],
```

- **Say it the way people say it**, not the way the English says it. A carer who has never seen the app must know at once what to do.
- **Avoid "you" on the care board** if your language has a familiar and a polite form. The person may be speaking to their daughter or to a new nurse. German uses *Bitte absaugen* ("suction, please"), which fits both.
- Use the words that carers in your country use for suction and repositioning. A nurse can tell you.
- The order and places of the buttons stay the same as in English, so nobody has to relearn them.

### 3. The family board and phrases (`index.ts`, `family`, `phrases`, `words`)

- The family board always uses the close form: *tu*, not *Lei*.
- `phrases`: at least 110 everyday sentences. Cover needs, comfort, greetings, love, and repairing a misunderstanding ("That's not what I meant"). **Don't translate the English list.** Imagine a day.
- If a sentence differs between the familiar and the polite "you", write both as `{familiar|polite}`:
  ```ts
  '{Puoi|Può} aiutarmi?'
  ```
  The app always starts with the first, and offers the second on one tile. Fill in `address` with the two words.
- If a word changes with the speaker's gender, write `[stanco|stanca]` and set `gendered: true`.

### 4. Ideas for the message bank (`say`, `yours`)

What would someone want to record in their own voice while they still can? Every topic needs at least one entry; about 15 to 20 is good. Think of your holidays, blessings, toasts, sayings, and how one comforts a child. These matter most to families.

### 5. The keyboard (`regions`, `quadrants`, `zones`)

- `keys`: three rows, as on the usual keyboard in your region, with letters like ò if they have a key.
- `extra`: a few signs beside the space bar. Between them, `keys` and `extra` need every letter from a to z, and `.` and `?`.
- `zones`: all letters, most frequent in your language first, for typing by eye.
- Missing accents can be filled in by the spelling help, so rare ones need no key.

More regions? Add them to `about.json` and `index.ts`, with only the words that differ:

```ts
'it-CH': { keys: [...], extra: "...", swaps: [['cellulare', 'natel']] },
```

### 6. The text of the app (`messages.json`)

English on the left, yours on the right. The app shows English for anything still empty, so you can do it in parts.

- Speak **to the person in the familiar form** (*tu*, *du*, *tú*), as in the phrases (D-038). They need help with many things, so keep it warm and equal: the app must not talk down to them.
- Plain words, short sentences. Tired eyes read this.
- Keep `{0}` and `{1}`: numbers and names go there. You may move them.
- Keep signs such as ▶ and ✓.

### 7. Emergencies (`about.json`)

`lastResort` holds six phrases that still work if the app itself has failed: yes, no, help, suction, can't breathe, pain. Copy them from your care board. Also set `voice` to the engine's name for your language, or leave `null`. The offline voice knows English, German, French, Spanish, Italian and Portuguese (`spanish`, `italian`, `portuguese`). Without it the device's own voice speaks, and *Make my voice* is not available.

### 8. Look at it

```bash
npm run language -- check it      # what is missing or looks wrong
npm run dev                       # then Settings → 🌐
```

Try the boards, type a few sentences, and open every part of the settings. Is anything cut off?

### 9. Spelling help (optional, more technical)

`scripts/build-word-lists.py` makes `words.json` from open word lists; its first lines explain how. Please name the sources and their licences in the README. Without it, typing works, but nothing is corrected and few words are suggested. If your language joins short words to the next one (*l'eau*) or builds long words from short ones (*Sauerstoffmaske*), add a line in `src/prediction/language.ts`.

### 10. Send it

```bash
npm run check                     # must pass
git checkout -b language-it
git add src/i18n/packs/it
git commit -m "Add Italian, first draft"
```

Then push to your own copy on GitHub and open a pull request. Say who wrote it, which region they are from, and who has checked it.

Your language is published as a **first draft** and says so on screen. It becomes "checked" (`"draft": false`) once a speech therapist and a person living with ALS/MND or a family member have been through the [checklist](LANGUAGES.md#how-to-check-a-language-no-programming-needed), with the urgent phrases checked by two people separately.

## Keeping it up to date

When the app gets new text, `npm run language -- update` adds the empty places to every language. The automatic check doesn't allow empty ones on `main`, so whoever adds text also adds a draft in every language, and native speakers correct it afterwards.

## What the automatic check looks at

Every text translated and every `{0}` in place; the same boards, cell by cell; labels short enough; at least 110 phrases; every recording topic; every letter on every keyboard; six emergency phrases. It cannot tell whether a sentence sounds right. Only you can.
