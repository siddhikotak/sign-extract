/**
 * Render the final RGBA buffer: opaque **black** ink where the mask is set,
 * fully **transparent** everywhere else.
 *
 * To soften the otherwise hard 1-bit edges, the alpha of each ink pixel is
 * scaled by how far the original pixel deviated from its estimated background
 * (in either direction). This gives strokes a natural anti-aliased edge instead
 * of jagged stair-steps, while keeping the body of the stroke solidly opaque.
 */
export function renderOutput(
  gray: Uint8Array,
  background: Float32Array,
  mask: Uint8Array,
  size: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * 4);
  for (let i = 0; i < size; i++) {
    if (!mask[i]) continue; // leave as transparent black (0,0,0,0)

    // How far this pixel deviates from its local paper level (either
    // direction), normalised to 0..1.
    const delta = background[i] - gray[i];
    const contrast = delta < 0 ? -delta : delta;
    let alpha = contrast / 64; // ~64 levels of separation => fully opaque
    if (alpha < 0) alpha = 0;
    else if (alpha > 1) alpha = 1;
    // Floor so the stroke core never goes faint once classified as ink.
    const a = 80 + alpha * 175;

    const base = i << 2;
    // r,g,b stay 0 (black); only alpha varies.
    out[base + 3] = a;
  }
  return out;
}
