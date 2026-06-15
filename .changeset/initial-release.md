---
'sign-extract': minor
---

Initial release: in-browser signature extraction.

`extractSignature(input, options?)` removes paper/background from a photographed
or scanned signature and returns black ink on a transparent PNG. Runs entirely
client-side, offloads the pixel pipeline to a Web Worker, and ships zero runtime
dependencies with full TypeScript types.
