# Algorithm

The goal: given a photo or scan of a signature on paper, keep only the ink and
make everything else transparent - robustly across paper colors, lighting,
shadows and pen colors. `signextract` does this with classic, deterministic image
processing (no ML), in seven steps.

## 1. Resize

The image is downscaled so its width is at most `maxWidth` (default **800px**),
preserving aspect ratio, using the browser's high-quality canvas scaler.

- A signature has no fine detail that needs 4K resolution.
- Every later step is O(pixels), so this is the single biggest speed win.

During the same draw the image is **composited over opaque white**. This is what
lets transparent-PNG input be treated as "ink on white paper" instead of
mis-reading fully-transparent `(0,0,0)` pixels as black ink.

## 2. Grayscale

RGB is collapsed to a single intensity channel with the Rec. 601 luma weights:

```
gray = 0.299·R + 0.587·G + 0.114·B
```

stored as one byte per pixel in a `Uint8Array`. Blue ink (low luma) and black
ink both come out dark, which is exactly what the next steps key on.

## 3. Background estimation (heavy blur)

A **large-radius blur** is applied to the grayscale image. The radius (auto:
~4% of the longer side, clamped to 8-60px) is chosen to be _much_ larger than a
pen stroke. The result is an estimate of the local paper brightness / lighting:
thin strokes are blurred away, but slow gradients (a shadow across the page, a
yellowed corner) survive.

A **separable box blur** with a sliding-window running sum is used, so its cost
is independent of the radius (`O(pixels)` regardless of how large the blur is).

## 4. High-pass extraction

Subtract the image from its blurred background:

```
diff = blurredBackground − gray      (clamped to 0..255)
```

- On bare paper `gray ≈ blurred`, so `diff ≈ 0`.
- Where ink sits, `gray` is far darker than its surroundings, so `diff` is a
  strong positive value.

This is the key step: it cancels out paper color, uneven lighting and shadows in
one stroke, because they are present in _both_ `gray` and `blurred` and cancel.
The output is an image where **ink is bright** and **paper is ~0**.

## 5. Otsu thresholding (+ auto-invert)

[Otsu's method](https://en.wikipedia.org/wiki/Otsu%27s_method) finds the
threshold `T` that best separates the high-pass image into two classes
(foreground/background) by maximizing between-class variance, computed in a
single pass over a 256-bin histogram. The binary mask is then:

```
foreground = diff > (T − thresholdAdjust)
```

`thresholdAdjust` nudges `T` in brightness units: positive keeps fainter ink.

**Auto-invert:** a signature is sparse, so the foreground should be a small
minority of pixels. If the mask instead covers the majority, the polarity is
wrong and the mask is flipped. (`invert: true|false` forces it.)

## 6. Cleanup (optional)

With `cleanup: N`, connected components (4-connectivity, iterative flood fill)
smaller than `N` pixels are erased. This removes scanner speckle, JPEG noise and
dust without touching the strokes.

## 7. Render

The mask becomes the output: transparent everywhere, **black** (`rgb 0,0,0`)
where there is ink. To avoid jagged 1-bit edges, each ink pixel's **alpha** is
scaled by how far below its local background it was - giving strokes a natural
anti-aliased edge while the stroke core stays fully opaque. The result is
encoded as a PNG `Blob`.

## Edge cases handled

| Case                           | How it's handled                                            |
| ------------------------------ | ----------------------------------------------------------- |
| White / yellow / colored paper | Cancelled by the high-pass subtraction (step 4).            |
| Uneven lighting & shadows      | Captured by the background blur and subtracted out.         |
| Photographed signatures        | Same pipeline; resize + blur absorb camera noise/gradients. |
| Low-contrast / faint ink       | `thresholdAdjust` lowers the bar; Otsu adapts per-image.    |
| Blue (or other) ink            | Low luma → dark in grayscale → detected as ink.             |
| Noisy backgrounds              | `cleanup` removes small specks after thresholding.          |
| Transparent PNG input          | Flattened onto white during decode (step 1).                |
| Already-clean signatures       | High-pass + Otsu leave the strokes intact.                  |
| Accidentally inverted mask     | Auto-invert from foreground coverage (step 5).              |
