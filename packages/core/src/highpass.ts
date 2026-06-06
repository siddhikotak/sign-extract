import { clampByte } from './math.js';

/**
 * High-pass extraction: `diff = blurredBackground - grayscale`.
 *
 * Intuition: `blurred` is an estimate of the local paper brightness. On bare
 * paper `gray ≈ blurred`, so the difference is ~0. Where there is dark ink,
 * `gray` is much lower than the surrounding paper, so `blurred - gray` is a
 * strong positive signal. Negative values (specular highlights brighter than
 * their surroundings) are clamped to 0 - they are never ink.
 *
 * The result is a `Uint8Array` where ink is bright and paper is dark, ready for
 * Otsu thresholding.
 */
export function highPassExtract(
  blurred: Float32Array,
  grayscale: Uint8Array,
  size: number,
): Uint8Array {
  const diff = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    diff[i] = clampByte(blurred[i] - grayscale[i]);
  }
  return diff;
}
