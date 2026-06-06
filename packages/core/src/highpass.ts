import { clampByte } from './math.js';

/**
 * High-pass extraction: `diff = |blurredBackground - grayscale|`.
 *
 * Intuition: `blurred` is an estimate of the local paper brightness. On bare
 * paper `gray ≈ blurred`, so the difference is ~0. Where there is ink, `gray`
 * deviates strongly from the surrounding paper, so the difference is large.
 *
 * Taking the **absolute** deviation makes the step polarity-agnostic: it picks
 * up dark ink on light paper *and* light ink (chalk, gel pen, white-on-black)
 * on a dark background equally well. Either way the output is a `Uint8Array`
 * where ink is bright and paper is ~0, ready for Otsu thresholding.
 */
export function highPassExtract(
  blurred: Float32Array,
  grayscale: Uint8Array,
  size: number,
): Uint8Array {
  const diff = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    const d = blurred[i] - grayscale[i];
    diff[i] = clampByte(d < 0 ? -d : d);
  }
  return diff;
}
