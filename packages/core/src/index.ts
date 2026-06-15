/**
 * sign-extract - extract clean, transparent signature PNGs from photos and scans,
 * entirely in the browser. Zero runtime dependencies.
 *
 * @example
 * ```ts
 * import { extractSignature, toObjectURL } from 'sign-extract';
 *
 * const result = await extractSignature(file);
 * img.src = toObjectURL(result);          // preview
 * download(result.blob, 'signature.png'); // save
 * ```
 */
import type { ExtractOptions, ExtractResult, SignatureInput, ProcessedImage } from './types.js';
import { normalizeOptions } from './options.js';
import { decodeInput } from './decode.js';
import { processImageData } from './pipeline.js';
import { encodeToBlob, toImageData } from './encode.js';
import { processInWorker, isWorkerSupported } from './worker/worker-client.js';

/** Current package version. */
export const VERSION = '0.1.0';

/** Yield to the event loop so a long synchronous step doesn't freeze the UI. */
function nextTick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Extract a clean signature from an image.
 *
 * The image is downscaled, the paper/background is estimated and removed, the
 * ink is isolated with automatic Otsu thresholding, and the result is rendered
 * as black strokes on a transparent background.
 *
 * @param input   any supported image source (File, Blob, URL, ImageData, ...)
 * @param options optional tuning - see {@link ExtractOptions}
 * @returns the cleaned PNG blob plus its `ImageData` and dimensions
 */
export async function extractSignature(
  input: SignatureInput,
  options?: ExtractOptions,
): Promise<ExtractResult> {
  if (input == null) throw new Error('extractSignature: missing input image.');

  const normalized = normalizeOptions(options);
  const onProgress = typeof options?.onProgress === 'function' ? options.onProgress : () => {};

  // Decode + resize on the calling thread (needs DOM/Canvas).
  onProgress(4);
  const imageData = await decodeInput(input, normalized);
  onProgress(18);

  let processed: ProcessedImage;
  if (normalized.useWorker && isWorkerSupported()) {
    try {
      processed = await processInWorker(
        imageData.data,
        imageData.width,
        imageData.height,
        normalized,
        onProgress,
      );
    } catch {
      // Worker unavailable/blocked (CSP, file://, older browser) - run inline.
      await nextTick();
      processed = processImageData(
        imageData.data,
        imageData.width,
        imageData.height,
        normalized,
        onProgress,
      );
    }
  } else {
    await nextTick();
    processed = processImageData(
      imageData.data,
      imageData.width,
      imageData.height,
      normalized,
      onProgress,
    );
  }

  const blob = await encodeToBlob(processed);
  onProgress(100);

  return {
    blob,
    imageData: toImageData(processed),
    width: processed.width,
    height: processed.height,
  };
}

/**
 * Convenience helper: create an object URL for the result (or any Blob).
 * Remember to call `URL.revokeObjectURL` when you are done with it.
 */
export function toObjectURL(source: ExtractResult | Blob): string {
  const blob = source instanceof Blob ? source : source.blob;
  return URL.createObjectURL(blob);
}

export type {
  ExtractOptions,
  ExtractResult,
  SignatureInput,
  NormalizedOptions,
  ProcessedImage,
} from './types.js';
export { DEFAULT_OPTIONS } from './options.js';
