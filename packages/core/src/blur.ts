/**
 * Fast background estimation via a separable box blur.
 *
 * A single box blur is a crude low-pass filter, but running it as two passes
 * (horizontal then vertical) and using a sliding-window running sum makes it
 * O(pixels) - independent of the radius. That is exactly what we want here: a
 * very large radius to wash out the thin ink strokes and leave only the slowly
 * varying paper/lighting. (Two box passes already approximate a Gaussian well
 * enough for background estimation; we keep it to one pass per axis for speed.)
 */

function boxBlurAxis(
  src: Float32Array,
  dst: Float32Array,
  width: number,
  height: number,
  radius: number,
  horizontal: boolean,
): void {
  const lineCount = horizontal ? height : width;
  const lineLength = horizontal ? width : height;
  // Stride between consecutive samples along the blur axis.
  const step = horizontal ? 1 : width;
  const window = radius * 2 + 1;

  for (let line = 0; line < lineCount; line++) {
    const lineStart = horizontal ? line * width : line;

    // Seed the running sum for the first output pixel, clamping at the edges
    // (edge pixels are repeated, which avoids dark borders bleeding inward).
    let sum = 0;
    for (let k = -radius; k <= radius; k++) {
      const clamped = k < 0 ? 0 : k >= lineLength ? lineLength - 1 : k;
      sum += src[lineStart + clamped * step];
    }

    for (let i = 0; i < lineLength; i++) {
      dst[lineStart + i * step] = sum / window;

      // Slide the window: add the next pixel, drop the trailing one.
      const addIdx = i + radius + 1;
      const subIdx = i - radius;
      const add = addIdx >= lineLength ? lineLength - 1 : addIdx;
      const sub = subIdx < 0 ? 0 : subIdx;
      sum += src[lineStart + add * step] - src[lineStart + sub * step];
    }
  }
}

/**
 * Blur `source` with the given radius. Returns a fresh `Float32Array`.
 * A scratch buffer is reused internally to keep allocations to two arrays.
 */
export function blur(
  source: Uint8Array | Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  const input = source instanceof Float32Array ? source : Float32Array.from(source);
  if (radius <= 0) return input;
  const scratch = new Float32Array(input.length);
  boxBlurAxis(input, scratch, width, height, radius, true);
  boxBlurAxis(scratch, input, width, height, radius, false);
  return input;
}

/**
 * Derive a background-blur radius from the image size. The radius must be much
 * larger than a pen stroke (a few px) so strokes are erased, but not so large
 * that genuine lighting gradients are lost. ~4% of the width, clamped, works
 * across phone photos and flatbed scans alike.
 */
export function computeBlurRadius(width: number, height: number): number {
  const base = Math.round(Math.max(width, height) * 0.04);
  return Math.max(8, Math.min(60, base));
}
