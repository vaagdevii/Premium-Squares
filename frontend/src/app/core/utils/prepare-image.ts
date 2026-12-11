/**
 * Makes a photo small enough to upload.
 *
 * The hosting platform accepts requests of up to about 4.5 MB, and phone
 * and camera photos are often larger. A large photo is scaled down and
 * saved as JPEG in the browser before it is sent; 2560 pixels on the long
 * side is more than the website ever displays. Small files are sent as
 * they are.
 */
export const UPLOAD_LIMIT_BYTES = 3.5 * 1024 * 1024;
/** Largest original accepted before shrinking. */
export const ORIGINAL_LIMIT_MB = 40;

const MAX_SIDE = 2560;
const QUALITIES = [0.86, 0.76, 0.66, 0.56];

export class ImageTooLargeError extends Error {
  constructor(readonly fileName: string) {
    super('"' + fileName + '" could not be made small enough to upload.');
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

export async function prepareImage(file: File): Promise<File> {
  if (file.size <= UPLOAD_LIMIT_BYTES) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // The browser cannot read this format, so it cannot be shrunk here.
    throw new ImageTooLargeError(file.name);
  }

  try {
    let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    // Two passes: if the first is still too large, halve the dimensions.
    for (let pass = 0; pass < 2; pass += 1, scale /= 2) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) break;

      // JPEG has no transparency; white is the page background.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of QUALITIES) {
        const blob = await toBlob(canvas, quality);
        if (blob && blob.size <= UPLOAD_LIMIT_BYTES) {
          const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
          return new File([blob], name, { type: 'image/jpeg', lastModified: file.lastModified });
        }
      }
    }
  } finally {
    bitmap.close();
  }
  throw new ImageTooLargeError(file.name);
}
