import { describe, it, expect } from 'vitest';
import { computeOtsuThreshold, buildMask, applyInvert } from '../src/otsu.js';

describe('computeOtsuThreshold', () => {
  it('separates a clearly bimodal distribution', () => {
    const values = new Uint8Array(200);
    values.fill(10, 0, 100);
    values.fill(240, 100, 200);
    const t = computeOtsuThreshold(values);
    // The separator sits at/above the low cluster and below the high cluster,
    // so `value > t` cleanly splits the two modes.
    expect(t).toBeGreaterThanOrEqual(10);
    expect(t).toBeLessThan(240);
    expect(buildMask(values, t, 0)[0]).toBe(0); // a "10" is background
    expect(buildMask(values, t, 0)[150]).toBe(1); // a "240" is foreground
  });

  it('returns a value in 0..255', () => {
    const t = computeOtsuThreshold(new Uint8Array([0, 255, 0, 255]));
    expect(t).toBeGreaterThanOrEqual(0);
    expect(t).toBeLessThanOrEqual(255);
  });
});

describe('buildMask', () => {
  it('marks bright (ink) pixels as foreground', () => {
    const values = new Uint8Array([0, 50, 200, 255]);
    const mask = buildMask(values, 100, 0);
    expect(Array.from(mask)).toEqual([0, 0, 1, 1]);
  });

  it('thresholdAdjust lowers the bar to keep fainter ink', () => {
    const values = new Uint8Array([60]);
    expect(buildMask(values, 100, 0)[0]).toBe(0);
    expect(buildMask(values, 100, 50)[0]).toBe(1);
  });
});

describe('applyInvert', () => {
  it('auto-flips when the foreground is the majority', () => {
    const mask = new Uint8Array([1, 1, 1, 0]);
    applyInvert(mask, 'auto');
    expect(Array.from(mask)).toEqual([0, 0, 0, 1]);
  });

  it('auto-keeps a sparse (signature-like) mask', () => {
    const mask = new Uint8Array([1, 0, 0, 0]);
    applyInvert(mask, 'auto');
    expect(Array.from(mask)).toEqual([1, 0, 0, 0]);
  });

  it('respects a forced boolean', () => {
    const mask = new Uint8Array([1, 0]);
    applyInvert(mask, true);
    expect(Array.from(mask)).toEqual([0, 1]);
  });
});
