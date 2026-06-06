import type { NormalizedOptions } from '../types.js';

/** Main thread -> worker: raw pixels + options. `buffer` is transferred. */
export interface WorkerRequest {
  id: number;
  buffer: ArrayBuffer;
  width: number;
  height: number;
  options: NormalizedOptions;
}

/** worker -> main thread responses, discriminated by `type`. */
export type WorkerResponse =
  | { id: number; type: 'progress'; value: number }
  | { id: number; type: 'result'; buffer: ArrayBuffer; width: number; height: number }
  | { id: number; type: 'error'; message: string };
