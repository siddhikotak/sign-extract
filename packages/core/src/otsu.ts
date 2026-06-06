import { clampByte } from './math.js';

/**
 * Otsu's method: find the 0-255 threshold that maximises between-class variance
 * (equivalently, minimises intra-class variance) of a single-channel image.
 *
 * Runs in a single pass over a 256-bin histogram, so it is O(pixels + 256).
 */
export function computeOtsuThreshold(values: Uint8Array): number {
  const histogram = new Uint32Array(256);
  for (let i = 0; i < values.length; i++) histogram[values[i]]++;

  const total = values.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * histogram[t];

  let sumB = 0;
  let weightB = 0;
  let maxVariance = -1;
  let threshold = 127;

  for (let t = 0; t < 256; t++) {
    weightB += histogram[t];
    if (weightB === 0) continue;
    const weightF = total - weightB;
    if (weightF === 0) break;

    sumB += t * histogram[t];
    const meanB = sumB / weightB;
    const meanF = (sum - sumB) / weightF;
    const between = weightB * weightF * (meanB - meanF) * (meanB - meanF);
    if (between > maxVariance) {
      maxVariance = between;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Build a binary foreground mask from the high-pass image.
 *
 * The high-pass image has ink **bright** and paper **dark**, so foreground is
 * `value > threshold`. `thresholdAdjust` shifts the threshold in 0-255 units:
 * a positive value lowers the bar (keeps more, fainter ink), negative raises it.
 *
 * @returns the mask (1 = ink, 0 = background).
 */
export function buildMask(
  values: Uint8Array,
  threshold: number,
  thresholdAdjust: number,
): Uint8Array {
  const cutoff = clampByte(threshold - thresholdAdjust);
  const mask = new Uint8Array(values.length);
  for (let i = 0; i < values.length; i++) {
    mask[i] = values[i] > cutoff ? 1 : 0;
  }
  return mask;
}

/**
 * Auto-correct polarity. A signature is sparse, so its mask should cover a
 * small minority of pixels. If the foreground covers the majority, the polarity
 * is almost certainly inverted, so flip it in place.
 *
 * @param invert `'auto'` to decide from coverage, or a boolean to force it.
 * @returns the (possibly flipped) mask.
 */
export function applyInvert(mask: Uint8Array, invert: 'auto' | boolean): Uint8Array {
  let flip: boolean;
  if (invert === 'auto') {
    let foreground = 0;
    for (let i = 0; i < mask.length; i++) foreground += mask[i];
    flip = foreground * 2 > mask.length;
  } else {
    flip = invert;
  }
  if (flip) {
    for (let i = 0; i < mask.length; i++) mask[i] ^= 1;
  }
  return mask;
}
