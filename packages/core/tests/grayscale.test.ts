import { describe, it, expect } from 'vitest';
import { toGrayscale } from '../src/grayscale.js';

describe('toGrayscale', () => {
  it('maps white and black correctly', () => {
    const rgba = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]);
    const gray = toGrayscale(rgba, 2);
    expect(gray[0]).toBe(255);
    expect(gray[1]).toBe(0);
  });

  it('applies Rec.601 luma weights', () => {
    const rgba = new Uint8ClampedArray([255, 0, 0, 255]); // pure red
    const gray = toGrayscale(rgba, 1);
    expect(gray[0]).toBe(Math.round(255 * 0.299));
  });

  it('returns a Uint8Array', () => {
    const gray = toGrayscale(new Uint8ClampedArray([10, 20, 30, 255]), 1);
    expect(gray).toBeInstanceOf(Uint8Array);
  });
});
