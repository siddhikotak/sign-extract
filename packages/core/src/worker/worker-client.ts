import type { NormalizedOptions, ProcessedImage } from '../types.js';
import type { WorkerRequest, WorkerResponse } from './messages.js';

/** Is the Web Worker API usable in this environment? */
export function isWorkerSupported(): boolean {
  return typeof Worker !== 'undefined' && typeof URL !== 'undefined';
}

let requestId = 0;

/**
 * Run the pixel pipeline inside a dedicated Web Worker.
 *
 * A fresh worker is spawned per call and terminated when finished - signature
 * extraction is a one-shot operation, so pooling would only add lifecycle
 * complexity for no real gain. The input buffer is copied before transfer so
 * the caller's `ImageData` stays valid for the synchronous fallback path.
 *
 * @throws if a worker cannot be created/loaded, so callers can fall back.
 */
export function processInWorker(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: NormalizedOptions,
  onProgress: (percent: number) => void,
): Promise<ProcessedImage> {
  // Bundler-friendly worker URL. Vite, webpack 5 and Rollup all statically
  // detect this exact pattern and emit `worker-entry.js` as a worker chunk.
  const worker = new Worker(new URL('./worker-entry.js', import.meta.url), {
    type: 'module',
  });

  return new Promise<ProcessedImage>((resolve, reject) => {
    const id = ++requestId;
    let settled = false;

    const cleanup = () => {
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.id !== id) return;

      if (message.type === 'progress') {
        onProgress(message.value);
        return;
      }
      if (settled) return;
      settled = true;

      if (message.type === 'error') {
        cleanup();
        reject(new Error(message.message));
        return;
      }

      resolve({
        width: message.width,
        height: message.height,
        data: new Uint8ClampedArray(message.buffer),
      });
      cleanup();
    };

    worker.onerror = (event) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(event.message || 'Signature extraction worker crashed.'));
    };

    const copy = new Uint8ClampedArray(rgba);
    const request: WorkerRequest = {
      id,
      buffer: copy.buffer,
      width,
      height,
      options,
    };
    try {
      worker.postMessage(request, [copy.buffer]);
    } catch (error) {
      if (!settled) {
        settled = true;
        cleanup();
        reject(error instanceof Error ? error : new Error('Failed to post to worker.'));
      }
    }
  });
}
