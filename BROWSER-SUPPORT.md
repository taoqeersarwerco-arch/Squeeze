# Browser & Device Support Matrix

Status meanings:
- **Verified (Automated)**: Tested via `npm test` (69 Node unit tests), `eslint`, `next build`, and bundle audit (`npm run verify:bundle`) on Node v24 / Windows.
- **Target / Needs Physical QA**: Behavior implemented via standards APIs (`heic-to/csp`, `createImageBitmap`, Canvas ceilings, SW offline cache, pointer/touch events); awaits hands-on testing on physical iPhone / budget Android hardware.

| Workflow / Tool | Desktop Chrome / Edge | Desktop Firefox | macOS / iOS Safari | Budget Android Chrome (3 GB RAM) | Notes |
|---|---|---|---|---|---|
| Image Convert / Compress (`/` & `/convert/*`) | Target (SW + WebGL + Workers) | Target (Workers) | Target (Native HEIC) | Target (`deviceMemory` pool cap) | HEIC/AVIF magic-byte detection verified in `detect-heic.test.ts`; pool cap verified in `canvas-limits.test.ts` |
| Portal Squeezer (`/student/portal-squeezer`, `/exam/*`) | Target | Target | Target (Native HEIC) | Target (`AbortSignal` + bounded bisection) | Termination bounds (`<= 12` steps/DPI) verified in `size-target.test.ts` |
| PDF Merge / Split / Organize (`/pdf/*`) | Target | Target | Target | Target (sequential render) | Preflight `ok / owner-pw / user-pw / corrupt / signed` verified on real fixtures in `pdf-preflight.test.ts` |
| Edit & Sign PDF (`/pdf/edit`) | Target | Target | Target | Target (100%–225% Zoom) | Rotated & CropBox PDF coordinates verified across 1,000 randomized round-trips in `pdf-edit.test.ts` |
| Compress PDF (`/pdf/compress`) | Target | Target | Target | Target (sequential export) | Text preservation & target limits verified in `pdf-compress.test.ts` |
| Copy Text OCR (`/student/ocr`) | Target (consent + IDB cache) | Target | Target | Target (local WASM worker) | Uses self-hosted `/workers/tesseract/` JS + WASM; fetches `.traineddata.gz` only after consent |
| Image to Prompt (`/tools/image-to-prompt`) | Target (WebGPU / WASM) | Target (WASM) | Target (WASM) | High memory risk (240 MB model) | Requires explicit one-time user consent; graceful color/lighting fallback if declined |
| Offline Service Worker (`/sw.js`) | Target | Target | Target | Target | Tested statically in build output; real offline plane test via `<OfflineProofCard />` on `/` |
