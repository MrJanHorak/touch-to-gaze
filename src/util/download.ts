/** Offer a file made on this device as a download. Nothing is uploaded. */
export function downloadBlob(blob: Blob, name: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  // Large files need a while to be written before the address can be released.
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

/** File names that work on every system (letters, digits, spaces, . _ -). */
export function safeName(s: string): string {
  return (
    s
      .replace(/[‘’]/g, '')
      .replace(/[^\p{L}\p{N} ._-]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60) || 'recording'
  );
}
