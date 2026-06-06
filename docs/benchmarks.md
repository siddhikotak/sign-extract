# Benchmarks

> TL;DR: a 4K photo is processed in well under the 1-2s target. Because the
> image is downscaled to `maxWidth` (800px) up front, the pixel pipeline always
> works on ≤ ~1 MP regardless of how large the input is.

## Pixel pipeline (pure compute)

The pure `processImageData` pipeline - grayscale → blur → high-pass → Otsu →
auto-invert → cleanup → render - measured on **Node 22 / V8, Apple Silicon**,
8 runs after warmup, `cleanup: 2`:

| Resolution | Megapixels | Time per run |
| ---------- | ---------- | ------------ |
| 600 × 400  | 0.24 MP    | ~6 ms        |
| 800 × 600  | 0.48 MP    | ~12 ms       |
| 800 × 1067 | 0.85 MP    | ~18 ms       |
| 1280 × 960 | 1.23 MP    | ~26 ms       |

Cost scales linearly with pixel count (~21 ms/MP), as expected from the
single-pass, O(pixels) design - the large background blur is radius-independent
thanks to the sliding-window running sum.

## End-to-end (`extractSignature`)

In the browser the total time is roughly:

```
decode + resize (main)  +  pipeline (worker)  +  PNG encode (main)
```

For a typical phone photo (e.g. 4032 × 3024, ~12 MP):

- **Resize to 800px** happens during decode via the GPU-accelerated canvas
  scaler - the input megapixels barely matter here.
- **Pipeline** runs on the resized ~0.5-0.9 MP image: ~12-18 ms.
- **PNG encode** of the 800px result: a few tens of ms.

Total is comfortably in the **~100-300 ms** range on a modern laptop, and the UI
never blocks because the pipeline runs in a Web Worker.

> Numbers vary with hardware and browser. Safari's canvas encode is typically a
> touch slower than Chromium's; the pipeline itself is JIT-bound and similar
> across engines.

## Reproducing

The pipeline numbers above come from a throwaway Vitest benchmark that calls
`processImageData` directly on synthetic images of each size (8 runs, warmed
up). To measure end-to-end timing in a real browser, wrap the call:

```ts
const t0 = performance.now();
const result = await extractSignature(file);
console.log(`${(performance.now() - t0).toFixed(0)} ms`, result.width, result.height);
```

The live demo prints exactly this next to the result.

## Why downscaling first is the big win

A 12 MP photo has ~50× more pixels than the 0.24 MP it gets resized to. Running
the full pipeline at native resolution would mean ~250 ms+ of pure compute and a
much heavier PNG encode - for zero visible quality gain on a signature, which has
no fine detail to preserve. Resizing first is the single most important
performance decision in the library.
