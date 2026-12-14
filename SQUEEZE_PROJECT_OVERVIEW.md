# Squeeze — Complete Project Blueprint, Pipelines, Hardening, UI & Features

**Workspace:** `c:\Users\Taoqe\Documents\Squeeze` · **Latest Code Commit:** `de67274` (`main`) · **Canonical Domain:** `https://www.trysqueeze.online`

Squeeze is a **zero-upload, browser-native exam portal prep, PDF toolkit, and image studio** built with Next.js (`16.5.1`, Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React (`19.3.0`), Tailwind CSS v4, Web Workers, Three.js, Lenis, GSAP ScrollTrigger, `heic-to`, `pdf-lib`, `pdfjs-dist`, `jszip`, `tesseract.js`, and `@huggingface/transformers`. Every image decode/conversion, PDF compression/edit, exam photo/signature squeeze, scan cleanup, ZIP archive build, OCR extraction, and vision caption workflow executes locally on the user's device.

---

## 1. End-to-End Evolution & Milestone Timeline

| Stage / Commit(s) | Milestone | Key Changes Shipped |
| :--- | :--- | :--- |
| Foundation (`0e64cb2` – `1792b2c`) | **Image Studio, SEO & Open Source SDK** | Client-side Web Worker image engine, perceptual SSIM quality protection, caliper monogram SVG logo (`SqueezeLogo`), `28` educational study guides (`/learn/[slug]`), standalone `packages/trysqueeze` package, trust pages, and Schema/sitemap metadata. |
| Theme Pivot (`2fb4f95`) | **Paper Academic Studio & Simplification** | Removed developer console; bundled studio fonts; established student-first workflow copy. |
| Visual Overhaul (`2e33bd4`) | **Lively Studio Stage Cockpit** | Introduced **Graphite Signal Studio** dark theme + **Warm Paper Studio** light theme, Three.js WebGL shader backdrop (`AmbientShaderCanvas`), `Lenis` + `GSAP ScrollTrigger` smooth physics (`SmoothScrollProvider`), and paper-stack `DropZone`. |
| Security (`c5025ca`) | **Framework Security Upgrade** | Upgraded `next` from `16.4.0` to `16.5.1`. |
| UX Polish (`0e5d71a`) | **Plain Language & Smooth Surfaces** | Simplified jargon; shipped concentric `.studio-tray` / `.studio-card` / `.studio-tile` elevation, GPU `clip-path` `AnimatedTabs`, `CommandPaletteModal` (`Ctrl/Cmd+K`), and `ToolPageShell`. |
| Phase 4A–4B (`d2dfba3` – `7b7aad8`) | **Browser PDF Suite & Student Helpers** | Shipped client PDF engine (`pdf-core.ts`, `pdf-compress.ts`, `pdf-render.ts`, `page-ranges.ts`, `pdf-edit.ts`, `pdf-impose.ts`) + self-hosted `/workers/pdf.worker.min.mjs` alongside **Compress/Merge/Split/Organize/Edit/To-Image PDF**, **Exam & Form Squeezer**, **Slide Handout Maker**, **Clean Note Scans**, **Notes to PDF**, **Copy Text OCR**, and **Zip Folder Maker**. |
| Prompt & UX Streamlining (`e826c0e` – `9a34f31`) | **Smart Routing & Consumer Simplification** | Added magic-byte file auto-routing on `/`, pixel Visual DNA analyzer, `onnx-community/Florence-2-base-ft` captioning, clean workspace sub-groupings, and consumer-friendly copy. |
| Hardening Phases 1–2 (`35f5756`) | **P0 Correctness, WCAG AA & Test Harness** | Fixed `HEIC`/`HEIF`/`AVIF` input decoding (`heic-to/csp` + native probe), PDF password/owner-lock/signed/corrupt preflight + unlock UI, rotated/`CropBox` PDF coordinate fixes (`mapTopLeftRectToPdf`), bounded size-target bisection (`size-target.ts` + `AbortSignal`), `deviceMemory` worker capping + iOS canvas ceilings (`canvas-limits.ts`), WCAG 2.1 AA contrast token fixes (`theme.contrast.test.ts`), golden-file binary tests, and per-route `ToolErrorBoundary`. |
| Hardening Phase 3 (`661e371`) | **P1-1 Consent UI & P1-2 Provable Zero-Upload** | Gated `Florence-2` (~240 MB) & Tesseract language downloads (~12–15 MB) behind `ModelConsentCard` with metered-data warning & `/security` `ManageModelsPanel`; self-hosted Tesseract worker + WASM under `public/workers/tesseract/`; removed inline init `<script>` & third-party analytics/ad scripts; enforced CSP (`form-action 'none'`) + `Permissions-Policy` in `next.config.ts`; added `/sw.js`, `OfflineProofCard`, and `public/.well-known/security.txt`. |
| Hardening Phase 4 (`3025b2e`) | **P1-4 Motion/Bundle Budgets & Section 5 Telemetry** | Added first-2s FPS auto-degradation (`< 40` FPS), `IntersectionObserver` / `document.hidden` / active-worker pause (`beginWorkerJob()`), navbar **Reduce motion / Calm UI** toggle, lazy chunking of `Lenis`/`GSAP`/`Three.js`/`JSZip` (`scripts/verify-bundle-budget.mjs`), cookieless schema-validated `/api/telemetry`, and per-tool `ToolFeedbackWidget`. |
| Hardening Phase 5 (`bda9469`) | **P2-1 Exam Wedge & P2-2 Navigation** | Rebuilt `/` hero around **Exam & Portal Tools** (`Passport photo → 50 KB`, `Signature → 20 KB`, `PDF → custom KB`), renamed `"Student Kit"` -> `"Exam & Portal Tools"`, demoted `Image to Prompt` into `More Tools`, added 12 verified `/exam/[portal]/[requirement]` routes with mandatory official `sourceUrl` & `verifiedOn` notices, replaced the top horizontal pill strip with a contextual `Next step` rail + `BreadcrumbList` JSON-LD, and added fuzzy intent search + focus restoration in `⌘K`. |
| Hardening Phase 6 (`de67274`) | **P2-3 Tool UX Depth, P2-4 Accessibility & P3 Polish** | Added 1:1 before/after diff + SSIM confidence + guided passport crop overlay + rejection checklist in Portal Squeezer; Undo/Redo (`Ctrl+Z`/`Shift+Z`), Draw/Type/Upload signature with opt-in persistence, `100%–225%` zoom, and alignment guide in Edit PDF; drag + `Alt+Arrow` reorder in Organize PDF; `Shift`-click range select in Split PDF; edge auto-trim + strength slider in Scan Notes; `eng`/`hin`/`ben` language packs & low-confidence hints in OCR; `Ctrl+V` & per-file rejection errors on DropZones; `:focus-visible` + `prefers-contrast: more`; IndexedDB quota fallback; `beforeunload` guards; EXIF orientation decoding; PDF `Creator`/`Producer: Squeeze` metadata; PWA `share_target` + `InstallAppBanner`; and `KNOWN-ISSUES.md`, `DECISIONS.md`, `BROWSER-SUPPORT.md`. |

---

## 2. Application Blueprint & Architecture

### 2.1 Tech Stack (`package.json`)
- **Framework & Compiler:** `next ^16.5.1` (`cacheComponents: true`, `partialPrefetching: true`, `turbopack`), `react 19.3.0`, `react-dom 19.3.0`, `typescript ^5`
- **Styling & Icons:** `tailwindcss ^4`, `@tailwindcss/turbopack ^4`, `lucide-react ^1.55.0`
- **Graphics & Motion:** `three ^0.187.0`, `gsap ^3.15.1`, `lenis ^1.3.30` (all dynamically imported)
- **File, Image, PDF & Local AI Engines:** `heic-to ^1.6.7`, `pdf-lib ^1.17.1`, `pdfjs-dist ^6.5.438`, `jszip ^3.10.2`, `tesseract.js ^7.0.0`, `@huggingface/transformers ^4.3.2`
- **Package Scripts:** `dev`, `build`, `start`, `lint`, `test` (runs all `*.test.ts` via `tsx --test`), `verify:bundle` (`node scripts/verify-bundle-budget.mjs`)
- **Browser-Only Bundle Guard (`next.config.ts`):** Uses `turbopack.resolveAlias` mapped to `./src/lib/empty-module.ts` for `canvas`, `@napi-rs/canvas`, `onnxruntime-node`, and `sharp` so client bundles never import native Node bindings.

### 2.2 Complete Route Map (`98` Static/Partial Prerendered Routes + Dynamic API/Sitemap)

```text
/                                  Exam & Portal Hero Wedge, OfflineProofCard, Smart DropZone & Tool Directory
├── Exam & Portal Presets (Official Cited Routes)
│   └── /exam/[portal]/[requirement]   12 static routes:
│       ├── ssc/signature-20kb         (10–20 KB JPG, ssc.gov.in)
│       ├── upsc/passport-photo        (20–200 KB JPG, upsconline.nic.in)
│       ├── upsc/signature             (20–100 KB JPG, upsconline.nic.in)
│       ├── jee-main/passport-photo    (10–200 KB JPG, jeemain.nta.nic.in)
│       ├── jee-main/signature         (10–100 KB JPG, jeemain.nta.nic.in)
│       ├── jee-main/certificate-pdf   (50–300 KB PDF, jeemain.nta.nic.in)
│       ├── neet/passport-photo        (10–200 KB JPG, neet.nta.nic.in)
│       ├── neet/signature-30kb        (4–30 KB JPG, neet.nta.nic.in)
│       ├── ibps/passport-photo-50kb   (20–50 KB JPG, 200x230px, ibps.in)
│       ├── ibps/signature-20kb        (10–20 KB JPG, 140x60px, ibps.in)
│       ├── ibps/left-thumb-50kb       (20–50 KB JPG, 240x240px, ibps.in)
│       └── ibps/declaration-100kb     (50–100 KB JPG, 800x400px, ibps.in)
├── Exam & Portal Tools Workspace
│   ├── /student/portal-squeezer   Official preset selector, guided crop, 1:1 diff slider, SSIM sharpness & PDF cap
│   ├── /student/scan-notes        Auto desk-trim + filter strength slider (Whiteboard Clean / B&W Notes) -> A4 PDF
│   ├── /student/ocr               English, Hindi & Bengali OCR with paragraph breaks + low-confidence word flags
│   ├── /student/slides-handout    2-up / 4-up / 6-up lecture slide imposition with ruled note lines
│   ├── /student/markdown-to-pdf   Structured study sheet & compact cheat sheet editor with printable PDF output
│   └── /tools/zip                 In-browser ZIP creator and inspector
├── PDF Tools
│   ├── /pdf/compress              Text-safe structural cleanup OR bounded KB/MB portal compression
│   ├── /pdf/merge                 Combine PDFs and photos with live page & MB estimate + encrypted unlock prompt
│   ├── /pdf/split                 Visual thumbnail grid (Shift-click range / Select all), text range & N-page split
│   ├── /pdf/organize              Rotate, duplicate, insert blank pages, drag or Alt+Arrow keyboard reorder, delete
│   ├── /pdf/edit                  Undo/Redo (Ctrl+Z/Shift+Z), 100–225% zoom, snap guide, Type/Highlight/Whiteout/Ink, Draw/Type/Upload signature
│   ├── /pdf/to-image              Sequential page export to JPG, PNG, or WebP (single or ZIP)
│   └── /tools/image-to-pdf        Convert batch photos/scans (including HEIC/AVIF) into A4 or Letter PDF
├── Image Tools
│   ├── /compress/[format]         /compress/jpg, /compress/png, /compress/webp
│   ├── /convert/[pair]            15 format conversion routes (JPG/PNG/WebP/SVG/ICO pairs)
│   └── /tools/image-to-prompt     Demoted under More Tools; Visual DNA + consented Florence-2 caption compiler
├── Trust, Docs & System Routes
│   ├── /security                  ManageModelsPanel, DevTools Response Headers verification guide, OfflineProofCard
│   ├── /privacy                   Zero-upload + AI CDN consent + cookieless /api/telemetry disclosures
│   ├── /learn & /learn/[slug]     28 student & technical guides
│   ├── /about, /contact, /terms
│   └── /api/telemetry, /sitemap.xml, /robots.txt, /manifest.webmanifest, /icon, /apple-icon, /opengraph-image, /.well-known/security.txt
```

---

## 3. Design System, Accessibility & Graphics Architecture

### 3.1 Color System & WCAG 2.1 AA Compliance (`src/lib/theme.ts` & `src/app/globals.css`)
- **Dark Default — Graphite Signal Studio (`[data-theme="dark"]`):**
  - Background `#0C0D10`, Surface `#14171E`, Raised Surface `#1A1E27`
  - Ink `#F7F4EC`, Muted Ink `#A6ABB6`, Subtle/Tertiary Ink `#8B919F` (verified `>= 4.5:1` across all three surface levels by `theme.contrast.test.ts`)
  - Primary Signal Amber `#E89B3C` / Text `#E89B3C` / Hover `#F3B463` / Foreground `#120F0A` / Focus Ring `#E89B3C`
  - Secondary Hardware Olive `#97B86E` / Hover `#A9CA82` / Foreground `#0E1409`
- **Warm Paper Studio Light Mode (`[data-theme="light"]`):**
  - Background `#F7F3EA`, Surface `#FFFDF9`, Raised Surface `#EFE9DB`
  - Ink `#181A20`, Muted `#545966`, Subtle/Tertiary `#585D6B` (`>= 4.5:1` across background/surface/raised)
  - Primary Fills `#C8791B`, **Accessible Link/Text `#9A5A10`** (`>= 4.5:1` on light surfaces), Focus Ring `#9A5A10` (`>= 3:1`)
  - Secondary `#4E6B2E`
- **Hydration & Accessibility Passes:**
  - External pre-paint script `public/theme-init.js` applies both `data-theme` and `data-reduce-motion` from `localStorage` before paint without inline script execution.
  - Global `:focus-visible` rings (`2px solid var(--primary)`), `prefers-contrast: more` overrides in `globals.css`, `role="tablist"` / `role="tab"` / `aria-selected` with non-color active indicator in `AnimatedTabs`, `role="status" aria-live="polite"` processing announcements, and focus restoration on modal dismissal.

### 3.2 Bundled Local Fonts & Graphics
- **Local Variable Fonts (`src/app/fonts/` loaded via `next/font/local`):** `Space Grotesk`, `Plus Jakarta Sans`, and `JetBrains Mono` (zero Google Fonts / external font CDN requests).
- **Motion Physics & Frame-Budget Shader Guards (`SmoothScrollProvider.tsx`, `LiquidBackground.tsx`, `AmbientShaderCanvas.tsx`, `motion-budget.ts`):**
  - `Lenis` (`lerp: 0.085`), `GSAP`, and `Three.js` load lazily after idle; skipped entirely when `saveData`, OS `prefers-reduced-motion`, user `Reduce motion` navbar toggle (`squeeze-reduce-motion`), or persisted auto-degradation (`squeeze-shader-degraded`) is active.
  - `AmbientShaderCanvas` samples frame intervals over its first 2 seconds of active rendering: if median FPS < `40` (`MIN_ACCEPTABLE_SHADER_FPS`), it permanently degrades to the zero-JS CSS radial fallback and persists that choice.
  - The WebGL render loop pauses via `IntersectionObserver` when offscreen, on `document.hidden`, and whenever any image/PDF/OCR/Vision job calls `beginWorkerJob()`.

---

## 4. Core Security, Processing Pipelines & Hardening Mechanics

### 4.1 Security Headers & Offline Proof (`src/lib/csp.ts`, `next.config.ts`, `public/sw.js`)
- **HTTP Headers on `/(.*)`:**
  - `Content-Security-Policy`: `default-src 'self'`, `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` (plus `'unsafe-eval'` in dev mode only; `'unsafe-inline'` retained specifically for Next.js static RSC `self.__next_f` hydration payloads required alongside `cacheComponents: true` offline caching), `style-src 'self' 'unsafe-inline'`, `img-src 'self' blob: data:`, `font-src 'self'`, `worker-src 'self' blob:`, scoped `connect-src 'self' https://huggingface.co https://cdn-lfs.huggingface.co https://cdn-lfs-us-1.huggingface.co https://cas-bridge.xethub.hf.co https://cdn.jsdelivr.net`, **`form-action 'none'`**, `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, and `upgrade-insecure-requests` (production).
  - `Permissions-Policy`: `camera=(), microphone=(), geolocation=(), interest-cohort=()`
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
- **Offline Shell Service Worker (`public/sw.js` & `ServiceWorkerRegister.tsx`):** Precaches `/`, tool routes, workers (`/workers/conversion.worker.js`, `/workers/pdf.worker.min.mjs`, `/workers/tesseract/worker.min.js`), `/theme-init.js`, and `/manifest.webmanifest`, enabling offline execution once visited — surfaced above the fold via `OfflineProofCard.tsx`.

### 4.2 HEIC Input, Canvas Ceilings & Bounded Compression (`src/lib/image/`, `src/lib/size-target.ts`, `src/lib/engine.ts`)
- **Magic-Byte Container Detection (`detect-heic.ts`):** Parses ISO-BMFF `ftyp` brands (`heic`, `heix`, `heim`, `heis`, `hevc`, `hevx`, `hevm`, `hevs`, `mif1`, `msf1`, `avif`, `avis`) independently of browser MIME strings.
- **Zero-WASM Native Probe + Lazy Fallback (`heic-support.ts`, `heic-decode.ts`):** Tests native `createImageBitmap` once per session cleanly; lazy-loads `heic-to/csp` only when a container requires decoding and native decoding fails. Decodes with `{ imageOrientation: 'from-image' }` when supported and re-encodes via canvas (stripping EXIF GPS/device tags).
- **Canvas & RAM Ceilings (`canvas-limits.ts`):** Probes max supported canvas pixel area once per session, downscales oversized targets safely with plain-English notification, sizes the Web Worker pool using `Math.max(1, Math.min(hardwareConcurrency, Math.floor(deviceMemory / 1.5)))`, soft-warns on large batches (>25 images / >40 PDF pages), and closes `ImageBitmap` / object URLs in `finally` blocks.
- **Bounded Size Target Search (`size-target.ts`):** Binary search over JPEG quality (`MAX_ITERATIONS = 12`, `MIN_QUALITY = 0.35`) inside `DPI_LADDER = [200, 150, 120, 96, 72]`, supporting `AbortSignal` cancellation and typed `'hit' | 'best-effort' | 'impossible'` outcomes with actionable recovery advice.

### 4.3 PDF Preflight, Coordinate Math, Compression & Imposition (`src/lib/pdf/`)
- **PDF Preflight (`pdf-preflight.ts`, `load-checked-pdf.ts`, `PdfUnlockCard.tsx`):** Checks `%PDF-` header magic bytes (`corrupt`), classifies owner-password restrictions (`ignoreEncryption: true`), prompts inline password decryption for user-encrypted PDFs (rasterize & rebuild unencrypted locally via `pdfjs-dist`), detects `/AcroForm` `/SigFlags` digital signatures (`signedWarning`), and flags >40-page batches.
- **Transform-Aware PDF Coordinate Mapping (`pdf-edit.ts`):** `mapTopLeftRectToPdf` and `mapPdfRectToTopLeft` resolve `CropBox` vs `MediaBox` origins plus `/Rotate 0/90/180/270` transforms accurately across mixed page sizes.
- **Privacy Metadata Hygiene (`pdf-core.ts`, `pdf-edit.ts`):** `applySqueezePdfMetadata()` strips original `Title`/`Author`/`Subject`/`Keywords` and writes `Creator: 'Squeeze'` and `Producer: 'Squeeze'` on saved/rebuilt PDFs.
- **Sequential Rendering (`pdf-render.ts`) & Portal Compression (`pdf-compress.ts`):** Exports pages sequentially with explicit canvas disposal, and uses structural optimization first before bounded raster bisection when fitting strict KB limits.

### 4.4 Explicit Local AI Disclosure & Cache Management (`src/lib/model-cache.ts`)
- Covers `florence2` (`onnx-community/Florence-2-base-ft`, `~240 MB` on `huggingface.co` in Cache Storage `'transformers-cache'`) and `tesseract-eng` / `tesseract-hin` / `tesseract-ben` (`~12–15 MB` each on `cdn.jsdelivr.net` stored in IndexedDB `keyval-store`, executed with self-hosted `/workers/tesseract/` runtime).
- `ManageModelsPanel.tsx` on `/security` inspects real Cache Storage / IndexedDB byte usage and deletes cached models per entry on request.

### 4.5 Cookieless Zero-PII Events & Feedback (`src/lib/analytics.ts`, `src/app/api/telemetry/route.ts`)
- Strictly allowlisted schema (`tool_started`, `tool_completed`, `tool_errored`, `model_download_started`, `model_download_completed`, `model_download_abandoned`, `tool_feedback`) via `sanitizeTelemetryPayload()` — rejects unallowlisted events and never sends filenames, file dimensions, file sizes, cookies, or PII.
- Optional forwarding when `SQUEEZE_TELEMETRY_WEBHOOK` is configured server-side; returns `204` with `Cache-Control: no-store`.

---

## 5. Verification, Bundle Profile & Open QA Gaps (Observed on `de67274`)

### 5.1 Automated Verification Passed
- **Automated Unit Tests (`npm test` -> `npx tsx --test`):** **`69 / 69` passing** (`0` failed, `0` skipped) across **`22` test files**:
  - `src/lib/analytics.test.ts`
  - `src/lib/csp.test.ts`
  - `src/lib/ico.test.ts`
  - `src/lib/image/canvas-limits.test.ts`
  - `src/lib/image/detect-heic.test.ts`
  - `src/lib/model-cache.test.ts`
  - `src/lib/pdf/page-ranges.test.ts`
  - `src/lib/pdf/pdf-compress.test.ts`
  - `src/lib/pdf/pdf-core.test.ts`
  - `src/lib/pdf/pdf-edit.test.ts`
  - `src/lib/pdf/pdf-impose.test.ts`
  - `src/lib/pdf/pdf-phase4b.test.ts`
  - `src/lib/pdf/pdf-preflight.test.ts`
  - `src/lib/perf/motion-budget.test.ts`
  - `src/lib/prompt/image-prompt.test.ts`
  - `src/lib/size-target.test.ts`
  - `src/lib/ssim.test.ts`
  - `src/lib/student/markdown-parser.test.ts`
  - `src/lib/student/portal-presets.test.ts`
  - `src/lib/theme.contrast.test.ts`
  - `src/lib/tools-registry.test.ts`
  - `src/lib/workspace/smart-router.test.ts`
- **ESLint (`npm run lint`):** Exited `0` (`0` errors, `0` warnings).
- **Production Build (`npm run build`):** Compiled in `5.3s`, TypeScript check passed in `11.1s`, generated `98 / 98` static/partial prerendered routes (`0` build errors).
- **Bundle Audit (`npm run verify:bundle`):** Verified homepage `/` loads **12 initial JS chunks (`726.1 KB` raw, under `1050 KB` budget)** with `@huggingface/transformers`, `Florence2ForConditionalGeneration`, `tesseract.js-core`, `Stuk/jszip`, and `PDFJS` absent from homepage initial JS.

### 5.2 Remaining Manual / Real-Hardware QA Outside Windows Desktop Scope
- Physical device checks (iPhone Safari native `.heic` decode, budget <= INR 15,000 Android 3 GB RAM concurrency & FPS degradation, and desktop Firefox / Safari / Edge smoke passes), Lighthouse Core Web Vitals profiling, and full-browser Playwright end-to-end tool smoke runs remain open as tracked in `KNOWN-ISSUES.md` and `BROWSER-SUPPORT.md`.
