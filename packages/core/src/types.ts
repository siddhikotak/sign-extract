/**
 * Public type definitions for sign-extract.
 *
 * The API is intentionally tiny: one function, one options object, one result.
 */

/**
 * Anything that can be turned into pixels in the browser.
 *
 * - `File` / `Blob`     - e.g. from an `<input type="file">` or drag-and-drop.
 * - `ImageBitmap`       - already-decoded bitmap.
 * - `HTMLImageElement`  - a loaded `<img>` element.
 * - `HTMLCanvasElement` - an existing canvas.
 * - `ImageData`         - raw RGBA pixels.
 * - `ArrayBuffer`       - encoded image bytes (png/jpeg/webp/...).
 * - `string`            - a data URL, an http(s) URL, or a base64 payload.
 */
export type SignatureInput =
  | File
  | Blob
  | ImageBitmap
  | HTMLImageElement
  | HTMLCanvasElement
  | ImageData
  | ArrayBuffer
  | string;

/** User-facing options. Every field is optional and has a sensible default. */
export interface ExtractOptions {
  /**
   * Maximum output width in pixels. The image is downscaled (preserving aspect
   * ratio) so its width never exceeds this value. Smaller is faster; 800px is
   * plenty for a signature.
   * @default 800
   */
  maxWidth?: number;

  /**
   * Shifts the automatic Otsu threshold. Units are 0-255 brightness levels.
   * Positive values keep **more** ink (more sensitive, good for faint pens),
   * negative values keep **less** (more aggressive background removal).
   * @default 0
   */
  thresholdAdjust?: number;

  /**
   * Removes connected ink blobs smaller than this many pixels (despeckling).
   * `0` disables cleanup. A value of `2`-`8` removes most scanner/JPEG noise.
   * @default 0
   */
  cleanup?: number;

  /**
   * Background-estimation blur radius in pixels. Leave unset to derive it from
   * the image size (recommended). Must be much larger than the stroke width.
   * @default 'auto'
   */
  blurRadius?: number;

  /**
   * Polarity handling. Signatures are sparse, so the foreground mask should
   * cover a minority of pixels. `'auto'` flips the mask when it doesn't.
   * Pass `true`/`false` to force a fixed polarity.
   * @default 'auto'
   */
  invert?: 'auto' | boolean;

  /**
   * Run the pixel pipeline inside a Web Worker so the UI thread stays
   * responsive. Falls back to synchronous processing automatically when
   * workers are unavailable (e.g. older Safari, SSR, unit tests).
   * @default true
   */
  useWorker?: boolean;

  /**
   * Progress callback, invoked with a value from 0 to 100.
   * Note: never transferred to the worker - it runs on the calling thread.
   */
  onProgress?: (percent: number) => void;
}

/** The result of {@link extractSignature}. */
export interface ExtractResult {
  /** A `image/png` blob with black ink on a transparent background. */
  blob: Blob;
  /** The raw RGBA pixels, handy for further canvas work. */
  imageData: ImageData;
  /** Output width in pixels (after downscaling). */
  width: number;
  /** Output height in pixels (after downscaling). */
  height: number;
}

/** Fully-resolved options, with every default applied. Safe to clone/transfer. */
export interface NormalizedOptions {
  maxWidth: number;
  thresholdAdjust: number;
  cleanup: number;
  blurRadius: number | 'auto';
  invert: 'auto' | boolean;
  useWorker: boolean;
}

/** Output of the pure pixel pipeline: RGBA bytes plus dimensions. */
export interface ProcessedImage {
  width: number;
  height: number;
  // Backed by a plain ArrayBuffer (never SharedArrayBuffer) so the bytes can be
  // wrapped in an `ImageData` and transferred across the worker boundary.
  data: Uint8ClampedArray<ArrayBuffer>;
}
