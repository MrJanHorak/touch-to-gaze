/* Turning an email into something pleasant to read and to listen to (pure). */

/** Where the copy of the earlier email begins, in the languages of the app. */
const QUOTE_STARTS = [
  /^\s*On\b[^\n]*(?:\n[^\n]*)?\bwrote:\s*$/m,
  /^\s*Am\b[^\n]*(?:\n[^\n]*)?\bschrieb\b[^\n]*(?:\n[^\n]*)?:\s*$/m,
  /^\s*Le\b[^\n]*(?:\n[^\n]*)?\ba écrit\s*:\s*$/m,
  /^\s*El\b[^\n]*(?:\n[^\n]*)?\bescribió:\s*$/m,
  /^\s*-{2,}\s*(?:Original Message|Ursprüngliche Nachricht|Message d.origine|Mensaje original)\s*-{2,}\s*$/im,
];

/** The new words only: without the copy of earlier emails, which would be read out again each time. */
export function readableText(raw: string): string {
  const text = raw.replace(/\r\n?/g, '\n').replace(/[\u200b\u200c\ufeff]/g, '');
  const at = Math.min(...QUOTE_STARTS.map((q) => q.exec(text)?.index ?? Infinity));
  const own = text
    .slice(0, at)
    .split('\n')
    .filter((l) => !/^\s*>/.test(l))
    .join('\n')
    // Gmail's stand-in for a picture in the text; the picture itself is shown.
    .replace(/\[(?:image|cid):[^\]\n]*\]/gi, '');
  const tidy = (s: string) => s.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  // Someone may write below or between the quoted lines: then show it all rather than nothing.
  return tidy(own) || tidy(text);
}

/** For listening: nobody wants to hear a web address spelled out. */
export const speakableText = (text: string, link: string): string => text.replace(/<?https?:\/\/\S+/g, link);
