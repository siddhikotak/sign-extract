# sign-extract

> Extract clean, transparent-background signature PNGs from photos and scans -
> entirely in the browser.

`sign-extract` removes the paper, shadows and background from a photographed or
scanned signature and gives you back **black ink on a transparent PNG**. It runs
100% client-side, offloads the heavy pixel work to a **Web Worker**, and ships
**zero runtime dependencies**.

<p align="center"><em>photo of a signature → clean transparent PNG</em></p>

## Why

Pasting a signature into a PDF or contract usually means a grey box of paper
around the ink. The usual fixes (Photoshop, an online "background remover" that
uploads your signature to a server) are slow or privacy-hostile. `sign-extract`
does it locally in milliseconds.

## Highlights

- 🔒 **Private** - images never leave the device; works fully offline.
- ⚡ **Fast** - typed-array pipeline; a 4K photo in ~1-2s without freezing the UI.
- 🧵 **Non-blocking** - pixel processing runs in a Web Worker (auto-fallback to sync).
- 🧩 **Framework agnostic** - no React, no dependencies; use it anywhere.
- 🪶 **Tiny & tree-shakeable** - ESM + CJS, full TypeScript types.

## Install

```bash
npm install sign-extract
# or: pnpm add sign-extract / yarn add sign-extract
```

## Usage

```ts
import { extractSignature, toObjectURL } from 'sign-extract';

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

## API reference

### `extractSignature(input, options?) => Promise<ExtractResult>`

**`input`** - the image to clean. Accepts a `File`, `Blob`, `ImageData`,
`ImageBitmap`, `HTMLImageElement`, `HTMLCanvasElement`, `ArrayBuffer`, a data URL,
an http(s) URL, or a base64 string.

**`options`** - all optional:

| Option            | Type                  | Default  | What it does                                                             |
| ----------------- | --------------------- | -------- | ------------------------------------------------------------------------ |
| `maxWidth`        | `number`              | `800`    | Max width (px) the image is resized to before processing; output too.    |
| `thresholdAdjust` | `number`              | `0`      | Offset to the auto ink/background threshold (0-255). `+` more ink.       |
| `cleanup`         | `number`              | `0`      | Min connected-pixel size for an ink blob to be kept. `0` = off.          |
| `blurRadius`      | `number \| 'auto'`    | `'auto'` | Radius (px) of the background-estimation blur. Must exceed stroke width. |
| `invert`          | `'auto' \| boolean`   | `'auto'` | Flip the ink/background mask. `'auto'` flips when ink > ~50% of pixels.  |
| `useWorker`       | `boolean`             | `true`   | Run the pipeline in a Web Worker (auto-fallback to same-thread).         |
| `onProgress`      | `(pct: number)=>void` | -        | Called with `0`-`100` during processing.                                 |

In detail:

- **`maxWidth`** (`number`, default `800`) - before any processing the image is
  resized so its width is at most this many pixels; height scales to keep the
  aspect ratio. Inputs narrower than this are left untouched. The returned `blob`
  and `imageData` are at this width. Processing cost is roughly linear in pixel
  count, so a lower value runs faster.
- **`thresholdAdjust`** (`number`, default `0`) - an offset added to the brightness
  threshold (0-255 scale) that the library picks automatically with Otsu's method
  to separate ink from background. `0` uses the computed value. Positive numbers
  move the cutoff so more pixels count as ink (keeps faint strokes, lets in more
  noise); negative numbers keep only the darkest pixels. Useful range is roughly
  `-40` to `40`.
- **`cleanup`** (`number`, default `0`) - the minimum number of connected pixels an
  ink region must contain to survive. After the ink mask is computed, every group
  of touching ink pixels smaller than this is deleted. `0` disables it. `2`-`8`
  removes isolated specks (scanner dust, JPEG artifacts); large values can also
  delete real marks such as the dot on an "i".
- **`blurRadius`** (`number | 'auto'`, default `'auto'`) - the radius, in pixels, of
  the blur used to estimate the page background, which is then subtracted to leave
  only the ink. It must be larger than your stroke width: too small and the strokes
  themselves blur into the background and fade out; too large and broad stains or
  shadows are not removed. `'auto'` computes a radius from the image size.
- **`invert`** (`'auto' | boolean`, default `'auto'`) - whether the final
  ink/background mask is flipped. `'auto'` flips it when the detected ink covers
  more than ~50% of the image, which is a strong sign foreground and background were
  swapped. `true` always flips, `false` never does.
- **`useWorker`** (`boolean`, default `true`) - when `true`, the CPU-heavy pixel
  pipeline runs in a Web Worker so the main thread stays free and the UI does not
  freeze. If a Worker cannot be created (server-side rendering, a strict CSP, a very
  old browser) it transparently runs on the calling thread instead. `false` forces
  same-thread processing.
- **`onProgress`** (`(pct: number) => void`) - called repeatedly during processing
  with a value from `0` to `100`; wire it to a progress bar. It always runs on the
  calling thread, never inside the worker.

### Returns: `ExtractResult`

```ts
interface ExtractResult {
  blob: Blob; // image/png, black ink on a transparent background
  imageData: ImageData; // the same pixels as raw RGBA
  width: number; // output width (after downscaling)
  height: number; // output height
}
```

### `toObjectURL(result | blob) => string`

Convenience wrapper around `URL.createObjectURL`. Accepts a result or a bare Blob.
Remember to call `URL.revokeObjectURL()` when you are done with it.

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
- [Benchmarks](docs/benchmarks.md)

## Repository layout

```
sign-extract/
├── packages/core   → the `sign-extract` npm package
└── apps/web        → Astro demo site (the landing page + live demo)
```

### Develop

```bash
pnpm install
pnpm -r build        # build the package
pnpm --filter @sign-extract/web dev   # run the demo at localhost:4321
pnpm test            # run unit tests
```

## Browser support

Chrome, Edge, Firefox and Safari. No browser-specific APIs are required; the
Web Worker path degrades gracefully to synchronous processing where workers
are unavailable.

## License

[MIT](LICENSE) © Siddhi Kotak
