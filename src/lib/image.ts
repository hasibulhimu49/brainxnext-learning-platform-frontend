/**
 * Crop an image file to a centred square, shrink it to `size` px and return it as a JPEG data URL
 * (about 50 kB at the default size), so a profile photo stays small enough to store and send.
 */
export const squareJpeg = async (file: Blob, size = 512, quality = 0.85): Promise<string> => {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");
    // JPEG has no transparency: see-through PNG areas become white, not black
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    bitmap.close();
  }
};
