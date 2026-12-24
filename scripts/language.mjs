// Help for adding and keeping up a language (docs/ADDING-A-LANGUAGE.md):
//
//   npm run language -- new es "Español" es-ES "España"    start a language
//   npm run language -- update                              after the app's text changed: add new texts, drop old ones
//   npm run language -- check es                            what is still missing or looks wrong
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appTexts } from './app-texts.mjs';

const packs = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'i18n', 'packs');
const read = (code, file) => JSON.parse(readFileSync(join(packs, code, file), 'utf8'));
const save = (code, file, data) => writeFileSync(join(packs, code, file), `${JSON.stringify(data, null, 2)}\n`);
const codes = () => readdirSync(packs, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const stop = (text) => {
  console.error(`language: ${text}`);
  process.exit(1);
};

const [command, code, name, locale, region] = process.argv.slice(2);

function start() {
  if (!/^[a-z]{2}$/.test(code ?? '') || !name || !/^[a-z]{2}-[A-Z]{2}$/.test(locale ?? '') || !locale.startsWith(code) || !region)
    stop('use: npm run language -- new <two-letter code> "<name in the language>" <code-REGION> "<region in the language>"\n  for example: npm run language -- new es "Español" es-ES "España"');
  if (code === 'en' || existsSync(join(packs, code))) stop(`"${code}" is already here`);
  mkdirSync(join(packs, code));
  save(code, 'about.json', { name, draft: true, regions: { [locale]: region }, voice: null, lastResort: { about: '', again: '', phrases: ['', '', '', '', '', ''] } });
  save(code, 'messages.json', Object.fromEntries(appTexts().map((x) => [x, ''])));
  writeFileSync(join(packs, code, 'index.ts'), readFileSync(join(packs, 'template.txt'), 'utf8').replaceAll('{{code}}', code).replaceAll('{{name}}', name).replaceAll('{{locale}}', locale));
  console.log(`Started ${name} in src/i18n/packs/${code}/:`);
  console.log('  index.ts       boards, phrases, recording ideas, keyboard: start here, urgent phrases first');
  console.log('  about.json     the six phrases for emergencies, and the name of the offline voice if there is one');
  console.log('  messages.json  the text of the app; empty ones show in English for now');
  console.log(`Then: npm run language -- check ${code}`);
}

function update() {
  const texts = appTexts();
  for (const c of codes()) {
    const old = read(c, 'messages.json');
    const next = Object.fromEntries(texts.map((x) => [x, old[x] ?? '']));
    save(c, 'messages.json', next);
    console.log(`${c}: ${texts.filter((x) => !(x in old)).length} new, ${Object.keys(old).filter((x) => !(x in next)).length} no longer used, ${texts.filter((x) => !next[x]).length} to translate`);
  }
}

function check() {
  if (!codes().includes(code)) stop(`there is no "${code}" yet; there are: ${codes().join(', ')}`);
  const m = read(code, 'messages.json');
  const texts = appTexts();
  const marks = (s) => (s.match(/\{\d\}/g) ?? []).sort().join();
  const list = (title, xs) => {
    if (!xs.length) return;
    console.log(`\n${title} (${xs.length}):`);
    xs.slice(0, 15).forEach((x) => console.log(`  ${x.slice(0, 110)}`));
    if (xs.length > 15) console.log(`  … and ${xs.length - 15} more`);
  };
  const missing = texts.filter((x) => !m[x]);
  console.log(`${read(code, 'about.json').name}: ${texts.length - missing.length} of ${texts.length} texts translated (${Math.floor(((texts.length - missing.length) / texts.length) * 100)}%)`);
  list('Still in English', missing);
  list('A {0} is missing or extra', texts.filter((x) => m[x] && marks(x) !== marks(m[x])));
  list('The same as English: on purpose?', texts.filter((x) => m[x] === x && /[a-z]{4}/.test(x)));
  list('Much longer than the English, may not fit', texts.filter((x) => m[x] && x.length > 5 && m[x].length > x.length * 2 + 8));
  list('Not used by the app any more (npm run language -- update removes them)', Object.keys(m).filter((x) => !texts.includes(x)));
  if (!existsSync(join(packs, code, 'words.json'))) console.log('\nNo words.json yet: spelling help and most word suggestions are off.');
  console.log(`\nBoards, phrases and keyboards are checked by: npx vitest run src/i18n`);
}

({ new: start, update, check })[command]?.() ?? (command in { new: 1, update: 1, check: 1 } || stop('use: npm run language -- new | update | check <code>'));
