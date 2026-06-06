/**
 * Web Worker entry point. This module is bundled standalone by tsup and spawned
 * via `new Worker(new URL('./worker-entry.js', import.meta.url))`. It contains
 * only the bootstrap; all real work lives in {@link handleWorkerRequest}.
 */
import { handleWorkerRequest } from './worker-core.js';
import type { WorkerRequest, WorkerResponse } from './messages.js';

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: WorkerResponse, transfer?: Transferable[]) => void;
};

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  handleWorkerRequest(event.data, (message, transfer) => ctx.postMessage(message, transfer ?? []));
};
