# signextract

> Extract clean, transparent-background signature PNGs from photos and scans -
> entirely in the browser.

`signextract` removes the paper, shadows and background from a photographed or
scanned signature and gives you back **black ink on a transparent PNG**. It runs
100% client-side, offloads the heavy pixel work to a **Web Worker**, and ships
**zero runtime dependencies**.

<p align="center"><em>photo of a signature → clean transparent PNG</em></p>

## Why

Pasting a signature into a PDF or contract usually means a grey box of paper
around the ink. The usual fixes (Photoshop, an online "background remover" that
uploads your signature to a server) are slow or privacy-hostile. `signextract`
does it locally in milliseconds.

## Highlights

- 🔒 **Private** - images never leave the device; works fully offline.
- ⚡ **Fast** - typed-array pipeline; a 4K photo in ~1-2s without freezing the UI.
- 🧵 **Non-blocking** - pixel processing runs in a Web Worker (auto-fallback to sync).
- 🧩 **Framework agnostic** - no React, no dependencies; use it anywhere.
- 🪶 **Tiny & tree-shakeable** - ESM + CJS, full TypeScript types.

## Install

```bash
npm install signextract
# or: pnpm add signextract / yarn add signextract
```

## Usage

```ts
import { extractSignature, toObjectURL } from 'signextract';

// `input` can be a File, Blob, ImageData, ImageBitmap, <img>, <canvas>,
// ArrayBuffer, data URL, http(s) URL, or base64 string.
const result = await extractSignature(file);

img.src = toObjectURL(result); // preview the transparent PNG
// result.blob       -> a image/png Blob
// result.imageData  -> raw RGBA ImageData
// result.width/.height
```

With options:

```ts
const result = await extractSignature(file, {
  thresholdAdjust: 10, // keep fainter ink
  cleanup: 2, // drop tiny noise blobs
  onProgress: (pct) => console.log(pct),
});
```

Download helper:

```ts
const a = document.createElement('a');
a.href = toObjectURL(result);
a.download = 'signature.png';
a.click();
```

## Options

| Option            | Type                  | Default  | Description                                                            |
| ----------------- | --------------------- | -------- | ---------------------------------------------------------------------- |
| `maxWidth`        | `number`              | `800`    | Downscale so width never exceeds this. Smaller = faster.               |
| `thresholdAdjust` | `number`              | `0`      | Shift the auto threshold (0-255 units). Positive keeps more/faint ink. |
| `cleanup`         | `number`              | `0`      | Remove connected ink blobs smaller than this many pixels.              |
| `blurRadius`      | `number`              | `'auto'` | Background-estimation blur radius. Auto-derived from image size.       |
| `invert`          | `'auto' \| boolean`   | `'auto'` | Polarity. Auto-flips if the mask covers the majority of pixels.        |
| `useWorker`       | `boolean`             | `true`   | Run in a Web Worker; falls back to synchronous automatically.          |
| `onProgress`      | `(pct: number)=>void` | -        | Progress callback, 0-100.                                              |

Returns `Promise<ExtractResult>`: `{ blob, imageData, width, height }`.

## Performance notes

- The image is downscaled to `maxWidth` (800px) before processing - more than
  enough resolution for a signature and the single biggest speed win.
- Every stage is a single pass over typed arrays; the box blur uses a
  running-sum sliding window so it is **O(pixels)**, independent of radius.
- The pipeline runs in a Web Worker, and the result buffer is **transferred**
  (not copied) back to the main thread.

See [docs/benchmarks.md](docs/benchmarks.md) for numbers.

## Documentation

- [API reference](docs/api.md)
- [Architecture](docs/architecture.md)
- [Algorithm explained](docs/algorithm.md)
- [Benchmarks](docs/benchmarks.md)

## Repository layout

```
signextract/
├── packages/core   → the `signextract` npm package
└── apps/web        → Astro demo site (the landing page + live demo)
```

### Develop

```bash
pnpm install
pnpm -r build        # build the package
pnpm --filter @signextract/web dev   # run the demo at localhost:4321
pnpm test            # run unit tests
```

## Browser support

Chrome, Edge, Firefox and Safari. No browser-specific APIs are required; the
Web Worker path degrades gracefully to synchronous processing where workers
are unavailable.

## License

[MIT](LICENSE) © Siddhi Kotak
