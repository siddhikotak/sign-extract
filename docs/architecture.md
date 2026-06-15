# Architecture

`sign-extract` is a small, layered library. Each module does one thing and the
data flows in one direction. There is no shared mutable state and no DOM access
in the core algorithm, which keeps it testable and worker-safe.

## Module map

```
src/
├── index.ts            Public API: extractSignature(), toObjectURL()
├── types.ts            Public + internal types
├── options.ts          Option defaults & normalization
├── math.ts             clamp, clampByte, fitSize
│
├── decode.ts           Any input  → resized, white-composited ImageData   (main thread)
├── canvas.ts           Canvas/OffscreenCanvas helpers
│
├── pipeline.ts         The pure pixel pipeline (orchestrator)
│   ├── grayscale.ts    RGBA → Uint8 intensity
│   ├── blur.ts         Separable box blur (background estimation)
│   ├── highpass.ts     diff = blurred − gray
│   ├── otsu.ts         Otsu threshold + mask + auto-invert
│   ├── cleanup.ts      Connected-component despeckle
│   └── render.ts       Mask → black-on-transparent RGBA
│
├── encode.ts           RGBA → PNG Blob / ImageData
└── worker/
    ├── messages.ts     Request/response message types
    ├── worker-core.ts  The message handler (pure, unit-testable)
    ├── worker-entry.ts Worker bootstrap (self.onmessage)
    └── worker-client.ts Main-thread side: spawn worker, transfer buffers
```

## Threading model

The work is split exactly along the line of "what needs the DOM" vs "what is
pure math":

| Stage                         | Thread     | Why                                 |
| ----------------------------- | ---------- | ----------------------------------- |
| Decode & resize → `ImageData` | Main       | Needs Canvas / `createImageBitmap`  |
| grayscale … render            | **Worker** | Pure typed-array math; keep UI free |
| Encode PNG `Blob`             | Main       | Needs Canvas `toBlob`               |

```
 main thread                          worker
 ───────────                          ──────
 decode + resize  ──ImageData(buffer transferred)──▶ grayscale
                                                     blur
       ◀──progress events──                          high-pass
                                                     otsu + invert
                                                     cleanup
       ◀──RGBA buffer (transferred)──                render
 encode PNG
 resolve ExtractResult
```

The input pixels are **copied** before being transferred to the worker (so the
caller's `ImageData` survives for the synchronous fallback), while the result
buffer is **transferred** back with zero copy.

## The worker, made robust

The worker is built by `tsup` as a **standalone bundle** (`worker-entry.js`,
`splitting: false`) with no external imports, then spawned with the
bundler-friendly pattern:

```ts
new Worker(new URL('./worker-entry.js', import.meta.url), { type: 'module' });
```

Vite, webpack 5 and Rollup all statically detect this and emit the worker as an
asset. If a worker cannot be created (CSP, `file://`, older Safari, SSR, unit
tests), `extractSignature` transparently falls back to running the same
`processImageData` pipeline synchronously on the calling thread. Either way the
result is identical - the worker is an optimization, not a requirement.

## Design principles

- **One public function.** Everything else is an implementation detail.
- **No premature abstraction.** Each stage is a plain function over typed arrays.
- **Pure core.** `pipeline.ts` and its stages never touch the DOM, so they run
  unchanged on the main thread, in a worker, and in Node-based unit tests.
- **Minimal allocations.** Buffers are sized once; the blur reuses a single
  scratch array; the mask is mutated in place during cleanup and invert.
