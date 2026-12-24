/** Phone photos are far larger than any screen: smaller copies keep the app quick over days. Rejects if the browser can't read the picture. */
export async function shrinkPhoto(blob: Blob, longest = 1920): Promise<Blob> {
  const bitmap = await createImageBitmap(blob); // the right way up, as the phone noted it
  try {
    const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
    // Small ones, and moving pictures, stay as they are.
    if (scale === 1 || blob.type === 'image/gif') return blob;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const g = canvas.getContext('2d');
    if (!g) return blob;
    g.fillStyle = '#fff'; // behind transparent pictures
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((done) => canvas.toBlob((b) => done(b ?? blob), 'image/jpeg', 0.88));
  } finally {
    bitmap.close();
  }
}
