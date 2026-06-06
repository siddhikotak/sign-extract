import { processImageData } from '../pipeline.js';
import type { WorkerRequest, WorkerResponse } from './messages.js';

/** A minimal `postMessage` shape, satisfied by both `Worker` and `self`. */
type Post = (message: WorkerResponse, transfer?: Transferable[]) => void;

/**
 * The worker's message handler, kept separate from the worker bootstrap so it
 * can be unit-tested on the main thread. Runs the pure pixel pipeline and posts
 * progress + the final RGBA buffer back, transferring the buffer for free.
 */
export function handleWorkerRequest(request: WorkerRequest, post: Post): void {
  const { id, buffer, width, height, options } = request;
  try {
    const rgba = new Uint8ClampedArray(buffer);
    const result = processImageData(rgba, width, height, options, (value) => {
      post({ id, type: 'progress', value });
    });
    post(
      {
        id,
        type: 'result',
        buffer: result.data.buffer,
        width: result.width,
        height: result.height,
      },
      [result.data.buffer],
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Signature extraction failed.';
    post({ id, type: 'error', message });
  }
}
