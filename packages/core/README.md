# signextract

> Extract clean, transparent-background signature PNGs from photos and scans -
> entirely in the browser. Zero dependencies.

`signextract` removes the paper, shadows and background from a photographed or
scanned signature and returns **black ink on a transparent PNG**. It runs 100%
client-side and offloads the heavy pixel work to a **Web Worker**.

## Install

```bash
npm install signextract
```

## Usage

```ts
import { extractSignature, toObjectURL } from 'signextract';

const result = await extractSignature(file);
img.src = toObjectURL(result);
// result.blob, result.imageData, result.width, result.height
```

With options:

```ts
const result = await extractSignature(file, {
  thresholdAdjust: 10, // keep fainter ink
  cleanup: 2, // drop tiny noise blobs
});
```

`input` accepts a `File`, `Blob`, `ImageData`, `ImageBitmap`, `HTMLImageElement`,
`HTMLCanvasElement`, `ArrayBuffer`, a data URL, an http(s) URL, or a base64 string.

## Options

| Option            | Type                  | Default  | Description                                            |
| ----------------- | --------------------- | -------- | ------------------------------------------------------ |
| `maxWidth`        | `number`              | `800`    | Downscale so width never exceeds this.                 |
| `thresholdAdjust` | `number`              | `0`      | Shift the auto threshold (0-255). Positive keeps more. |
| `cleanup`         | `number`              | `0`      | Remove ink blobs smaller than this many pixels.        |
| `blurRadius`      | `number`              | `'auto'` | Background-estimation blur radius.                     |
| `invert`          | `'auto' \| boolean`   | `'auto'` | Polarity; auto-flips an inverted mask.                 |
| `useWorker`       | `boolean`             | `true`   | Run in a Web Worker (auto-fallback to sync).           |
| `onProgress`      | `(pct: number)=>void` | -        | Progress callback, 0-100.                              |

Returns `Promise<ExtractResult>` = `{ blob, imageData, width, height }`.

## How it works

`grayscale → heavy background blur → high-pass subtraction → Otsu threshold →
auto-invert → cleanup → render`. See the
[full write-up and benchmarks](https://github.com/siddhikotak/signextract#documentation).

## License

MIT © Siddhi Kotak
