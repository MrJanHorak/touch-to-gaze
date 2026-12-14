/**
 * Offline starter phrase bank for abbreviation expansion. Weighted toward
 * daily care, comfort, social closeness and conversational repair, the
 * categories most used by people with ALS/MND. Users' own spoken sentences are
 * added locally over time (see storage usage store).
 */
export const STARTER_PHRASES: string[] = [
  // Needs
  'I need water', 'I need help', 'I need suction', 'I need the toilet', 'I need my glasses',
  'I need my medication', 'I need to rest', 'I need a tissue', 'I need my phone', 'I need the nurse',
  'I need to be repositioned', 'I need a blanket', 'I need more air', 'I need my mask adjusted',
  'I am in pain', 'I am too hot', 'I am too cold', 'I am tired', 'I am hungry', 'I am thirsty',
  'I am comfortable', 'I am not comfortable', 'I am okay', 'I am uncomfortable', 'I am scared',
  'I am having trouble breathing', 'I feel sick', 'I feel better', 'I feel dizzy',
  'My mouth is dry', 'My eyes are dry', 'My legs hurt', 'My back hurts', 'My head hurts', 'My neck hurts',
  'My arm is in an awkward position', 'My nose is itchy',
  'Please call the nurse', 'Please wait', 'Please wait, I am typing', 'Please stop', 'Please help me',
  'Please turn me over', 'Please raise the bed', 'Please lower the bed', 'Please adjust my pillow',
  'Please close the door', 'Please open the window', 'Please turn off the light', 'Please turn on the light',
  'Please scratch my nose', 'Please wipe my eyes', 'Please move my arm', 'Please move my leg',
  'Please clean my glasses', 'Please put my glasses on', 'Please take my glasses off',
  'Can you turn on the TV', 'Can you turn off the TV', 'Can you turn up the volume', 'Can you turn down the volume',
  'Can you turn me', 'Can you help me', 'Can you call my family', 'Can you read this to me',
  'Can you come here', 'Can you sit with me', 'Can you put on some music', 'Can you charge my device',
  'Can you check my feeding tube', 'Can you adjust my mask', 'Can you get the doctor',
  'Could you repeat that', 'Could you speak more slowly', 'Could you give me a minute',
  // Social
  'I love you', 'I love you too', 'Thank you', 'Thank you so much', 'Thank you for your help',
  'Good morning', 'Good night', 'How are you', 'How was your day', 'How are the kids',
  'I missed you', 'I am proud of you', 'That is funny', 'That is great news', 'I am happy to see you',
  'See you tomorrow', 'See you later', 'Sleep well', 'Have a good day', 'Come sit with me',
  'Tell me about your day', 'What is new', 'What did you do today', 'What time is it',
  'What is for dinner', 'Who is coming today', 'When is my appointment', 'Where are my glasses',
  'Why are you upset', 'Are you okay', 'Are you hungry', 'Are we going out today',
  // Conversation repair
  'Yes', 'No', 'Maybe', 'I do not know', 'I am not sure', 'I agree', 'I disagree',
  'That is not what I meant', 'Let me finish', 'Give me a moment', 'I have something to say',
  'I want to say something', 'I am still typing', 'You understood me', 'You misunderstood me',
  'Not now', 'Later please', 'Not yet', 'Almost', 'Exactly', 'Never mind',
  'I want to go outside', 'I want to watch TV', 'I want to listen to music', 'I want to go to bed',
  'I want to get up', 'I want to sit up', 'I want to be alone', 'I want to talk to you',
  'I would like some tea', 'I would like some coffee', 'I would like to rest now',
  'Let us talk later', 'Let me think about it', 'Do not worry', 'Do not touch that',
];

/** Common words for last-word completion (ordered roughly by frequency). */
export const STARTER_WORDS: string[] = (
  'the be to of and a in that have I it for not on with he as you do at this but his by from they we say her she or ' +
  'an will my one all would there their what so up out if about who get which go me when make can like time no just him ' +
  'know take people into year your good some could them see other than then now look only come its over think also back ' +
  'after use two how our work first well way even new want because any these give day most us is are was were am been ' +
  'being has had did does done said please thank thanks yes help need water pain hurt hurts tired hot cold toilet bathroom ' +
  'nurse doctor medicine medication suction breathe breathing mask bed chair pillow blanket glasses phone tablet tv music ' +
  'family wife husband daughter son mom dad mother father brother sister friend friends love miss proud happy sad scared ' +
  'angry okay fine better worse sick dizzy itchy dry comfortable uncomfortable reposition turn move lift sit stand lie ' +
  'arm arms leg legs back neck head eyes mouth nose feet hand hands morning afternoon evening night today tomorrow ' +
  'yesterday later soon now wait stop again more less little lot something nothing everything someone anyone everyone ' +
  'where why who when which what how talk tell ask call read watch listen eat drink food tea coffee juice hungry thirsty ' +
  'outside inside home room door window light lights open close clean wipe scratch adjust charge appointment visit ' +
  'remember forget understand mean sorry funny great wonderful beautiful'
).split(' ');
