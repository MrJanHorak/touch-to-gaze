import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

await vi.hoisted(async () => {
  globalThis.Blob = (await import('node:buffer')).Blob as unknown as typeof Blob;
});

import { t } from '../i18n';
import { getContent, otherAddress } from '../i18n/content';
import { STARTER_BOARDS } from '../obf/starterBoards';
import { autoCorrectWord } from '../prediction/autocorrect';
import { loadDictionary } from '../prediction/dictionary';
import { getVocabulary, learnedPhrases, phraseUsage } from '../prediction/usage';
import { predict } from '../prediction/abbreviation';
import { bumpUsage, db, deleteUsage, listUsage } from '../storage/db';
import { DEFAULT_SETTINGS } from '../types/settings';
import { voice } from '../voice/VoiceManager';
import { WebSpeechEngine } from '../voice/engines/WebSpeechEngine';
import { setUtterance, speakUtterance, spokenLocale } from './actions';
import { chooseLanguage, homeBoardFor } from './language';
import { getApp } from './store';

beforeEach(async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('', { status: 404 })));
  getApp().updateSettings({ ...DEFAULT_SETTINGS, locale: 'en-US' });
  getApp().set({ boards: Object.fromEntries(STARTER_BOARDS.map((b) => [b.id, b])), boardStack: ['ttg-daily-care'], notice: null });
});
afterEach(async () => {
  await chooseLanguage({ locale: 'en-US' });
  vi.unstubAllGlobals();
});
const button = (board: string, id: string) => getApp().boards[board]!.buttons.find((b) => b.id === id)!;

describe('changing language', () => {
  it('changes the text, the boards and the home board, and back again', async () => {
    expect(await chooseLanguage({ locale: 'de-DE' })).toBe(true);
    expect(t('Settings')).toBe('Einstellungen');
    expect(getApp().settings).toMatchObject({ locale: 'de-DE', rootBoardId: 'ttg-daily-care-de' });
    expect(getApp().boardStack).toEqual(['ttg-daily-care-de']);
    expect(button('ttg-daily-care-de', 'pain').label).toBe('Schmerzen');
    expect(document.documentElement.lang).toBe('de-DE');
    expect(voice.offline.language).toBe('de');
    await chooseLanguage({ locale: 'en-US' });
    expect(t('Settings')).toBe('Settings');
    expect(getApp().settings.rootBoardId).toBe('ttg-daily-care');
  });

  it('a change of region or gender rewords untouched boards, but never one the person has changed', async () => {
    await chooseLanguage({ locale: 'fr-FR' });
    await chooseLanguage({ gender: 'f' });
    expect(button('ttg-family-fr', 'f-tired').label).toBe('Je suis fatiguée');
    const board = getApp().boards['ttg-family-fr']!;
    getApp().set({ boards: { ...getApp().boards, [board.id]: { ...board, buttons: board.buttons.map((b) => (b.id === 'f-funny' ? { ...b, label: 'Trop drôle' } : b)) } } });
    await chooseLanguage({ gender: 'm' });
    expect(button('ttg-family-fr', 'f-funny').label).toBe('Trop drôle');
    expect(button('ttg-family-fr', 'f-tired').label).toBe('Je suis fatiguée');
    expect(getApp().notice).toBe(t('Your boards have your own changes, so their words were left as they are.'));
  });

  it('keeps a home board the person chose', () => {
    expect(homeBoardFor('mine', { mine: STARTER_BOARDS[0]! })).toBe('mine');
    expect(homeBoardFor('gone', {})).toBe('ttg-daily-care');
  });

  it('a board in another language is spoken in its own language', async () => {
    await chooseLanguage({ locale: 'de-AT' });
    expect(spokenLocale(STARTER_BOARDS[0]!)).toBe('en');
    expect(spokenLocale(getApp().boards['ttg-family-de']!)).toBe('de-AT');
  });
});

describe('typing in German, French and Spanish', () => {
  const fixed = (w: string) => autoCorrectWord(w, getVocabulary()) ?? w;

  it('German: capitals and umlauts come by themselves; compound words are left alone', async () => {
    await chooseLanguage({ locale: 'de-DE' });
    await loadDictionary('de-DE');
    expect(fixed('wasser')).toBe('Wasser');
    expect(fixed('muede')).toBe('müde');
    expect(fixed('strasse')).toBe('Straße');
    expect(fixed('gross')).toBe('groß');
    expect(fixed('draußen')).toBe('draußen');
    expect(fixed('Kopfstützenhalter')).toBe('Kopfstützenhalter');
    expect(predict('i b h', { phrases: getContent().phrases, words: getContent().words, vocab: getVocabulary(), max: 6 }).map((s) => s.label)).toContain('Ich brauche Hilfe');
  });

  it('Swiss German: ss stays ss', async () => {
    await chooseLanguage({ locale: 'de-CH' });
    await loadDictionary('de-CH');
    expect(fixed('Strasse')).toBe('Strasse');
    expect(fixed('strasse')).toBe('Strasse');
  });

  it('Spanish: accents and ñ come by themselves; words that exist both ways are left alone', async () => {
    await chooseLanguage({ locale: 'es-MX' });
    await loadDictionary('es-MX');
    expect(fixed('manana')).toBe('mañana');
    expect(fixed('adios')).toBe('adiós');
    expect(fixed('tambien')).toBe('también');
    expect(fixed('esta')).toBe('esta');
    expect(fixed('celular')).toBe('celular');
    expect(predict('n a', { phrases: getContent().phrases, words: getContent().words, vocab: getVocabulary(), max: 6 }).map((s) => s.label)).toContain('Necesito agua');
  });

  it('French: accents and apostrophes come by themselves', async () => {
    await chooseLanguage({ locale: 'fr-FR' });
    await loadDictionary('fr-FR');
    expect(fixed('etre')).toBe('être');
    expect(fixed('jai')).toBe("j'ai");
    expect(fixed("l'eau")).toBe("l'eau");
    expect(fixed('ou')).toBe('ou');
  });
});

describe('du and Sie', () => {
  it('Sie is one step away, and saying it once does not change what is suggested', async () => {
    await chooseLanguage({ locale: 'de-DE' });
    const say = vi.spyOn(voice, 'say').mockResolvedValue();
    learnedPhrases.length = 0;
    setUtterance(otherAddress('kannst du mir helfen ')!.text);
    speakUtterance();
    expect(say.mock.lastCall![0]).toBe('Können Sie mir helfen');
    expect(learnedPhrases).toContain('Kannst du mir helfen');
    expect(learnedPhrases).not.toContain('Können Sie mir helfen');
    say.mockRestore();
  });
});

describe('what the person has said, by language (D-034)', () => {
  const suggested = () => predict('', { phrases: [...learnedPhrases, ...getContent().phrases], words: [], usage: phraseUsage, max: 5 }).map((s) => s.label);
  const say = async (text: string) => {
    setUtterance(text);
    speakUtterance();
    await vi.waitFor(async () => expect((await listUsage()).map((u) => u.text)).toContain(text));
  };

  it('stays with its language, and comes back with it', async () => {
    const speak = vi.spyOn(voice, 'say').mockResolvedValue();
    await deleteUsage();
    await chooseLanguage({ locale: 'en-US' });
    await say('Bring the blue cushion');
    // From before messages had a language: English, or a German button pressed since then.
    const d = await db();
    await d.put('usage', { text: 'An old message', count: 9, lastUsed: 1 });
    await d.put('usage', { text: 'Gute Nacht', count: 2, lastUsed: 1 });

    await chooseLanguage({ locale: 'de-DE' });
    expect(suggested()).toEqual(['Gute Nacht']);
    expect(getVocabulary().words.has('cushion')).toBe(false); // nor in word suggestions
    await say('Bring das blaue Kissen');
    expect(suggested()).toContain('Bring das blaue Kissen');

    await chooseLanguage({ locale: 'en-US' });
    expect(suggested()).toEqual(expect.arrayContaining(['An old message', 'Bring the blue cushion']));
    expect(suggested()).not.toContain('Bring das blaue Kissen');
    speak.mockRestore();
  });

  it('the same words in two languages belong to both', async () => {
    await deleteUsage();
    await bumpUsage('Radio', 'en');
    await bumpUsage('Radio', 'de');
    expect(await listUsage()).toEqual([expect.objectContaining({ count: 2, langs: ['en', 'de'] })]);
  });
});

describe('the device voice', () => {
  const v = (voiceURI: string, lang: string, localService = true) => ({ voiceURI, lang, localService, default: false }) as SpeechSynthesisVoice;
  const all = [v('anna', 'de-DE'), v('kathi', 'de-AT'), v('sam', 'en-US')];
  it('speaks the language, the region if it can, and never another language', () => {
    expect(WebSpeechEngine.voiceFor('de-AT', null, all)?.voiceURI).toBe('kathi');
    expect(WebSpeechEngine.voiceFor('de-CH', null, all)?.voiceURI).toBe('anna');
    expect(WebSpeechEngine.voiceFor('de-CH', 'sam', all)?.voiceURI).toBe('anna');
    expect(WebSpeechEngine.voiceFor('fr-FR', 'sam', all)).toBeUndefined();
  });
});
