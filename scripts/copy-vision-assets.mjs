// Copies MediaPipe's WASM runtime from node_modules into public/ so camera
// modes work offline and no frame or request ever goes to a CDN (D-009, R-15).
// Runs before `dev` and `build`; the output folder is git-ignored.
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const dest = join(root, 'public', 'mediapipe');
// The non-module build: FilesetResolver.forVisionTasks(base) loads these names.
const files = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm'];

if (!existsSync(src)) {
  console.error('copy-vision-assets: @mediapipe/tasks-vision is not installed. Run `npm install`.');
  process.exit(1);
}
mkdirSync(dest, { recursive: true });
for (const f of files) {
  const from = join(src, f);
  const to = join(dest, f);
  if (existsSync(to) && statSync(to).size === statSync(from).size) continue;
  copyFileSync(from, to);
  console.log(`copy-vision-assets: ${f}`);
}
