/** Small numeric helpers shared across the pipeline. No allocations. */

/** Clamp `value` into the inclusive range `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Clamp `value` into a single byte `[0, 255]`. */
export function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : value;
}

/**
 * Fit `width`x`height` into a box of at most `maxWidth` pixels wide, preserving
 * the aspect ratio. Never upscales. Returns integer dimensions (min 1px).
 */
export function fitSize(
  width: number,
  height: number,
  maxWidth: number,
): { width: number; height: number } {
  if (!maxWidth || width <= maxWidth) {
    return { width: Math.max(1, width), height: Math.max(1, height) };
  }
  const scale = maxWidth / width;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
