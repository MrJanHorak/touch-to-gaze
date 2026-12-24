import { msg } from '../i18n';
import { OBF_FORMAT, type ObfBoard, type ObfButton } from '../types/obf';

/*
 * Starter vocabulary for daily care and emergencies. Clinically urgent items
 * (suction, pain, reposition, help) sit in fixed positions so they are never
 * moved by personalisation; users add their own boards alongside.
 */

const URGENT = '#5a2a2a';
const CARE = '#26384a';
const SOCIAL = '#2f3d2f';
const CONTROL = '#34353b';

function btn(id: string, label: string, extra: Partial<ObfButton> = {}): ObfButton {
  return { id, label, ...extra };
}

export const DAILY_CARE_BOARD: ObfBoard = {
  format: OBF_FORMAT,
  id: 'ttg-daily-care',
  locale: 'en',
  name: msg('Daily care'),
  description_html: 'Core yes/no, care needs, emergency and family phrases.',
  license: { type: 'CC0-1.0' },
  buttons: [
    btn('yes', 'Yes', { background_color: SOCIAL }),
    btn('no', 'No', { background_color: URGENT }),
    btn('help', 'Help now', { vocalization: 'I need help right now, please.', background_color: URGENT }),
    btn('suction', 'Suction', { vocalization: 'I need suction, please.', background_color: URGENT }),

    btn('pain', 'Pain', { vocalization: 'I am in pain.', background_color: URGENT }),
    btn('reposition', 'Reposition', { vocalization: 'Please reposition me.', background_color: CARE }),
    btn('water', 'Water', { vocalization: 'Can I have some water, please?', background_color: CARE }),
    btn('breathe', "Can't breathe", { vocalization: 'I am having trouble breathing.', background_color: URGENT }),

    btn('hot-cold', 'Too hot / cold', { vocalization: 'I am too hot or too cold.', background_color: CARE }),
    btn('toilet', 'Toilet', { vocalization: 'I need the toilet.', background_color: CARE }),
    btn('wait', 'Wait', { vocalization: 'Please wait, I am typing.', background_color: CONTROL }),
    btn('family', 'Family…', { load_board: { id: 'ttg-family', name: 'Family' }, background_color: SOCIAL }),

    btn('thanks', 'Thank you', { background_color: SOCIAL }),
    btn('love', 'I love you', { background_color: SOCIAL }),
    btn('snooze', 'Snooze gaze', { action: 'ext_ttg_snooze', background_color: CONTROL }),
    btn('speak', 'Speak', { action: ':speak', background_color: CONTROL }),
  ],
  grid: {
    rows: 4,
    columns: 4,
    order: [
      ['yes', 'no', 'help', 'suction'],
      ['pain', 'reposition', 'water', 'breathe'],
      ['hot-cold', 'toilet', 'wait', 'family'],
      ['thanks', 'love', 'snooze', 'speak'],
    ],
  },
  images: [],
  sounds: [],
};

export const FAMILY_BOARD: ObfBoard = {
  format: OBF_FORMAT,
  id: 'ttg-family',
  locale: 'en',
  name: 'Family',
  description_html: 'Personal phrases. Bind your own recordings to these in the message bank.',
  license: { type: 'CC0-1.0' },
  buttons: [
    btn('f-love', 'I love you', { background_color: SOCIAL }),
    btn('f-proud', "I'm proud of you", { background_color: SOCIAL }),
    btn('f-day', 'How was your day?', { background_color: SOCIAL }),
    btn('f-tired', "I'm tired", { vocalization: "I'm tired. Can we talk later?", background_color: CARE }),

    btn('f-laugh', 'Laugh', { vocalization: 'Ha ha!', background_color: SOCIAL }),
    btn('f-sit', 'Sit with me', { vocalization: 'Come sit with me.', background_color: SOCIAL }),
    btn('f-funny', "That's funny", { background_color: SOCIAL }),
    btn('f-miss', 'I missed you', { background_color: SOCIAL }),

    btn('f-tv', 'TV / music', { vocalization: 'Can you put on the TV or some music?', background_color: CARE }),
    btn('f-goodnight', 'Good night', { background_color: SOCIAL }),
    btn('f-wait', 'Wait', { vocalization: 'Please wait, I am typing.', background_color: CONTROL }),
    btn('f-back', 'Back', { action: 'ext_ttg_back', background_color: CONTROL }),

    btn('f-yes', 'Yes', { background_color: SOCIAL }),
    btn('f-no', 'No', { background_color: URGENT }),
    btn('f-snooze', 'Snooze gaze', { action: 'ext_ttg_snooze', background_color: CONTROL }),
    btn('f-speak', 'Speak', { action: ':speak', background_color: CONTROL }),
  ],
  grid: {
    rows: 4,
    columns: 4,
    // Yes / No / Snooze / Speak keep the same coordinates as on Daily care.
    order: [
      ['f-yes', 'f-no', 'f-love', 'f-proud'],
      ['f-day', 'f-tired', 'f-laugh', 'f-sit'],
      ['f-funny', 'f-miss', 'f-tv', 'f-back'],
      ['f-goodnight', 'f-wait', 'f-snooze', 'f-speak'],
    ],
  },
  images: [],
  sounds: [],
};

export const STARTER_BOARDS: ObfBoard[] = [DAILY_CARE_BOARD, FAMILY_BOARD];
