import { fitSize } from './math.js';

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;
type AnyContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * Create a canvas that works on the main thread *and* inside a worker.
 * Prefers a DOM canvas when a `document` exists, otherwise an `OffscreenCanvas`.
 */
export function createCanvas(width: number, height: number, preferDom = false): AnyCanvas {
  const canDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  if (canDom && (preferDom || typeof OffscreenCanvas === 'undefined')) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  if (canDom) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  throw new Error('Canvas is unavailable in this environment.');
}

/** Get a 2D context optimised for frequent `getImageData` reads. */
export function get2dContext(canvas: AnyCanvas): AnyContext {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Unable to acquire a 2D canvas context.');
  return context as AnyContext;
}

/**
 * Draw any image source into an `ImageData`, downscaled to `maxWidth`.
 *
 * The source is composited over an opaque **white** background first. This is
 * what lets us treat transparent PNG input as "ink on white paper" instead of
 * mistaking fully-transparent (rgb 0,0,0) pixels for black ink.
 */
export function drawableToImageData(
  drawable: CanvasImageSource,
  width: number,
  height: number,
  maxWidth: number,
): ImageData {
  const target = fitSize(width, height, maxWidth);
  const canvas = createCanvas(target.width, target.height);
  const context = get2dContext(canvas);

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, target.width, target.height);
  context.drawImage(drawable, 0, 0, target.width, target.height);

  try {
    return context.getImageData(0, 0, target.width, target.height);
  } catch {
    throw new Error(
      'Unable to read pixels from the image source. This is usually caused by ' +
        'cross-origin (CORS) restrictions on the image.',
    );
  }
}
