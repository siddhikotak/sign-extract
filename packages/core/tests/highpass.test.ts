import { describe, it, expect } from 'vitest';
import { highPassExtract } from '../src/highpass.js';

describe('highPassExtract', () => {
  it('is ~0 on flat paper (blurred ≈ gray)', () => {
    const blurred = new Float32Array([200, 200, 200]);
    const gray = new Uint8Array([200, 199, 201]);
    const diff = highPassExtract(blurred, gray, 3);
    expect(diff[0]).toBe(0);
    expect(diff[1]).toBe(1);
    expect(diff[2]).toBe(1); // absolute deviation
  });

  it('is strongly positive for dark ink on light paper', () => {
    const diff = highPassExtract(new Float32Array([220]), new Uint8Array([20]), 1);
    expect(diff[0]).toBe(200);
  });

  it('is strongly positive for light ink on a dark background', () => {
    // background dark (~30), ink bright (~230): deviation is still large.
    const diff = highPassExtract(new Float32Array([30]), new Uint8Array([230]), 1);
    expect(diff[0]).toBe(200);
  });
});
