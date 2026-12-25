# Helping with Touch to Gaze

Thank you for being here. You don't need to be a programmer. What this project lacks most is the experience of people who live with ALS/MND, their families and their therapists.

## If you live with ALS/MND, or care for someone who does

Try it, for as long as it is comfortable, and tell us:

- What was easy? What was tiring or confusing?
- What did you want to say, and couldn't, or not fast enough?
- What would you change first?

Use the [feedback form](https://github.com/MrJanHorak/touch-to-gaze/issues/new/choose). A single sentence helps. **It is public:** please leave out names, photos, recordings and medical details. You can stop at any time, and you never owe a reason.

Please don't give up a communication aid that works for you to test this one.

## If you are a speech therapist or work in care

- Are the phrases on the first board the right ones? What is missing?
- Are the times, sizes and pauses right for people who tire quickly?
- Does a board shared from here open in the software you use?

## If you speak German, French, Spanish or another language

- **Check a draft:** the checklist is in [`docs/LANGUAGES.md`](docs/LANGUAGES.md).
- **Add a language:** [`docs/ADDING-A-LANGUAGE.md`](docs/ADDING-A-LANGUAGE.md).

## If you write code

1. Read [`AGENTS.md`](AGENTS.md): the rules that keep the app safe for someone who can only use their eyes. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) is the map.
2. Choose something from [`PLAN.md`](PLAN.md) or the issues. For anything larger, open an issue first, so nobody works for nothing.
3. ```bash
   npm install
   npm run dev
   ```
4. Try your change with touch, with a switch (*Settings → Input → Switch scan*, then the space bar) and with *Webcam gaze* plus *Developer → Simulate gaze error*.
5. `npm run check` must pass. Then open a pull request.

The rules that matter most:

- **Nothing may need a touch.** Everything you can choose is a `Tile`.
- **Buttons don't move.** People find them by memory.
- **Speaking works without internet,** always.
- **Nothing leaves the device** unless the person has agreed on a screen that says what and to whom. No usage statistics.
- **Plain, kind words.** The app never blames, hurries or nags.

By contributing you agree that your work is shared under the [GPL-3.0-or-later](LICENSE).

## How we treat each other

See the [code of conduct](CODE_OF_CONDUCT.md). In short: with patience. Some people here type with their eyes, and some have very little time.
