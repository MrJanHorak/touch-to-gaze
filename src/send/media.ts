import type { MediaRef } from './types';

/* Which attachments of an email can be shown here (pure). */

/** Smaller pictures are almost always logos in signatures. */
const SMALLEST_PHOTO = 6000;
/** Email allows about 25 MB, some accounts 50; more would be too much for a tablet's memory. */
const LARGEST = 55_000_000;
const MOST = 20;

/** Some mail programs send everything as "octet-stream", so the name counts too. */
export function kindOf(type: string, name: string): MediaRef['kind'] | null {
  if (/^image\/(?!svg)/i.test(type)) return 'photo';
  if (/^video\//i.test(type)) return 'video';
  if (!/octet-stream|^$/i.test(type)) return null;
  if (/\.(jpe?g|png|gif|webp|avif|bmp|heic|heif)$/i.test(name)) return 'photo';
  return /\.(mp4|m4v|mov|webm|3gp)$/i.test(name) ? 'video' : null;
}

/** iPhone videos come as "quicktime", which browsers refuse by name although they can play what is inside. */
const playableType = (kind: MediaRef['kind'], type: string): string => (kind === 'video' ? (/webm/i.test(type) ? 'video/webm' : 'video/mp4') : /^image\//i.test(type) ? type : 'image/jpeg');

export function checkedMedia(raw: Record<string, unknown>): { media: MediaRef[]; files: number } {
  // `photos` and `files`: from the script before videos.
  const list: unknown[] = Array.isArray(raw.attachments) ? raw.attachments : Array.isArray(raw.photos) ? raw.photos : [];
  const media: MediaRef[] = [];
  let files = typeof raw.files === 'number' ? raw.files : 0;
  for (const x of list) {
    const a = x as { i?: unknown; type?: unknown; name?: unknown; size?: unknown } | null;
    if (!a || !Number.isInteger(a.i) || typeof a.type !== 'string') continue;
    const size = typeof a.size === 'number' ? a.size : 0;
    const kind = kindOf(a.type, typeof a.name === 'string' ? a.name : '');
    if (kind === 'photo' && size < SMALLEST_PHOTO) continue;
    if (kind && size <= LARGEST && media.length < MOST) media.push({ i: a.i as number, kind, type: playableType(kind, a.type), size });
    else files++;
  }
  return { media, files };
}

/** Large videos are often sent as a link to a cloud album instead, which can't be opened here. */
export const hasSharedLink = (text: string): boolean => /https:\/\/(?:drive\.google\.com|photos\.app\.goo\.gl|photos\.google\.com|(?:www|share)\.icloud\.com|(?:www\.)?dropbox\.com|1drv\.ms|wetransfer\.com|we\.tl)\//i.test(text);
