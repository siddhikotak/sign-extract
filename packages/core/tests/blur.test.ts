import { describe, it, expect } from 'vitest';
import { blur, computeBlurRadius } from '../src/blur.js';

describe('blur', () => {
  it('leaves a flat field unchanged', () => {
    const src = new Uint8Array(25).fill(100);
    const out = blur(src, 5, 5, 2);
    for (let i = 0; i < out.length; i++) expect(out[i]).toBeCloseTo(100, 5);
  });

  it('spreads a single bright pixel to its neighbours', () => {
    const src = new Uint8Array(25); // all zero
    src[12] = 255; // centre of 5x5
    const out = blur(src, 5, 5, 1);
    expect(out[12]).toBeLessThan(255);
    expect(out[12]).toBeGreaterThan(0);
    expect(out[11]).toBeGreaterThan(0); // bled into neighbour
  });

  it('returns input untouched for radius <= 0', () => {
    const src = new Uint8Array([1, 2, 3, 4]);
    const out = blur(src, 2, 2, 0);
    expect(Array.from(out)).toEqual([1, 2, 3, 4]);
  });
});

describe('computeBlurRadius', () => {
  it('is clamped to a sensible range', () => {
    expect(computeBlurRadius(100, 100)).toBeGreaterThanOrEqual(8);
    expect(computeBlurRadius(10000, 10000)).toBeLessThanOrEqual(60);
  });
});
