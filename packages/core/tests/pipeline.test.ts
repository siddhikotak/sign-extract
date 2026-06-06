import { describe, it, expect } from 'vitest';
import { processImageData } from '../src/pipeline.js';
import { normalizeOptions } from '../src/options.js';

/** Build a white RGBA image with an opaque black filled rectangle ("ink"). */
function whiteWithBlackRect(
  w: number,
  h: number,
  rect: { x: number; y: number; w: number; h: number },
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const base = (y * w + x) * 4;
      data[base] = data[base + 1] = data[base + 2] = 0;
    }
  }
  return data;
}

describe('processImageData (integration)', () => {
  const W = 100;
  const H = 100;
  const rect = { x: 44, y: 44, w: 12, h: 12 };

  it('keeps ink opaque and paper transparent', () => {
    const rgba = whiteWithBlackRect(W, H, rect);
    const out = processImageData(rgba, W, H, normalizeOptions(), () => {});

    const inkIdx = ((rect.y + 6) * W + (rect.x + 6)) * 4; // centre of rect
    const paperIdx = (5 * W + 5) * 4; // far corner

    expect(out.data[inkIdx + 3]).toBeGreaterThan(0); // ink visible
    expect(out.data[paperIdx + 3]).toBe(0); // paper transparent
  });

  it('renders ink as black RGB', () => {
    const rgba = whiteWithBlackRect(W, H, rect);
    const out = processImageData(rgba, W, H, normalizeOptions(), () => {});
    const inkIdx = ((rect.y + 6) * W + (rect.x + 6)) * 4;
    expect(out.data[inkIdx]).toBe(0);
    expect(out.data[inkIdx + 1]).toBe(0);
    expect(out.data[inkIdx + 2]).toBe(0);
  });

  it('extracts light ink on a dark background (inverted polarity)', () => {
    // Dark background (30) with a bright "chalk" rectangle (235).
    const data = new Uint8ClampedArray(W * H * 4).fill(255);
    for (let i = 0; i < W * H; i++) {
      const b = i * 4;
      data[b] = data[b + 1] = data[b + 2] = 30;
    }
    for (let y = rect.y; y < rect.y + rect.h; y++) {
      for (let x = rect.x; x < rect.x + rect.w; x++) {
        const b = (y * W + x) * 4;
        data[b] = data[b + 1] = data[b + 2] = 235;
      }
    }
    const out = processImageData(data, W, H, normalizeOptions(), () => {});
    const inkIdx = ((rect.y + 6) * W + (rect.x + 6)) * 4;
    const bgIdx = (5 * W + 5) * 4;
    expect(out.data[inkIdx + 3]).toBeGreaterThan(0); // chalk stroke kept
    expect(out.data[inkIdx]).toBe(0); // rendered as black ink
    expect(out.data[bgIdx + 3]).toBe(0); // dark background transparent
  });

  it('reports monotonic progress up to ~94%', () => {
    const values: number[] = [];
    processImageData(whiteWithBlackRect(W, H, rect), W, H, normalizeOptions(), (v) =>
      values.push(v),
    );
    expect(values.length).toBeGreaterThan(0);
    expect(values[values.length - 1]).toBeGreaterThanOrEqual(90);
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThanOrEqual(values[i - 1]);
  });
});
