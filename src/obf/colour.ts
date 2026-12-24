/*
 * Boards from other apps often use bright pastel buttons made for dark text. Here text is
 * off-white on dark to spare tired eyes, so bright colours are shown darker, same hue.
 * Only the display changes: the board keeps its own colour for when it is shared again.
 */

const MAX_LUMINANCE = 0.075; // keeps off-white text at about 6:1 contrast or better

export function parseColour(v: string | undefined): [number, number, number] | null {
  if (!v) return null;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim())?.[1];
  if (hex) {
    const h = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  }
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)$/i.exec(v.trim());
  if (!rgb) return null;
  return [1, 2, 3].map((i) => Math.min(255, Number(rgb[i]))) as [number, number, number];
}

const lin = (c: number) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
export const luminance = ([r, g, b]: [number, number, number]): number => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

/** The colour to draw a button with; undefined = the normal tile colour. */
export function comfortColour(v: string | undefined): string | undefined {
  let c = parseColour(v);
  if (!c) return undefined;
  if (luminance(c) <= MAX_LUMINANCE) return v;
  while (luminance(c) > MAX_LUMINANCE) c = c.map((x) => x * 0.95) as [number, number, number];
  return `rgb(${c.map(Math.round).join(', ')})`;
}

/** Open Board Format asks for rgb(). */
export function obfColour(v: string | undefined): string | undefined {
  const c = parseColour(v);
  return c ? `rgb(${c.join(', ')})` : undefined;
}
