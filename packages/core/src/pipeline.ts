import type { NormalizedOptions, ProcessedImage } from './types.js';
import { toGrayscale } from './grayscale.js';
import { blur, computeBlurRadius } from './blur.js';
import { highPassExtract } from './highpass.js';
import { computeOtsuThreshold, buildMask, applyInvert } from './otsu.js';
import { cleanupMask } from './cleanup.js';
import { renderOutput } from './render.js';

/**
 * The pure pixel pipeline. No DOM, no Canvas, no async - just typed arrays in,
 * typed array out. This is what runs inside the Web Worker (and the synchronous
 * fallback). Steps:
 *
 *   grayscale -> background blur -> high-pass -> Otsu -> invert -> cleanup -> render
 *
 * @param rgba   source pixels (already decoded, resized, white-composited)
 * @param onProgress reports 28..92 across the pipeline stages
 */
export function processImageData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: NormalizedOptions,
  onProgress: (percent: number) => void,
): ProcessedImage {
  const size = width * height;

  // Step 2 - grayscale
  const gray = toGrayscale(rgba, size);
  onProgress(28);

  // Step 3 - background estimation via heavy blur
  const radius =
    options.blurRadius === 'auto' ? computeBlurRadius(width, height) : options.blurRadius;
  const background = blur(gray, width, height, radius);
  onProgress(55);

  // Step 4 - high-pass extraction (ink becomes bright, paper ~0)
  const diff = highPassExtract(background, gray, size);
  onProgress(68);

  // Step 5 - Otsu threshold + auto-invert
  const threshold = computeOtsuThreshold(diff);
  const mask = buildMask(diff, threshold, options.thresholdAdjust);
  applyInvert(mask, options.invert);
  onProgress(82);

  // Step 6 - optional despeckle cleanup
  cleanupMask(mask, width, height, options.cleanup);
  onProgress(90);

  // Step 7 - render black ink on transparent background
  const data = renderOutput(gray, background, mask, size);
  onProgress(94);

  return { width, height, data };
}
