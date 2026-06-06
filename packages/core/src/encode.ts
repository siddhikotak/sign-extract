import type { ProcessedImage } from './types.js';
import { createCanvas, get2dContext } from './canvas.js';

/**
 * Encode a processed RGBA buffer into a `image/png` Blob.
 *
 * Works on the main thread (`HTMLCanvasElement.toBlob`) and inside a worker
 * (`OffscreenCanvas.convertToBlob`). PNG is the only sensible output here -
 * it is the one widely-supported format that preserves the alpha channel.
 */
export async function encodeToBlob(image: ProcessedImage): Promise<Blob> {
  const { width, height, data } = image;
  const canvas = createCanvas(width, height);
  const context = get2dContext(canvas);
  context.putImageData(new ImageData(data, width, height), 0, 0);

  if ('convertToBlob' in canvas && typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type: 'image/png' });
  }
  if ('toBlob' in canvas && typeof canvas.toBlob === 'function') {
    return new Promise<Blob>((resolve, reject) => {
      (canvas as HTMLCanvasElement).toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode output PNG.'));
      }, 'image/png');
    });
  }
  throw new Error('PNG encoding is unavailable in this environment.');
}

/** Build an `ImageData` from a processed buffer (clones the bytes). */
export function toImageData(image: ProcessedImage): ImageData {
  return new ImageData(new Uint8ClampedArray(image.data), image.width, image.height);
}
