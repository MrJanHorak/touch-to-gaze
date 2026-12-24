# Languages, regions and culture

Status (2026-12-24, D-030): app text in every language, and **first drafts of German, French and Spanish**, are built. No draft has been checked by a native speaker, a speech therapist or a person living with ALS/MND yet. The app says so on screen until they have.

| Language | Regions | Keyboard | Own voice offline | Checked by |
| --- | --- | --- | --- | --- |
| English | US | QWERTY | tested by the owner | in use |
| German | Germany, Austria, Switzerland | QWERTZ with ä ö ü (ß except in Switzerland) | tested by the owner, also with a voice made from English speech | nobody yet |
| French | France, Belgium, Switzerland, Canada | AZERTY; QWERTZ (Switzerland); QWERTY (Canada); é è à ç have keys | model available, **not yet listened to** | nobody yet |
| Spanish | Spain, Mexico, United States | QWERTY with ñ and á é í ó ú | model available, **not yet listened to** | nobody yet |

## How to check a language (no programming needed)

Ask at least one speech therapist and one person living with ALS/MND or a family member, both native speakers from the region. About an hour.

1. Open *Settings → 🌐*, choose the language and region.
2. **Urgent phrases first**, two people, separately: Help, Suction, Pain, Position, Can't breathe, Toilet. Press each. Would a carer in your country understand it at once and do the right thing? Is it what one really says?
3. The rest of the care board, then the family board. Would *you* say it like that? Too stiff, too childish, too blunt?
4. The app always starts with *du* / *tu*. Type "kannst du mir helfen" or "tu peux m'aider": the last tile above the board offers the polite form. Is it right? Do any care buttons sound too familiar for a stranger?
5. French and Spanish: switch to *Féminin* / *Femenino*. Is anything still masculine?
6. Regional words: see the table below. What is wrong or missing?
7. Type a few sentences without accents or capitals. Is anything "corrected" that was right?
8. Message bank: read through two topics. What would people in your country record that is missing? (Holidays, blessings, sayings, football.)
9. Settings: anything confusing, or that sounds translated?
10. The voice: is there a device voice for the region? After `npm run voice-model -- de fr es`, does the offline voice sound right, and does *Make my voice* still sound like the person?

Write down: where, what it says, what it should say. The text is in `src/i18n/packs/<language>/`: `messages.json` (app text, English on the left, translation on the right) and `index.ts` (boards, phrases, recording ideas, regions).

## Regional and cultural differences built in

### Address: du / Sie, tu / vous, tú / usted

- The app's screens say *du* / *tu* / *tú* to the person, like the phrases (owner, D-038). **Please watch the tone:** warm and equal, never talking down. Swiss care-home guidance shows "Soo, Grosi…" ("There we go, Granny…") as an [example of disrespectful address](https://www.age.curaviva.ch/files/7Q5Z4ZJ/hinhoeren___mitdenken___unterstuetzen__broschuere__curaviva_schweiz_ig_altern__2011.pdf).
- What the **person says** starts with *du* / *tu*, always (owner, D-031): most talk is with family and friends. If the sentence has a polite form, the last suggestion tile offers it (*Sie: …*), and then the way back (*du: …*). Works the same by touch, switch and gaze. Only for sentences the app knows both ways, not for free text.
- Care buttons use neither form, so nobody has to think about it when it is urgent.
- Among professionals in French-speaking care, *vous* and Madame / Monsieur with the surname is the [accepted norm, though traditions differ](https://arodes.hes-so.ch/record/15006/files/Loffeier_2024_vieillesse_le_langage_pour_ameliorer.pdf). In Quebec *tu* at first meeting is [far more frequent](https://vitrinelinguistique.oqlf.gouv.qc.ca/25140/la-redaction-et-la-communication/protocole-et-activites-publiques/contextes-demploi-du-vouvoiement-et-du-tutoiement).
- German urgent requests use the infinitive (*Bitte absaugen*, *Bitte umlagern*): right for everyone, whoever comes to help.

### The person's own gender

French adjectives follow the speaker (*fatigué / fatiguée*, *fier / fière*). One setting, starting with masculine because something must be first; reviewers should say whether to ask at the first start. German phrases avoid the question.

### Words

| | Usual | Here |
| --- | --- | --- |
| Austria | Kissen, Stuhl, Sessel (armchair), Januar, Guten Tag, Tschüss | Polster, Sessel, Fauteuil, Jänner, Grüß Gott, Baba |
| Switzerland (German) | ß, Guten Tag, Abendessen, Frühstück, Krankenhaus, Eis, Oma / Opa | ss, Grüezi, Nachtessen, Morgenessen, Spital, Glace, Grosi / Grosspapi |
| Belgium | petit déjeuner / déjeuner / dîner, portable, aux toilettes, soixante-dix, quatre-vingt-dix | déjeuner / dîner / souper, GSM, à la toilette, septante, nonante |
| Switzerland (French) | the same meals, portable, kiné, soixante-dix, quatre-vingt-dix | déjeuner / dîner / souper, natel, physio, septante, nonante |
| Mexico and the United States (Spanish) | gafas, móvil, manta, echar de menos, enfadado, zumo, ascensor, encender, vídeo, ratón; ¿Cómo te ha ido? | lentes, celular, cobija, extrañar, enojado, jugo, elevador, prender, video, mouse; ¿Cómo te fue? |
| Canada | the same meals, portable, week-end, e-mail, Bon anniversaire; space before ? ! ; | déjeuner / dîner / souper, cellulaire, fin de semaine, courriel, Bonne fête; no space |

Checked against: [OQLF on *dîner*](https://vitrinelinguistique.oqlf.gouv.qc.ca/redirection/ficheuid/26511882) and [*souper*](https://vitrinelinguistique.oqlf.gouv.qc.ca/redirection/ficheuid/8872574); Wiktionary on [Sessel](https://de.wiktionary.org/wiki/Sessel) and [Polster](https://de.wiktionary.org/wiki/Polster); [ATA on Swiss written German](https://ata-divisions.org/GLD/wp-content/uploads/Deutsch-ist-nicht-gleich-Deutsch-Rainer-Dykowski.pdf); [Atlas du français de nos régions, summary](https://topito.com/top-truc-mot-belgique-suisse) for numbers and phones. Spanish care words follow the [ALS Network's guides in Spanish](https://alsnetwork.org/wp-content/uploads/2023/01/Guias-de-Recursos-Vivir-con-ELA-Sec-6.pdf) (*aspiración*) and a [hospital board from Spain](https://blog.qinera.com/wp-content/uploads/2021/09/Instrucciones_tablero_hospitalario.pdf) (*tablero*, *barrido*). **The rest is our own knowledge and needs a reviewer**, above all: *Baba* (too Viennese?), *natel* (old-fashioned?), *Grosspapi*, whether Mexican carers would say *aspiración* or *aspirar flemas*, *Je m'ennuie* against the Canadian sense "I miss someone".

### Sayings and feelings

- *Ich liebe dich* is for a partner; to children, parents and friends one says *Ich hab dich lieb*. So the family board and the message bank have both. French *Je t'aime* covers both. In Spanish *Te quiero* fits everyone and is on the boards; *Te amo* is in the message bank.
- Holidays, toasts and condolences were chosen per language (*Einen guten Rutsch*, *Bonne année, bonne santé*), not translated.
- Dialect is asked for in the message bank ("as you really say it"). No synthetic voice can stand in for it.

### Not covered yet

- Regions within a country, Swiss German as a written language, Luxembourg, Liechtenstein (uses Germany's for now), French in Africa and overseas.
- Spanish of Argentina and Uruguay (*vos podés*), Central America, the Caribbean and the Andes. A browser from there starts with Mexico's.
- Two languages at once on the keyboard. A *board* in another language is already spoken with that language's device voice.
- Right-to-left writing.

## What the evidence says

- **Word lists do not carry over by translation.** Soto & Tönsing (2024, *AAC* 40:1) compared core word lists in English, Korean, Spanish and Sepedi and concluded that lists from one language should not be assumed to be translatable. They did find a small set of shared concepts that is a sensible starting point. https://repository.up.ac.za/handle/2263/93384 (mostly about children and general AAC, not ALS)
- **Culture changes phrases even within English.** In South African intensive care (Kuyler & Johnson, 2021; 10 patients, 30 nurses), suggested changes to a US board included "I love you" → "I appreciate you", "light-headed" → "dizzy", "physical therapist" → "physiotherapist". https://repository.up.ac.za/bitstream/handle/2263/78870/Kuyler_Patient_2021.pdf
- **Patients and helpers want different things.** In the same study patients stressed "I can't talk", "I am frustrated" and asking questions; nurses more often suggested manners and basic care. In a study of 38 people about motor neurone disease (Oosthuizen, 2015), relatives rated needs and wants above social closeness. So people living with ALS must have the deciding say. https://repository.up.ac.za/handle/2263/53453
- **Boards have been adapted elsewhere,** e.g. Arabic and Persian boards in trials reviewed by Cochrane (2021, CD013379).
- **What we did not find:** a study of which phrases people with ALS use, compared across countries. The largest ALS phrase collection we know (Boston Children's Hospital) is American English and copyrighted; use it as background only.

## What a pack holds

One folder, `src/i18n/packs/<language>/`, data only:

| File | Holds |
| --- | --- |
| `about.json` | The language's own name, its regions, whether it is still a draft, the offline voice, and the emergency phrases. |
| `messages.json` | App text. The key is the English text itself, so the code stays readable and a missing text falls back to English. |
| `index.ts` | Boards (cell by cell, same places as English), phrases, words, message-bank rows, keyboards, regions. `{Kannst du|Können Sie}` marks address (not on boards), `[fier|fière]` the speaker's gender; a region lists only the words that differ. |
| `words.json` | 60,000 words in four levels of frequency, for spelling and completion. Made by `scripts/build-word-lists.py`. |

`src/i18n/packs/packs.test.ts` fails if a text is missing, unused or has lost a number or name; if a board's cells differ from English; if a label is too long; if a keyboard can't type a letter; or if Switzerland gets an ß.

## Adding a language

Step by step, for people who don't program too: [ADDING-A-LANGUAGE.md](ADDING-A-LANGUAGE.md).

## How hard, by group

1. **Easiest: Spanish, French, German, Italian, Portuguese.** Same alphabet family, and the person can keep their own voice offline.
2. **Medium: Dutch, Polish, Czech, Nordic languages.** Everything works except the offline own voice; recordings and the device voice are used until a model exists.
3. **Hard: Hebrew, Arabic.** Right-to-left layout. Hebrew has an own-voice model; Arabic does not.
4. **Hardest: Chinese, Japanese, Korean.** Need another way of typing (choosing characters from sounds) and their own research.

## Rules

- Native speakers decide: at least a speech therapist and a person living with ALS/MND (or a family member) sign off a pack. Until then it is marked "draft" on screen.
- Urgent phrases are checked by two people, separately. A wrong word there is a safety problem.
- Two languages at once is a real need (home and hospital): the language is a property of each board, so a second-language board can speak with the right voice.
- A pack is data, no code, so volunteers can write one and we can check it automatically.
- Regions share one pack and list only their differences. Split a region off only if a reviewer says the shared phrases don't fit.
