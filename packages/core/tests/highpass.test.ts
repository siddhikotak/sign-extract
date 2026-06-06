import { describe, it, expect } from 'vitest';
import { highPassExtract } from '../src/highpass.js';

describe('highPassExtract', () => {
  it('is ~0 on flat paper (blurred ≈ gray)', () => {
    const blurred = new Float32Array([200, 200, 200]);
    const gray = new Uint8Array([200, 199, 201]);
    const diff = highPassExtract(blurred, gray, 3);
    expect(diff[0]).toBe(0);
    expect(diff[1]).toBe(1);
    expect(diff[2]).toBe(0); // negative clamped to 0
  });

  it('is strongly positive where ink is darker than background', () => {
    const blurred = new Float32Array([220]);
    const gray = new Uint8Array([20]);
    const diff = highPassExtract(blurred, gray, 1);
    expect(diff[0]).toBe(200);
  });
});
