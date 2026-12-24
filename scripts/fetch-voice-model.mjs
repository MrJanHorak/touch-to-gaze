// Downloads the offline voice model once, into public/models/pocket-tts-<language>/, so the
// app serves it itself and never contacts another host for it (D-011, D-020).
//
//   npm run voice-model                English
//   npm run voice-model -- de fr       German and French
//
// Model: Kyutai Pocket TTS (CC BY 4.0), as exported to ONNX by
// thewh1teagle/pocket-tts-onnx: the speech model, its tokenizer and voices, and the
// voice encoder that lets the app make a voice from the person's own recordings.
// Kyutai's terms forbid cloning a voice without explicit, lawful consent.
//
// The folder on Hugging Face is resolved to a commit and every file is checked
// against the SHA-256 in its manifest. Safe to re-run: verified files are skipped.
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const REPO = 'thewh1teagle/pocket-tts-onnx';
// Our language codes; the folders on Hugging Face have the same names.
const LANGUAGES = ['en', 'de', 'fr'];
const HUB = 'https://huggingface.co';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function sha256Of(file) {
  const h = createHash('sha256');
  await pipeline(createReadStream(file), h);
  return h.digest('hex');
}

/**
 * The manifest may hold the full SHA-256 or (as pocket-tts-onnx's does) its first
 * 16+ hex characters. Accept a matching prefix of at least 16 characters.
 */
function digestMatches(actual, expected) {
  const e = String(expected).toLowerCase();
  return e.length >= 16 && /^[0-9a-f]+$/.test(e) && actual.startsWith(e);
}

async function download(url, to) {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`download failed (${r.status}): ${url}`);
  mkdirSync(dirname(to), { recursive: true });
  const part = `${to}.part`;
  await pipeline(Readable.fromWeb(r.body), createWriteStream(part));
  renameSync(part, to);
}

async function main() {
  const wanted = process.argv.slice(2).length ? process.argv.slice(2) : ['en'];
  const unknown = wanted.filter((l) => !LANGUAGES.includes(l));
  if (unknown.length) throw new Error(`unknown language: ${unknown.join(', ')} (choose from ${LANGUAGES.join(', ')})`);
  const info = await (await fetch(`${HUB}/api/models/${REPO}/revision/main`)).json();
  const rev = info.sha;
  if (!rev) throw new Error(`could not resolve ${REPO} on Hugging Face`);
  for (const language of wanted) await fetchLanguage(language, rev);
  console.log('fetch-voice-model: done. Start the app and choose Settings → Voice → Offline voice.');
}

async function fetchLanguage(FOLDER, rev) {
  const dest = join(root, 'public', 'models', `pocket-tts-${FOLDER}`);
  const base = `${HUB}/${REPO}/resolve/${rev}/${FOLDER}/`;

  const res = await fetch(`${base}manifest.json`);
  if (!res.ok) throw new Error(`no model for "${FOLDER}" in ${REPO} (${res.status})`);
  const manifest = await res.json();
  if (!manifest?.model?.file || !manifest?.assets?.file) throw new Error('unexpected manifest.json');
  if (!manifest.encoder) throw new Error('this export has no voice encoder, so it cannot make a voice from recordings');
  const files = [manifest.model, manifest.assets, manifest.encoder];
  const total = files.reduce((n, f) => n + (f.bytes ?? 0), 0);
  console.log(`fetch-voice-model: ${REPO}@${rev.slice(0, 7)}/${FOLDER}, about ${(total / 1e6).toFixed(0)} MB, into ${dest}`);

  const verified = {};
  for (const f of files) {
    const to = join(dest, f.file);
    if (existsSync(to) && f.sha256) {
      const have = await sha256Of(to);
      if (digestMatches(have, f.sha256)) {
        verified[f.file] = have;
        console.log(`  ✓ ${f.file} (already here, checksum OK)`);
        continue;
      }
    }
    await download(base + f.file, to);
    const got = await sha256Of(to);
    if (f.sha256 && !digestMatches(got, f.sha256)) throw new Error(`${f.file}: checksum mismatch (expected ${f.sha256}…, got ${got})`);
    verified[f.file] = got;
    console.log(`  ↓ ${f.file}${f.sha256 ? ' (checksum OK)' : ''}`);
  }

  writeFileSync(join(dest, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  writeFileSync(
    join(dest, 'SOURCE.json'),
    JSON.stringify(
      {
        model: `Kyutai Pocket TTS (${FOLDER}), ONNX export`,
        license: 'CC BY 4.0 — attribution: Kyutai (pocket-tts) and thewh1teagle (ONNX export)',
        terms: 'Kyutai prohibits voice cloning without explicit and lawful consent.',
        source: `${HUB}/${REPO}/tree/${rev}/${FOLDER}`,
        revision: rev,
        bytes: total,
        // Full SHA-256 of every file as downloaded, for later integrity checks.
        sha256: verified,
      },
      null,
      2,
    ) + '\n',
  );
}

main().catch((e) => {
  console.error(`fetch-voice-model: ${e.message}`);
  process.exit(1);
});
