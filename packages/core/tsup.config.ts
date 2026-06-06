import { defineConfig } from 'tsup';

export default defineConfig({
  // Two entry points:
  //  - index:        the public, tree-shakeable API.
  //  - worker-entry: a fully self-contained Web Worker module. It is built as
  //                  its own bundle (no shared chunks) so it can be spawned
  //                  directly via `new Worker(new URL('./worker-entry.js', ...))`.
  entry: {
    index: 'src/index.ts',
    'worker-entry': 'src/worker/worker-entry.ts',
  },
  format: ['esm', 'cjs'],
  dts: { entry: { index: 'src/index.ts' } },
  clean: true,
  sourcemap: true,
  splitting: false,
  treeshake: true,
  target: 'es2020',
});
