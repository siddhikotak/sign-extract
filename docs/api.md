# API reference

The entire public surface is two functions and a handful of types.

## `extractSignature(input, options?)`

```ts
function extractSignature(input: SignatureInput, options?: ExtractOptions): Promise<ExtractResult>;
```

Extract a clean signature from an image. Decodes and downscales `input`, removes
the paper/background, isolates the ink, and returns a transparent PNG.

### `input: SignatureInput`

Any of:

| Type                | Notes                                            |
| ------------------- | ------------------------------------------------ |
| `File` / `Blob`     | e.g. from `<input type=file>` or drag-and-drop.  |
| `ImageBitmap`       | Already-decoded bitmap.                          |
| `HTMLImageElement`  | A loaded `<img>`.                                |
| `HTMLCanvasElement` | An existing canvas.                              |
| `ImageData`         | Raw RGBA pixels.                                 |
| `ArrayBuffer`       | Encoded image bytes (png/jpeg/webp/…).           |
| `string`            | A data URL, an http(s) URL, or a base64 payload. |

Remote URLs are fetched with `mode: 'cors'`; the server must allow it.

### `options: ExtractOptions`

| Option            | Type                  | Default  | Description                                                      |
| ----------------- | --------------------- | -------- | ---------------------------------------------------------------- |
| `maxWidth`        | `number`              | `800`    | Max output width; image is downscaled to fit (aspect preserved). |
| `thresholdAdjust` | `number`              | `0`      | Shift the Otsu threshold (0-255 units). Positive keeps more ink. |
| `cleanup`         | `number`              | `0`      | Remove connected ink blobs smaller than this many pixels.        |
| `blurRadius`      | `number`              | `'auto'` | Background-blur radius; auto-derived from image size by default. |
| `invert`          | `'auto' \| boolean`   | `'auto'` | Mask polarity. `'auto'` flips a majority-foreground mask.        |
| `useWorker`       | `boolean`             | `true`   | Process in a Web Worker; falls back to synchronous if needed.    |
| `onProgress`      | `(pct: number)=>void` | -        | Called with progress 0-100. Runs on the calling thread.          |

### Returns: `ExtractResult`

```ts
interface ExtractResult {
  blob: Blob; // image/png, black ink on transparent background
  imageData: ImageData; // raw RGBA pixels
  width: number; // output width (after downscaling)
  height: number; // output height
}
```

### Throws

- `"extractSignature: missing input image."` - `input` was null/undefined.
- `"Unable to read pixels … (CORS) …"` - a cross-origin image tainted the canvas.
- `"Unsupported image input."` - a string that wasn't a URL/data-URL/base64.

## `toObjectURL(source)`

```ts
function toObjectURL(source: ExtractResult | Blob): string;
```

Convenience wrapper around `URL.createObjectURL`. Accepts a result or a bare
Blob. Remember to `URL.revokeObjectURL()` when done.

## `DEFAULT_OPTIONS`

The fully-resolved default option values, exported for reference/testing.

## Examples

### Preview + download

```ts
import { extractSignature, toObjectURL } from 'signextract';

const result = await extractSignature(file);
preview.src = toObjectURL(result);

const a = document.createElement('a');
a.href = toObjectURL(result);
a.download = 'signature.png';
a.click();
```

### Faint pencil with despeckle and progress

```ts
const result = await extractSignature(file, {
  thresholdAdjust: 25,
  cleanup: 4,
  onProgress: (p) => (bar.style.width = `${p}%`),
});
```

### From a data URL, no worker (e.g. in a constrained sandbox)

```ts
const result = await extractSignature(dataUrl, { useWorker: false });
ctx.putImageData(result.imageData, 0, 0);
```
