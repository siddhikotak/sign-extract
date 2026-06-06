import type { ExtractOptions, NormalizedOptions } from './types.js';
import { clamp } from './math.js';

/** Defaults for every option. Exported so docs/tests can reference one source. */
export const DEFAULT_OPTIONS: NormalizedOptions = {
  maxWidth: 800,
  thresholdAdjust: 0,
  cleanup: 0,
  blurRadius: 'auto',
  invert: 'auto',
  useWorker: true,
};

/**
 * Resolve and sanitise user options into a structured-clone-safe object.
 * The `onProgress` callback is deliberately *not* part of the result - it is a
 * function and cannot cross the worker boundary, so callers keep it separately.
 */
export function normalizeOptions(options?: ExtractOptions): NormalizedOptions {
  const o = options ?? {};
  return {
    maxWidth: Math.max(1, Math.round(Number(o.maxWidth ?? DEFAULT_OPTIONS.maxWidth))),
    thresholdAdjust: clamp(Number(o.thresholdAdjust ?? DEFAULT_OPTIONS.thresholdAdjust), -255, 255),
    cleanup: Math.max(0, Math.round(Number(o.cleanup ?? DEFAULT_OPTIONS.cleanup))),
    blurRadius: o.blurRadius === undefined ? 'auto' : Math.max(1, Math.round(Number(o.blurRadius))),
    invert: o.invert ?? DEFAULT_OPTIONS.invert,
    useWorker: o.useWorker !== false,
  };
}
