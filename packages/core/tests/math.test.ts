import { describe, it, expect } from 'vitest';
import { clamp, clampByte, fitSize } from '../src/math.js';

describe('clamp', () => {
  it('clamps into range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });
});

describe('clampByte', () => {
  it('clamps to 0..255', () => {
    expect(clampByte(-1)).toBe(0);
    expect(clampByte(128)).toBe(128);
    expect(clampByte(999)).toBe(255);
  });
});

describe('fitSize', () => {
  it('never upscales', () => {
    expect(fitSize(400, 200, 800)).toEqual({ width: 400, height: 200 });
  });

  it('downscales preserving aspect ratio', () => {
    expect(fitSize(1600, 800, 800)).toEqual({ width: 800, height: 400 });
  });

  it('rounds to integers and keeps a minimum of 1px', () => {
    const r = fitSize(1000, 3, 800);
    expect(r.width).toBe(800);
    expect(r.height).toBe(2);
  });
});
