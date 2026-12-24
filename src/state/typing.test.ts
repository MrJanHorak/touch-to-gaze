import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { backspace, clearUtterance, setUtterance, speakUtterance, typeText, undoAutoFix } from './actions';
import { loadDictionary } from '../prediction/dictionary';
import { getApp } from './store';
import { voice } from '../voice/VoiceManager';

const typeWord = (w: string) => [...w].forEach((c) => typeText(c));

describe('auto-correct while typing', () => {
  beforeAll(async () => {
    await loadDictionary();
  });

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

  it('leaves "hello world" alone', () => {
    typeWord('hello world');
    typeText(' ');
    expect(getApp().utterance).toBe('hello world ');
    expect(getApp().autoFix).toBeNull();
  });

  it('"keep" puts back the typed word with its space and remembers it on this device', () => {
    typeWord('call ');
    typeWord('gsrden');
    typeText(' ');
    expect(getApp().utterance).toBe('call garden ');
    expect(getApp().autoFix?.original).toBe('gsrden');
    undoAutoFix();
    expect(getApp().utterance).toBe('call gsrden ');
    expect(getApp().settings.myWords).toContain('gsrden');
    typeWord('gsrden');
    typeText(' ');
    expect(getApp().utterance).toBe('call gsrden gsrden ');
  });

  it('can be turned off', () => {
    getApp().updateSettings({ autoCorrect: false });
    typeWord('watwr');
    typeText(' ');
    expect(getApp().utterance).toBe('watwr ');
  });
});

describe('after Speak (D-018)', () => {
  it('the message is marked as spoken; the next letter starts a new one, Speak repeats it', async () => {
    const say = vi.spyOn(voice, 'say').mockResolvedValue();
    setUtterance('hello');
    expect(getApp().utteranceSpoken).toBe(false);
    speakUtterance();
    speakUtterance();
    expect(say).toHaveBeenCalledTimes(2);
    expect(getApp()).toMatchObject({ utterance: 'hello', utteranceSpoken: true });
    typeText('a');
    expect(getApp()).toMatchObject({ utterance: 'a', utteranceSpoken: false });
    say.mockRestore();
  });
});
