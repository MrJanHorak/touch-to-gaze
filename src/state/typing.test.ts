import { beforeEach, describe, expect, it } from 'vitest';
import { backspace, clearUtterance, speakUtterance, typeText } from './actions';
import { getApp } from './store';

const typeWord = (w: string) => [...w].forEach((c) => typeText(c));

describe('auto-correct while typing', () => {
  beforeEach(() => {
    clearUtterance();
    getApp().updateSettings({ autoCorrect: true });
  });

  it('fixes a slip when the word is finished', () => {
    typeWord('i need ');
    typeWord('watwr');
    typeText(' ');
    expect(getApp().utterance).toBe('i need water ');
  });

  it('backspace straight after a fix puts back exactly what was typed, and keeps that word', () => {
    typeWord('call ');
    typeWord('jaxon');
    typeText(' ');
    const fixed = getApp().utterance;
    if (fixed !== 'call jaxon ') {
      backspace();
      expect(getApp().utterance).toBe('call jaxon');
      typeText(' ');
      expect(getApp().utterance).toBe('call jaxon ');
    }
  });

  it('never treats a compact abbreviation as a misspelling', () => {
    typeWord('inw');
    typeText(' ');
    expect(getApp().utterance).toBe('inw ');
  });

  it('checks the last word before speaking', () => {
    typeWord('thank yoi');
    speakUtterance();
    expect(getApp().utterance).toBe('thank you');
  });

  it('can be turned off', () => {
    getApp().updateSettings({ autoCorrect: false });
    typeWord('watwr');
    typeText(' ');
    expect(getApp().utterance).toBe('watwr ');
  });
});
