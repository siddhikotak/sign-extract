/**
 * Despeckle the mask by removing connected components smaller than `minSize`.
 *
 * Uses iterative flood fill (4-connectivity) with preallocated typed-array
 * stacks so there are no per-component allocations and no recursion-depth
 * limits even on large images. Mutates `mask` in place and returns it.
 */
export function cleanupMask(
  mask: Uint8Array,
  width: number,
  height: number,
  minSize: number,
): Uint8Array {
  if (minSize <= 1) return mask;

  const visited = new Uint8Array(mask.length);
  const stack = new Int32Array(mask.length);
  const component = new Int32Array(mask.length);

  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || visited[start]) continue;

    let top = 0;
    let count = 0;
    stack[top++] = start;
    visited[start] = 1;

    while (top > 0) {
      const index = stack[--top];
      component[count++] = index;

      const x = index % width;
      const y = (index / width) | 0;

      if (x > 0 && mask[index - 1] && !visited[index - 1]) {
        visited[index - 1] = 1;
        stack[top++] = index - 1;
      }
      if (x < width - 1 && mask[index + 1] && !visited[index + 1]) {
        visited[index + 1] = 1;
        stack[top++] = index + 1;
      }
      if (y > 0 && mask[index - width] && !visited[index - width]) {
        visited[index - width] = 1;
        stack[top++] = index - width;
      }
      if (y < height - 1 && mask[index + width] && !visited[index + width]) {
        visited[index + width] = 1;
        stack[top++] = index + width;
      }
    }

    if (count < minSize) {
      for (let c = 0; c < count; c++) mask[component[c]] = 0;
    }
  }
  return mask;
}
