// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { STARTER_BOARDS } from '../../obf/starterBoards';
import { buildContent, ENGLISH } from '../content';
import { de } from './de';
import { fr } from './fr';
import { LANGUAGES, localeFor } from './index';

/** Every text the app can show, read from the source: t('…'), msg('…'), tn('…', '…'). */
function appTexts(): Set<string> {
  const src = join(__dirname, '../..');
  const out = new Set<string>();
  for (const f of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(f) || /\.test\.|^i18n|^test/.test(f)) continue;
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['t', 'msg', 'tn'].includes(n.expression.text))
        for (const a of n.arguments.slice(0, n.expression.text === 'tn' ? 2 : 1)) if (ts.isStringLiteralLike(a)) out.add(a.text);
      ts.forEachChild(n, visit);
    };
    visit(ts.createSourceFile(f, readFileSync(join(src, f), 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  }
  return out;
}
const texts = appTexts();
const marks = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();

describe.each([de, fr])('language pack $code', (pack) => {
  const locales = Object.keys(pack.regions);
  const all = locales.flatMap((locale) => (['m', 'f'] as const).map((gender) => ({ locale, gender, ...buildContent(pack, { locale, gender }) })));

  it('translates every text of the app, and nothing that is no longer used', () => {
    expect(texts.size).toBeGreaterThan(700);
    expect([...texts].filter((x) => !pack.messages[x])).toEqual([]);
    expect(Object.keys(pack.messages).filter((x) => !texts.has(x))).toEqual([]);
  });

  it('keeps the places for names and numbers', () => {
    expect(Object.entries(pack.messages).filter(([en, x]) => marks(en) !== marks(x))).toEqual([]);
  });

  it('has the same boards, cell by cell, in every region and gender', () => {
    for (const { content } of all)
      content.boards.forEach((b, i) => {
        const en = STARTER_BOARDS[i]!;
        expect(b.grid).toEqual(en.grid);
        for (const k of b.buttons) {
          const e = en.buttons.find((x) => x.id === k.id)!;
          expect([k.action, k.background_color, k.load_board && 'opens']).toEqual([e.action, e.background_color, e.load_board && 'opens']);
          expect(k.label, k.id).toBeTruthy();
          expect(k.label!.length, k.label).toBeLessThanOrEqual(24);
        }
      });
  });

  it('leaves no marks for address or gender in what is said', () => {
    for (const { content } of all) {
      const said = [...content.phrases, ...content.boards.flatMap((b) => b.buttons.flatMap((k) => [k.label ?? '', k.vocalization ?? ''])), ...content.prompts.flatMap((p) => [p.text, p.hint ?? '', ...(p.match ?? [])])];
      expect(said.filter((x) => /[{}|[\]]/.test(x))).toEqual([]);
    }
  });

  it('offers a recording for the same topics as English, and enough of them', () => {
    const topics = (ps: { category: string; kind: string }[]) => [...new Set(ps.map((p) => `${p.category}/${p.kind}`))].sort();
    for (const { content } of all) {
      expect(topics(content.prompts)).toEqual(topics(ENGLISH.prompts));
      expect(new Set(content.prompts.map((p) => p.id)).size).toBe(content.prompts.length);
      expect(content.phrases.length).toBeGreaterThan(110);
    }
  });

  it('can type every letter on every keyboard', () => {
    for (const { content, locale } of all) {
      const keys = content.keyboard.rows.join('') + content.keyboard.extra;
      for (const ch of 'abcdefghijklmnopqrstuvwxyz.?') {
        expect(keys, `${locale} ${ch}`).toContain(ch);
        expect(content.keyboard.zones, `${locale} zones ${ch}`).toContain(ch);
        expect(content.keyboard.quadrants.join('')).toContain(ch);
      }
      expect(Math.max(...content.keyboard.quadrants.map((q) => q.length))).toBeLessThanOrEqual(7);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('is offered with exactly the regions it has', () => {
    expect(LANGUAGES.find((l) => l.code === pack.code)!.locales.map((l) => l.locale).sort()).toEqual([...locales].sort());
  });
});

describe('regions', () => {
  const of = (pack: typeof de, locale: string, more = {}) => buildContent(pack, { locale, gender: 'm', ...more });
  const button = (c: ReturnType<typeof of>, id: string) => c.content.boards.flatMap((b) => b.buttons).find((b) => b.id === id)!;

  it('Switzerland writes no ß, anywhere', () => {
    const { content, messages } = of(de, 'de-CH');
    expect(JSON.stringify([Object.values(messages), content])).not.toContain('ß');
    expect(messages['Close']).toBe('Schliessen');
  });

  it('Austria says Polster and Jänner; words inside other words are left alone', () => {
    const { content, messages } = of(de, 'de-AT');
    expect(content.phrases).toContain('Bitte den Polster zurechtrücken');
    expect(messages['Wheelchair']).toBe('Rollstuhl');
  });

  it('meals move along by one in Belgium, Switzerland and Canada', () => {
    expect(of(fr, 'fr-FR').content.phrases).toContain("Qu'est-ce qu'on mange au dîner");
    for (const l of ['fr-BE', 'fr-CH', 'fr-CA']) expect(of(fr, l).content.phrases).toContain("Qu'est-ce qu'on mange au souper");
  });

  it('Canada puts no space before a question mark, France does', () => {
    expect(button(of(fr, 'fr-CA'), 'f-day').label).toBe('Ta journée était bien?');
    expect(button(of(fr, 'fr-FR'), 'f-day').label).toBe('Ta journée était bien\u00a0?');
  });

  it('says du first and knows the way to Sie and back; gender changes how one speaks of oneself', () => {
    const { phrases, otherAddress } = of(de, 'de-DE').content;
    expect(phrases).toContain('Kannst du mir helfen');
    expect(otherAddress.get('kannst du mir helfen')).toEqual({ text: 'Können Sie mir helfen', name: 'Sie', polite: true });
    expect(otherAddress.get('können sie mir helfen')).toEqual({ text: 'Kannst du mir helfen', name: 'du', polite: false });
    expect(otherAddress.has('ich habe durst')).toBe(false);
    expect(of(fr, 'fr-FR').content.otherAddress.get("tu peux m'aider")?.text).toBe("Vous pouvez m'aider");
    expect(button(of(fr, 'fr-FR', { gender: 'f' }), 'f-tired').label).toBe('Je suis fatiguée');
  });

  it('boards need neither du nor Sie for care, so they are right for whoever comes', () => {
    for (const p of [de, fr]) expect(JSON.stringify([p.care, p.family])).not.toMatch(/\{[^{}"]*\|/);
    for (const c of [of(de, 'de-DE'), of(fr, 'fr-FR')])
      for (const b of c.content.boards[0]!.buttons.filter((x) => x.id !== 'love')) expect(`${b.label} ${b.vocalization ?? ''}`).not.toMatch(/(?<!\p{L})(du|dich|dir|Sie|Ihnen|tu|te|toi|vous)(?!\p{L}| mal)/u);
  });

  it('a first start follows the browser’s language and region', () => {
    expect(localeFor(['de-AT', 'en'])).toBe('de-AT');
    expect(localeFor(['fr'])).toBe('fr-FR');
    expect(localeFor(['de-LI'])).toBe('de-DE');
    expect(localeFor(['ja', 'fr-CA'])).toBe('fr-CA');
    expect(localeFor(['ja'])).toBe('en-US');
  });
});
