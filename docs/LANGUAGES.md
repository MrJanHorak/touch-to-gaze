# Language packs: evidence and plan

Status: proposal (D-029). Nothing here is built yet. Researched 2026-12-24.

## What the evidence says

- **Word lists do not carry over by translation.** Soto & Tönsing (2024, *AAC* 40:1) compared core word lists in English, Korean, Spanish and Sepedi and concluded that lists from one language should not be assumed to be translatable. They did find a small set of shared concepts that is a sensible starting point. https://repository.up.ac.za/handle/2263/93384 (mostly about children and general AAC, not ALS)
- **Culture changes phrases even within English.** In South African intensive care (Kuyler & Johnson, 2021; 10 patients, 30 nurses), suggested changes to a US board included "I love you" → "I appreciate you", "light-headed" → "dizzy", "physical therapist" → "physiotherapist". https://repository.up.ac.za/bitstream/handle/2263/78870/Kuyler_Patient_2021.pdf
- **Patients and helpers want different things.** In the same study patients stressed "I can't talk", "I am frustrated" and asking questions; nurses more often suggested manners and basic care. In a study of 38 people about motor neurone disease (Oosthuizen, 2015), relatives rated needs and wants above social closeness. So people living with ALS must have the deciding say. https://repository.up.ac.za/handle/2263/53453
- **Boards have been adapted elsewhere,** e.g. Arabic and Persian boards in trials reviewed by Cochrane (2021, CD013379).
- **What we did not find:** a study of which phrases people with ALS use, compared across countries. The largest ALS phrase collection we know (Boston Children's Hospital) is American English and copyrighted; use it as background only.

## What a pack holds

| Part | Today (English) | For a new language | Difficulty |
| --- | --- | --- | --- |
| Screen text | written into the components | move to one text file per language | one large, careful refactor, once |
| Boards | 2 starter boards | written and reviewed by native speakers; Yes / No / Help / Suction / Pain keep their places | small amount, highest care |
| Phrase and message-bank library | about 120 + 340 phrases | adapted, not translated; politeness (tu / vous, du / Sie) chosen by the person | medium |
| Keyboard | QWERTY, A–Z groups | layout and letter groups with accents (AZERTY, QWERTZ, ñ, ß); slip-aware spelling uses the layout | small for Latin alphabets |
| Word list for spelling and completion | SCOWL | `wordfreq` data: 40+ languages, CC BY-SA 4.0 (credit needed) | small; long German or Finnish words need care |
| Abbreviations ("i n w") | English letter sounds | works for Latin alphabets; sound-alikes per language | small |
| Own voice, offline | Pocket TTS English | same engine has Spanish, French, German, Italian, Portuguese and Hebrew | small in code; each needs its own model download and a listening test |
| Fallback voice | device voice | device voice in that language, if installed | small |

## How hard, by group

1. **Easiest: Spanish, French, German, Italian, Portuguese.** Same alphabet family, and the person can keep their own voice offline.
2. **Medium: Dutch, Polish, Czech, Nordic languages.** Everything works except the offline own voice; recordings and the device voice are used until a model exists.
3. **Hard: Hebrew, Arabic.** Right-to-left layout. Hebrew has an own-voice model; Arabic does not.
4. **Hardest: Chinese, Japanese, Korean.** Need another way of typing (choosing characters from sounds) and their own research.

## Rules

- Native speakers decide: at least a speech therapist and a person living with ALS/MND (or a family member) sign off a pack. Until then it is marked "draft" on screen.
- Urgent phrases are checked by two people, separately. A wrong word there is a safety problem.
- Region matters: es-MX and es-ES, pt-BR and pt-PT are separate packs that may share parts.
- Two languages at once is a real need (home and hospital): the language is a property of each board, so a second-language board can speak with the right voice.
- A pack is data, no code, so volunteers can write one in a spreadsheet and we can check it automatically.

## Order of work

1. Move all screen text into one file; tests fail if a text is missing.
2. Define the pack format and make English the first pack (proves nothing is lost).
3. One pilot language with reviewers.
4. Voice per language; then a second language on the same device.
