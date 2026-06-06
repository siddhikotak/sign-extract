import type { SignatureInput, NormalizedOptions } from './types.js';
import { createCanvas, get2dContext, drawableToImageData } from './canvas.js';

/* ------------------------------------------------------------------ *
 * String input detection (data URL / remote URL / raw base64).
 * ------------------------------------------------------------------ */

function isDataUrl(value: string): boolean {
  return /^data:/i.test(value);
}

function isRemoteUrl(value: string): boolean {
  return /^(https?:)?\/\//i.test(value);
}

function isBareBase64(value: string): boolean {
  return value.length > 32 && /^[A-Za-z0-9+/=\s]+$/.test(value);
}

/** Decode a `data:` URL into a Blob without going through `fetch`. */
export function dataUrlToBlob(url: string): Blob {
  const match = /^data:([^;,]+)?(?:;charset=[^;,]+)?(;base64)?,(.*)$/i.exec(url);
  if (!match) throw new Error('Invalid data URL input.');
  const mime = match[1] || 'image/png';
  const body = match[3] ?? '';
  const binary = match[2] ? atob(body) : decodeURIComponent(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function fetchRemoteBlob(url: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(url, { mode: 'cors' });
  } catch {
    throw new Error('Failed to fetch remote image. Check network access and CORS policy.');
  }
  if (!response.ok) {
    throw new Error(`Remote image request failed with status ${response.status}.`);
  }
  return response.blob();
}

/** Normalise binary-ish inputs (Blob/ArrayBuffer/string) into a Blob. */
export async function inputToBlob(input: Blob | File | ArrayBuffer | string): Promise<Blob> {
  if (input instanceof Blob) return input;
  if (input instanceof ArrayBuffer) return new Blob([input]);
  if (typeof input === 'string') {
    if (isDataUrl(input)) return dataUrlToBlob(input);
    if (isRemoteUrl(input)) return fetchRemoteBlob(input);
    if (isBareBase64(input)) {
      return new Blob([Uint8Array.from(atob(input.replace(/\s+/g, '')), (c) => c.charCodeAt(0))]);
    }
  }
  throw new Error('Unsupported image input.');
}

/** Decode via a `<img>` element. Reliable across formats, including SVG. */
async function imageElementToImageData(blob: Blob, maxWidth: number): Promise<ImageData> {
  if (typeof Image === 'undefined') {
    throw new Error('Image decoding requires createImageBitmap or Image support.');
  }
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const element = new Image();
    element.onload = () => {
      URL.revokeObjectURL(url);
      resolve(element);
    };
    element.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image input.'));
    };
    element.src = url;
  });
  return drawableToImageData(
    image,
    image.naturalWidth || image.width,
    image.naturalHeight || image.height,
    maxWidth,
  );
}

async function blobToImageData(blob: Blob, maxWidth: number): Promise<ImageData> {
  // Prefer createImageBitmap (fast, works off the main thread). It can reject
  // on some inputs though - notably SVG blobs in several browsers - so fall
  // back to the universally-supported <img> decode path.
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      try {
        return drawableToImageData(bitmap, bitmap.width, bitmap.height, maxWidth);
      } finally {
        bitmap.close();
      }
    } catch {
      return imageElementToImageData(blob, maxWidth);
    }
  }
  return imageElementToImageData(blob, maxWidth);
}

/**
 * Decode and downscale any {@link SignatureInput} into an `ImageData`.
 * This runs on the calling thread (it needs DOM/Canvas APIs); the heavy pixel
 * math happens later in {@link processImageData}.
 */
export async function decodeInput(
  input: SignatureInput,
  options: NormalizedOptions,
): Promise<ImageData> {
  const { maxWidth } = options;

  if (input instanceof ImageData) {
    if (input.width <= maxWidth) {
      // Re-draw so transparent pixels are flattened onto white, consistently.
      const canvas = createCanvas(input.width, input.height);
      const context = get2dContext(canvas);
      context.putImageData(input, 0, 0);
      return drawableToImageData(
        canvas as unknown as CanvasImageSource,
        input.width,
        input.height,
        maxWidth,
      );
    }
    const canvas = createCanvas(input.width, input.height);
    get2dContext(canvas).putImageData(input, 0, 0);
    return drawableToImageData(
      canvas as unknown as CanvasImageSource,
      input.width,
      input.height,
      maxWidth,
    );
  }

  if (typeof ImageBitmap !== 'undefined' && input instanceof ImageBitmap) {
    return drawableToImageData(input, input.width, input.height, maxWidth);
  }
  if (typeof HTMLImageElement !== 'undefined' && input instanceof HTMLImageElement) {
    return drawableToImageData(
      input,
      input.naturalWidth || input.width,
      input.naturalHeight || input.height,
      maxWidth,
    );
  }
  if (typeof HTMLCanvasElement !== 'undefined' && input instanceof HTMLCanvasElement) {
    return drawableToImageData(input, input.width, input.height, maxWidth);
  }

  const blob = await inputToBlob(input as Blob | File | ArrayBuffer | string);
  return blobToImageData(blob, maxWidth);
}
