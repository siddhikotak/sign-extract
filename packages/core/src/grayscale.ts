/**
 * Convert RGBA pixels to a single-channel grayscale buffer using the standard
 * Rec. 601 luma weights:
 *
 *   gray = 0.299*R + 0.587*G + 0.114*B
 *
 * The source has already been composited over white during decode, so the
 * alpha channel is opaque and can be ignored. Output is a `Uint8Array` - one
 * byte per pixel - as the rest of the pipeline expects 0-255 intensities.
 */
export function toGrayscale(rgba: Uint8ClampedArray, pixelCount: number): Uint8Array {
  const gray = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const base = i << 2;
    // Rounded to the nearest byte; the +0.5 avoids a separate Math.round call.
    gray[i] = (rgba[base] * 0.299 + rgba[base + 1] * 0.587 + rgba[base + 2] * 0.114 + 0.5) | 0;
  }
  return gray;
}
