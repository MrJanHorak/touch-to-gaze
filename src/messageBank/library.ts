import { msg } from '../i18n';
/**
 * What to record: the message-bank phrase library (R-19, D-015).
 *
 * Written for this project in our own words. The topics follow what speech
 * and language therapists suggest people bank: everyday words, care needs,
 * love and names, humour and catchphrases, reactions and sounds, and legacy
 * messages. Published lists (e.g. Boston Children's Hospital's examples from
 * people with ALS) are ideas, not scripts; so is this one. The most valuable
 * recordings are the ones only this person says, which is why many entries
 * are prompts ("your nickname for…") rather than fixed text.
 */

export type PromptKind =
  /** Say exactly this (and it can stand in for the same typed words later). */
  | 'say'
  /** A prompt for the person's own words: record whatever they would really say. */
  | 'yours';

export interface Category {
  id: string;
  label: string;
  /** One line shown above the prompts. */
  about: string;
  /** Lower = offered earlier. 1 = most useful first, while the voice is strongest. */
  priority: 1 | 2 | 3;
}

export interface Prompt {
  id: string;
  category: string;
  kind: PromptKind;
  text: string;
  /** Optional coaching: who to say it to, which tone, record it twice… */
  hint?: string;
  /** Other wordings this recording can stand in for (e.g. a board button that says it differently). */
  match?: string[];
}

export const CATEGORIES: Category[] = [
  { id: 'essentials', label: msg('Everyday words'), about: msg('Short words you use all day. Say them naturally, as you would in conversation.'), priority: 1 },
  { id: 'needs', label: msg('Care and comfort'), about: msg('Things you need help with. Your own voice makes them easier to hear and to act on.'), priority: 1 },
  { id: 'love', label: msg('Love and family'), about: msg('Say these to the people they are for. Picture them, or have them in the room.'), priority: 1 },
  { id: 'names', label: msg('Names'), about: msg('Names and nicknames, the way only you say them.'), priority: 1 },
  { id: 'reactions', label: msg('Quick reactions'), about: msg('Tiny replies that keep a conversation flowing.'), priority: 1 },
  { id: 'sounds', label: msg('Sounds'), about: msg('Not words, but very you: laughs, sighs, hums.'), priority: 2 },
  { id: 'greetings', label: msg('Hello and goodbye'), about: msg('Greetings and goodbyes for family, friends and visitors.'), priority: 2 },
  { id: 'feelings', label: msg('Feelings'), about: msg('How you feel. Let the feeling come through in your voice.'), priority: 2 },
  { id: 'body', label: msg('How my body feels'), about: msg('Physical comfort and symptoms, for carers and clinicians.'), priority: 2 },
  { id: 'conversation', label: msg('Conversation helpers'), about: msg('Phrases that help while you type or when people misunderstand.'), priority: 2 },
  { id: 'humour', label: msg('Humour and personality'), about: msg('Catchphrases, teasing, the things people would miss most.'), priority: 2 },
  { id: 'questions', label: msg('Questions'), about: msg('Questions you ask often.'), priority: 2 },
  { id: 'helpers', label: msg('Directions for helpers'), about: msg('Calm instructions for carers, nurses and family.'), priority: 3 },
  { id: 'phone', label: msg('Phone and visitors'), about: msg('For calls, the door, and people you don’t know well.'), priority: 3 },
  { id: 'outings', label: msg('Out and about'), about: msg('Shops, restaurants, appointments and trips.'), priority: 3 },
  { id: 'occasions', label: msg('Birthdays and holidays'), about: msg('Messages for days you want to be part of.'), priority: 3 },
  { id: 'legacy', label: msg('Legacy messages'), about: msg('Stories, advice and blessings to keep. Take your time; these can be long.'), priority: 3 },
];

type Row = [text: string, hint?: string, match?: string[]];

const SAY: Record<string, Row[]> = {
  essentials: [
    ['Yes', 'Say it the way you most often do. For a second version (say, a firm one), type “Yes!” and use “Your own words”.'],
    ['No', 'Say it the way you most often do. You can add a firmer “No!” later with “Your own words”.'],
    ['Maybe'],
    ['I don’t know'],
    ['Please'],
    ['Thank you'],
    ['Thank you so much'],
    ['You’re welcome'],
    ['Sorry'],
    ['Excuse me'],
    ['OK'],
    ['Alright'],
    ['Of course'],
    ['Not now'],
    ['Later'],
    ['Wait'],
    ['Stop'],
    ['That’s right'],
    ['That’s wrong'],
    ['Never mind'],
    ['I’m fine'],
    ['I’m not sure'],
    ['Good'],
    ['Again, please'],
    ['All done'],
  ],
  needs: [
    ['I need help', undefined, ['I need help right now, please', 'Help now']],
    ['Please come here'],
    ['I need you now', 'Say it with urgency.'],
    ['I’m in pain'],
    ['I can’t breathe well', 'Say it the way you would if it were really happening.', ['I am having trouble breathing', 'Can’t breathe']],
    ['I need suction', undefined, ['I need suction, please', 'Suction']],
    ['I’d like some water', undefined, ['Can I have some water, please?', 'Water']],
    ['I’m thirsty'],
    ['I’m hungry'],
    ['I need the toilet'],
    ['Please move me', undefined, ['Please reposition me', 'Reposition']],
    ['Please lift my head'],
    ['Please move my arm'],
    ['Please move my legs'],
    ['I’m uncomfortable'],
    ['I’m too hot'],
    ['I’m too cold'],
    ['I’m too hot or too cold', 'For the “Too hot / cold” button.', ['Too hot / cold']],
    ['Please cover me up'],
    ['Please take the blanket off'],
    ['My nose is itchy'],
    ['Please scratch my back'],
    ['Please wipe my eyes'],
    ['My eyes are dry'],
    ['Please wipe my mouth'],
    ['I need my medicine'],
    ['Please turn the light off'],
    ['Please turn the light on'],
    ['Please open the window'],
    ['Please close the door'],
    ['I want to sit up'],
    ['I want to lie down'],
    ['I’m tired', undefined, ['I’m tired. Can we talk later?']],
    ['I want to rest now'],
    ['I want to sleep'],
    ['Please call the nurse'],
    ['Please call the doctor'],
    ['Please check my mask'],
    ['My mask is leaking'],
    ['Please adjust my pillow'],
    ['Please charge my device'],
  ],
  love: [
    ['I love you', 'Say it to the person you say it to most. For others, type “I love you, [name]” and use “Your own words”.'],
    ['I love you too'],
    ['I love you so much'],
    ['I’m proud of you'],
    ['I’m so proud of you'],
    ['I miss you'],
    ['I missed you'],
    ['Come and sit with me', undefined, ['Come sit with me', 'Sit with me']],
    ['I’m glad you’re here'],
    ['Thank you for looking after me'],
    ['You make me happy'],
    ['You’re the best'],
    ['Come and give me a hug'],
    ['Give me a kiss'],
    ['Sweet dreams'],
    ['Good night, sleep well'],
    ['I’m thinking of you'],
    ['Be kind to each other'],
    ['Don’t worry about me'],
    ['We’ll be OK'],
    ['You did a great job'],
    ['I believe in you'],
  ],
  reactions: [
    ['Really?'],
    ['Wow'],
    ['Oh no'],
    ['Oh dear'],
    ['That’s great'],
    ['That’s funny'],
    ['That’s interesting'],
    ['Good for you'],
    ['Congratulations'],
    ['No way'],
    ['You’re kidding'],
    ['I agree'],
    ['I don’t agree'],
    ['Exactly'],
    ['Absolutely'],
    ['Same here'],
    ['Me too'],
    ['Fair enough'],
    ['Sounds good'],
    ['Lovely'],
    ['Brilliant'],
    ['Ouch'],
    ['Yikes'],
    ['Well done'],
    ['Good luck'],
  ],
  sounds: [
    ['(a laugh)', 'Your real laugh. Think of something funny, or get someone to make you laugh.', ['Ha ha!', 'Laugh']],
    ['(a big laugh)'],
    ['(a chuckle)'],
    ['(a sigh)'],
    ['(mm-hm, agreeing)'],
    ['(uh-uh, disagreeing)'],
    ['(hmm, thinking)'],
    ['(ooh, impressed)'],
    ['(aww)'],
    ['(ugh)'],
    ['(shh)'],
    ['(a yawn)'],
    ['(humming a favourite tune)'],
    ['(clearing your throat to get attention)'],
    ['(blowing a kiss)'],
  ],
  greetings: [
    ['Hello'],
    ['Hi'],
    ['Good morning'],
    ['Good afternoon'],
    ['Good evening'],
    ['Good night'],
    ['Welcome home'],
    ['Come in'],
    ['Nice to see you'],
    ['How are you?'],
    ['How was your day?'],
    ['How did it go?'],
    ['Goodbye'],
    ['Bye for now'],
    ['See you soon'],
    ['See you tomorrow'],
    ['Take care'],
    ['Drive safely'],
    ['Thanks for coming'],
    ['Have a good day'],
  ],
  feelings: [
    ['I’m happy'],
    ['I’m sad'],
    ['I’m angry'],
    ['I’m frustrated'],
    ['I’m worried'],
    ['I’m scared'],
    ['I’m bored'],
    ['I’m lonely'],
    ['I’m excited'],
    ['I feel better'],
    ['I feel worse today'],
    ['I’m having a bad day'],
    ['I’m having a good day'],
    ['I need a minute'],
    ['I’d like some time alone'],
    ['Please stay with me'],
    ['I’m grateful'],
    ['I’m OK, really'],
    ['That upset me'],
    ['That made my day'],
  ],
  body: [
    ['It hurts here'],
    ['It hurts a lot'],
    ['It hurts a little'],
    ['I have a headache'],
    ['My back hurts'],
    ['My neck hurts'],
    ['I have a cramp'],
    ['My legs ache'],
    ['I feel sick'],
    ['I feel dizzy'],
    ['I feel weak'],
    ['I’m short of breath'],
    ['I need to cough'],
    ['I’m choking', 'Say it with urgency.'],
    ['I can’t swallow'],
    ['I’m itchy'],
    ['That’s too tight'],
    ['That’s better'],
    ['Gently, please'],
    ['Slowly, please'],
  ],
  conversation: [
    ['Give me a minute, I’m typing', undefined, ['Please wait, I am typing']],
    ['Please wait, I have something to say'],
    ['That’s not what I meant'],
    ['Let me finish'],
    ['Please look at my screen'],
    ['Can you repeat that?'],
    ['Please speak more slowly'],
    ['I can hear you fine, you don’t need to shout'],
    ['Please ask me yes or no questions'],
    ['Talk to me, not about me'],
    ['I understand'],
    ['I don’t understand'],
    ['Let’s change the subject'],
    ['I’ll tell you later'],
    ['Can we talk about something else?'],
    ['Go on'],
    ['Tell me more'],
    ['What happened?'],
    ['I have a question'],
    ['Just a second'],
  ],
  humour: [
    ['Very funny'],
    ['You’re hilarious'],
    ['Don’t make me laugh'],
    ['I heard that'],
    ['Nice try'],
    ['Whatever you say'],
    ['Oh, please'],
    ['Seriously?'],
    ['Behave yourself'],
    ['You’re in trouble now'],
    ['Told you so'],
    ['I’m always right'],
    ['Not again'],
    ['Here we go'],
    ['Watch it'],
  ],
  questions: [
    ['What time is it?'],
    ['What day is it?'],
    ['Who’s coming today?'],
    ['When are you back?'],
    ['Where are you going?'],
    ['What’s for dinner?'],
    ['What’s the news?'],
    ['How’s work?'],
    ['How are the kids?'],
    ['Did you eat?'],
    ['Are you OK?'],
    ['Can you help me?'],
    ['What do you think?'],
    ['Why?'],
    ['What’s wrong?'],
  ],
  helpers: [
    ['Please read my instructions on the screen'],
    ['Please wash your hands first'],
    ['Please check my feeding tube'],
    ['Please check the ventilator'],
    ['Please turn me on my side'],
    ['Please put my feet up'],
    ['Please put my glasses on'],
    ['Please take my glasses off'],
    ['Please put the TV on'],
    ['Please turn the volume up'],
    ['Please turn the volume down'],
    ['Please put some music on'],
    ['Can you put on the TV or some music?', undefined, ['TV / music']],
    ['Please open the curtains'],
    ['Please brush my teeth'],
    ['Please do my hair'],
    ['That’s perfect, thank you'],
    ['A little to the left'],
    ['A little to the right'],
    ['Higher'],
    ['Lower'],
  ],
  phone: [
    ['Hello, it’s me'],
    ['I’m using a speech device, please be patient'],
    ['Please hold on'],
    ['I can’t talk right now'],
    ['Please call back later'],
    ['Who is this?'],
    ['Please come to the door'],
    ['Come on in, it’s open'],
    ['Please take a seat'],
    ['Thanks for calling'],
  ],
  outings: [
    ['I’d like this one, please'],
    ['How much is it?'],
    ['Can I have the bill, please?'],
    ['The usual, please'],
    ['A table for two, please'],
    ['Is there step-free access?'],
    ['Where is the accessible toilet?'],
    ['I have an appointment'],
    ['Let’s go home'],
    ['Let’s go outside'],
    ['Can we stop for a moment?'],
    ['I’m ready to go'],
  ],
  occasions: [
    ['Happy birthday', 'For each person, type “Happy birthday, [name]” and use “Your own words”.'],
    ['Happy anniversary'],
    ['Merry Christmas'],
    ['Happy holidays'],
    ['Happy New Year'],
    ['Happy Mother’s Day'],
    ['Happy Father’s Day'],
    ['Congratulations on your graduation'],
    ['Congratulations, you two'],
    ['Welcome to the world, little one'],
    ['Cheers'],
    ['Enjoy your holiday'],
  ],
};

const YOURS: Record<string, Row[]> = {
  names: [
    ['Your partner’s name, the way you call them'],
    ['Your pet name for your partner'],
    ['Each of your children’s names', 'One here; type each other name and use “Your own words” to add the rest.'],
    ['Your grandchildren’s names'],
    ['Your parents’ names, or what you call them'],
    ['Your brothers’ and sisters’ names'],
    ['Your best friends’ names'],
    ['Your carers’ names'],
    ['Your pets’ names, the way you call them'],
    ['Your own name: “My name is…”'],
    ['The nicknames only you use'],
    ['Calling someone from another room', 'The way you shout for them.'],
  ],
  love: [
    ['Your usual way of saying good night to your family'],
    ['What you say when someone walks in and you’re happy to see them'],
    ['What you say when you comfort someone'],
  ],
  humour: [
    ['Your favourite saying or catchphrase'],
    ['The joke you always tell'],
    ['Your way of teasing someone you love'],
    ['What you say when your team scores'],
    ['What you say when your team loses'],
    ['Your reaction to bad news on TV'],
    ['A swear word or two', 'If they’re part of you, they belong in your voice.'],
    ['What you shout at the referee'],
  ],
  greetings: [
    ['How you answer the phone'],
    ['How you greet your closest friend'],
    ['Your goodbye when someone leaves for a trip'],
  ],
  feelings: [
    ['What you say when you’re really pleased'],
    ['What you say when you’re fed up'],
  ],
  occasions: [
    ['A birthday message for each person you love'],
    ['A toast for a wedding'],
    ['A blessing or grace you say before meals'],
    ['A holiday tradition in your words'],
  ],
  legacy: [
    ['A story you always tell', 'Tell it the way you always do. Long is fine.'],
    ['How you met your partner'],
    ['Advice you want your children to remember'],
    ['What you hope for your grandchildren'],
    ['What you’re proudest of'],
    ['A favourite memory with each person you love'],
    ['A message for a child’s wedding day'],
    ['A message for a child’s graduation'],
    ['A message for a new baby in the family'],
    ['A lullaby or song you sing to someone', 'Record yourself singing it, even just a verse.'],
    ['A prayer or poem that matters to you'],
    ['A reading from a favourite book'],
    ['Your recipe for a family favourite, as you would explain it'],
    ['What you’d say on a hard day to someone you love'],
    ['Thank-you messages for the people who helped you'],
  ],
};

function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

/**
 * Prompts from tables of rows. `render` applies the person's form of address, gender and
 * region; ids come from the text before that, so progress survives a change of any of them.
 */
export function buildPrompts(say: Record<string, Row[]>, yours: Record<string, Row[]>, prefix = '', render: (s: string) => string = (s) => s): Prompt[] {
  const out: Prompt[] = [];
  const seen = new Set<string>();
  const add = (category: string, kind: PromptKind, [text, hint, match]: Row) => {
    let id = `${prefix}${category}.${slug(text)}`;
    for (let n = 2; seen.has(id); n++) id = `${prefix}${category}.${slug(text)}-${n}`;
    seen.add(id);
    out.push({ id, category, kind, text: render(text), ...(hint ? { hint: render(hint) } : {}), ...(match ? { match: match.map(render) } : {}) });
  };
  for (const c of CATEGORIES) {
    for (const r of say[c.id] ?? []) add(c.id, 'say', r);
    for (const r of yours[c.id] ?? []) add(c.id, 'yours', r);
  }
  return out;
}

export const PROMPTS: Prompt[] = buildPrompts(SAY, YOURS);

export const promptById = (id: string): Prompt | undefined => PROMPTS.find((p) => p.id === id);
export const categoryById = (id: string): Category | undefined => CATEGORIES.find((c) => c.id === id);
