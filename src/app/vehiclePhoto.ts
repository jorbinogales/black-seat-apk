/** Longest side of the stored photo, in pixels, and the JPEG quality. A phone photo (12 MP, ~4 MB) ends up ~150–300 KB. */
export const PHOTO_MAX_SIDE = 1280;
export const PHOTO_QUALITY = 0.7;

/** Size that fits `max` on its longest side keeping the ratio. Never enlarges. */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * The file the camera (or the gallery) returned → JPEG data URL, longest side ≤ 1280 px, quality 0.7.
 * `createImageBitmap` applies the EXIF orientation, so phone photos are not stored sideways. Rejects if the file is not an image.
 */
export async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
  } finally {
    bitmap.close();
  }
}
