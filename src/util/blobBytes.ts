/** Bytes of a stored recording (FileReader fallback for older Blob implementations). */
export function blobBytes(b: Blob): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof b.arrayBuffer === 'function') return b.arrayBuffer().then((a) => new Uint8Array(a));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(b);
  });
}
