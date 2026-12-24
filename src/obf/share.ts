import { msg, t } from '../i18n';
import JSZip from 'jszip';
import type { MessageClip } from '../types/voice';
import { OBF_FORMAT, type ObfBoard, type ObfButton, type ObfSound, type ObzManifest } from '../types/obf';
import { blobBytes } from '../util/blobBytes';
import { safeName } from '../util/download';
import { obfColour } from './colour';
import { buttonText, parseObf } from './validate';

/*
 * Sharing boards in the Open Board Format (R-24, D-027), so a speech therapist or another
 * AAC app can use them: one board as .obf, or several with pictures and sounds as .obz.
 * Pure: no app state, no storage.
 */

/** A message that can be shown to the person as it is. */
export class ShareError extends Error {}

/** The chosen board and every board it opens, directly or through others. */
export function withLinkedBoards(all: Record<string, ObfBoard>, rootId: string): ObfBoard[] {
  const out: ObfBoard[] = [];
  const seen = new Set<string>();
  const queue = [rootId];
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    const b = all[id];
    if (!b || seen.has(id)) continue;
    seen.add(id);
    out.push(b);
    for (const x of b.buttons) if (x.load_board?.id) queue.push(x.load_board.id);
  }
  return out;
}

/** Write boards (first = the one that opens) to an .obz. Recordings go in only when `clips` is given. */
export async function writeObz(boards: ObfBoard[], clips: Map<string, MessageClip> | null): Promise<Blob> {
  const zip = new JSZip();
  const path = new Map(boards.map((b, i) => [b.id, `boards/${i + 1}.obf`]));
  const manifest: ObzManifest = { format: OBF_FORMAT, root: path.get(boards[0]!.id)!, paths: { boards: Object.fromEntries(path), images: {}, sounds: {} } };
  for (const b of boards) {
    const sounds: ObfSound[] = [];
    for (const { ext_ttg_clip_id: clipId, ...s } of b.sounds) {
      if (!clipId) {
        if (s.data || s.url) sounds.push(s); // came with the board
        continue;
      }
      const clip = clips?.get(clipId);
      if (!clip) continue;
      const file = `sounds/${safeName(s.id)}.${clip.mimeType.includes('wav') ? 'wav' : safeName(clip.mimeType.split('/')[1]?.split(';')[0] ?? 'audio')}`;
      zip.file(file, await blobBytes(clip.blob));
      manifest.paths.sounds![s.id] = file;
      sounds.push({ ...s, path: file, content_type: clip.mimeType.split(';')[0] });
    }
    const has = new Set(sounds.map((s) => s.id));
    const buttons = b.buttons.map((x): ObfButton => {
      const { sound_id, ext_ttg_clip_chosen: _own, background_color, border_color, load_board, ...rest } = x;
      const to = load_board?.id ? path.get(load_board.id) : undefined;
      return {
        ...rest,
        ...(sound_id && has.has(sound_id) ? { sound_id } : {}),
        ...(obfColour(background_color) ? { background_color: obfColour(background_color) } : {}),
        ...(obfColour(border_color) ? { border_color: obfColour(border_color) } : {}),
        ...(load_board ? { load_board: { ...load_board, ...(to ? { path: to } : {}) } } : {}),
      };
    });
    zip.file(path.get(b.id)!, JSON.stringify({ ...b, buttons, sounds }, null, 2));
  }
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  return zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
}

export interface SharedBoards {
  /** First = the one to open. */
  boards: ObfBoard[];
  /** Sounds that came with them, to be stored in the message bank. */
  clips: MessageClip[];
}

const BAD = msg('That file is not a board this app can read (.obf or .obz).');
/** Sound and pictures are only ever treated as that, whatever the file claims. */
const mediaType = (v: unknown, kind: 'audio' | 'image'): string | null => {
  const t = typeof v === 'string' ? v.split(';')[0]! : '';
  return new RegExp(`^${kind}/[\\w.+-]+$`).test(t) ? t : null;
};

function fromDataUri(uri: string): { type: string; bytes: Uint8Array<ArrayBuffer> } | null {
  const m = /^data:([^;,]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(uri);
  if (!m) return null;
  try {
    return { type: m[1]!, bytes: Uint8Array.from(atob(m[2]!.replace(/\s/g, '')), (c) => c.charCodeAt(0)) };
  } catch {
    return null;
  }
}

/**
 * Read an .obf or .obz made here or by another app. Boards whose id is already in use get a
 * new one (and a number after their name), so importing can never overwrite a board here.
 */
export async function readShared(file: Blob, taken: { ids: ReadonlySet<string>; names: ReadonlySet<string> }, stamp = Date.now()): Promise<SharedBoards> {
  const bytes = await blobBytes(file);
  let zip: JSZip | null = null;
  const raw: { path: string; board: ObfBoard }[] = [];
  try {
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
      const manifest = JSON.parse((await zip.file('manifest.json')?.async('string')) ?? 'null') as Partial<ObzManifest> | null;
      const paths = Object.values(manifest?.paths?.boards ?? {});
      const root = typeof manifest?.root === 'string' ? manifest.root : paths[0];
      for (const p of [...new Set([root, ...paths])]) {
        const f = typeof p === 'string' ? zip.file(p) : null;
        if (!f) throw new ShareError(t('That file is damaged or incomplete: a board in it is missing.'));
        raw.push({ path: p!, board: parseObf(await f.async('string')) });
      }
    } else {
      raw.push({ path: '', board: parseObf(new TextDecoder().decode(bytes)) });
    }
  } catch (err) {
    throw err instanceof ShareError ? err : new ShareError(t(BAD));
  }
  if (!raw.length) throw new ShareError(t(BAD));

  // New ids and names where needed, then point the doors between these boards at them.
  const names = new Set(taken.names);
  const ids = new Map<string, string>();
  const byPath = new Map<string, string>();
  for (const [i, { path, board }] of raw.entries()) {
    const id = taken.ids.has(board.id) || [...ids.values()].includes(board.id) || board.id.startsWith('ttg-') ? `board-${stamp.toString(36)}-${i + 1}` : board.id;
    ids.set(board.id, id);
    byPath.set(path, id);
  }

  const clips: MessageClip[] = [];
  const boards: ObfBoard[] = [];
  for (const { board } of raw) {
    const base = (board.name ?? '').trim().slice(0, 60) || t('Shared board');
    let name = base;
    for (let n = 2; names.has(name); n++) name = `${base} (${n})`;
    names.add(name);

    const media = async (x: { path?: string; data?: string }): Promise<{ type?: string; bytes: Uint8Array<ArrayBuffer> } | null> => {
      if (typeof x.data === 'string') return fromDataUri(x.data);
      const f = typeof x.path === 'string' ? zip?.file(x.path) : null;
      return f ? { bytes: (await f.async('uint8array')) as Uint8Array<ArrayBuffer> } : null;
    };
    const sounds: ObfSound[] = [];
    for (const s of board.sounds) {
      const used = board.buttons.find((b) => b.sound_id !== undefined && String(b.sound_id) === String(s.id));
      const got = used && (await media(s));
      const type = mediaType(s.content_type, 'audio') ?? mediaType(got?.type, 'audio') ?? (/\.wav$/i.test(s.path ?? '') ? 'audio/wav' : /\.mp3$/i.test(s.path ?? '') ? 'audio/mpeg' : null);
      if (!used || !got?.bytes.length || !type) continue;
      const id = `clip-shared-${stamp.toString(36)}-${clips.length + 1}`;
      const text = buttonText(used) || t('Shared recording');
      // 'yours': it plays from its button only. Someone else's voice must not answer for typed words.
      clips.push({ id, label: text, text, blob: new Blob([got.bytes], { type }), mimeType: type, createdAt: stamp + clips.length, kind: 'yours', source: 'shared' });
      sounds.push({ id: String(s.id), ext_ttg_clip_id: id, content_type: type });
    }
    const images: ObfBoard['images'] = [];
    for (const { path: p, ...im } of board.images) {
      // Kept with the board (as data) so sharing it on doesn't lose its pictures.
      const f = typeof p === 'string' && !im.data ? zip?.file(p) : null;
      const type = mediaType(im.content_type, 'image') ?? (/\.png$/i.test(p ?? '') ? 'image/png' : /\.jpe?g$/i.test(p ?? '') ? 'image/jpeg' : /\.svg$/i.test(p ?? '') ? 'image/svg+xml' : null);
      images.push(f && type ? { ...im, content_type: type, data: `data:${type};base64,${await f.async('base64')}` } : im);
    }
    const has = new Set(sounds.map((s) => s.id));
    const buttons = board.buttons.map((b): ObfButton => {
      const { sound_id, load_board, ext_ttg_clip_chosen: _own, ...rest } = b;
      const target = load_board && ((load_board.path !== undefined && byPath.get(load_board.path)) || (load_board.id !== undefined && ids.get(String(load_board.id))));
      return {
        ...rest,
        ...(sound_id !== undefined && has.has(String(sound_id)) ? { sound_id: String(sound_id), ext_ttg_clip_chosen: true } : {}),
        // A door to a board that isn't in the file (or on a website) can't open here: it just says its words.
        ...(target ? { load_board: { id: target, name: load_board.name } } : {}),
      };
    });
    const { ext_ttg_generated: _gen, ...plain } = board;
    boards.push({ ...plain, id: ids.get(board.id)!, name, buttons, sounds, images });
  }
  return { boards, clips };
}
