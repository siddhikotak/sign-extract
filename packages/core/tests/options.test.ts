import { describe, it, expect } from 'vitest';
import { normalizeOptions, DEFAULT_OPTIONS } from '../src/options.js';

describe('normalizeOptions', () => {
  it('returns defaults for no input', () => {
    expect(normalizeOptions()).toEqual(DEFAULT_OPTIONS);
  });

  it('coerces and clamps values', () => {
    const o = normalizeOptions({ maxWidth: 1200.6, thresholdAdjust: 999, cleanup: -4 });
    expect(o.maxWidth).toBe(1201);
    expect(o.thresholdAdjust).toBe(255);
    expect(o.cleanup).toBe(0);
  });

  it('treats blurRadius "undefined" as auto', () => {
    expect(normalizeOptions({}).blurRadius).toBe('auto');
    expect(normalizeOptions({ blurRadius: 12 }).blurRadius).toBe(12);
  });

  it('useWorker defaults true, can be disabled', () => {
    expect(normalizeOptions().useWorker).toBe(true);
    expect(normalizeOptions({ useWorker: false }).useWorker).toBe(false);
  });
});
