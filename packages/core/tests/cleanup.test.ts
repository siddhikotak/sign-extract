import { describe, it, expect } from 'vitest';
import { cleanupMask } from '../src/cleanup.js';

describe('cleanupMask', () => {
  it('removes components smaller than minSize', () => {
    // 4x4 grid: a 1px speck at (0,0) and a 4px block bottom-right.
    const mask = new Uint8Array(16);
    mask[0] = 1; // lone speck
    mask[10] = mask[11] = mask[14] = mask[15] = 1; // 2x2 block
    cleanupMask(mask, 4, 4, 3);
    expect(mask[0]).toBe(0); // speck removed
    expect(mask[10]).toBe(1); // block kept
    expect(mask[15]).toBe(1);
  });

  it('is a no-op for minSize <= 1', () => {
    const mask = new Uint8Array([1, 0, 1, 0]);
    cleanupMask(mask, 2, 2, 0);
    expect(Array.from(mask)).toEqual([1, 0, 1, 0]);
  });

  it('keeps diagonally-separated specks distinct (4-connectivity)', () => {
    const mask = new Uint8Array([1, 0, 0, 1]); // 2x2, two diagonal corners
    cleanupMask(mask, 2, 2, 2);
    expect(Array.from(mask)).toEqual([0, 0, 0, 0]); // both are size-1
  });
});
