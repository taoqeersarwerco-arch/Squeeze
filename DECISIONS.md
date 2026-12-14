# Engineering Decisions Log

## 1. Zero-Upload Enforcement Architecture
- **Decision:** Run every image, HEIC, PDF, OCR, and vision workflow client-side using Web Workers, WASM (`heic-to/csp`, `tesseract.js`, `@huggingface/transformers`), and Canvas APIs, backed by CSP `form-action 'none'` and a Service Worker (`public/sw.js`).
- **Why not server fallback:** Student admit cards, signatures, and IDs are high-trust documents. Even transient server uploads undermine the promise and add server cost and liability.

## 2. Explicit Consent Before Downloading AI Weights (`Florence-2` & OCR `traineddata`)
- **Decision:** Gate `onnx-community/Florence-2-base-ft` (~240 MB) and Tesseract language files (~12–15 MB per language) behind a one-time `ModelConsentCard` with metered-connection warnings (`saveData` / 2g / 3g) and per-model deletion in `/security`.
- **Why not silent background preload:** Spending 15–240 MB on metered mobile data without asking damages user trust and mimics opaque tracking requests in DevTools.
- **Self-hosted OCR Worker:** Copied `worker.min.js` and `tesseract-core-*-lstm.wasm.js` into `public/workers/tesseract/` so zero external JavaScript executes from CDNs.

## 3. Bounded Bisection Over Greedy Step Search (`src/lib/size-target.ts`)
- **Decision:** Replace iterative greedy loops with binary search on JPEG quality (`MAX_ITERATIONS = 12`) inside a finite DPI ladder (`[200, 150, 120, 96, 72]`), returning explicit `'hit' | 'best-effort' | 'impossible'` outcomes and accepting `AbortSignal`.
- **Why:** Prevents frozen tabs on impossible targets (e.g., squeezing a high-res texture photo under 20 KB) and lets users cancel cleanly.

## 4. Product Wedge & Information Hierarchy (`Exam & Portal Tools`)
- **Decision:** Foreground exam/form limits (Passport Photo -> 50 KB, Signature -> 20 KB, PDF -> custom KB, plus cited `/exam/[portal]/[requirement]` landing pages) above generic conversion utilities, and demote `Image to Prompt` into `Image Tools -> More Tools`.
- **Why:** Exam/form size preparation is a defensible, recurring workflow with clear acceptance criteria, whereas `Image to Prompt` carries a ~240 MB model dependency for a separate creator audience.

## 5. Motion Budget & Dynamic Chunking
- **Decision:** Lazily import `JSZip`, `Lenis`, `GSAP`, and `Three.js`; pause the WebGL background shader whenever `IntersectionObserver` reports offscreen, `document.hidden`, any worker job is active (`beginWorkerJob()`), or first-2s median FPS drops below 40 FPS; add an explicit `Reduce motion` navbar control.
- **Why:** Keeps `/` initial raw JS around ~723 KB (with zero `pdfjs`, `tesseract`, `transformers`, or `jszip` on the homepage) and prevents GPU shader competition during JPEG/PDF worker jobs on budget phones.
