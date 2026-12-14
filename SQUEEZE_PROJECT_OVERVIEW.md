# Squeeze — Complete Project Blueprint, Pipelines, Graphics, UI & Features

**Workspace:** `c:\Users\Taoqe\Documents\Squeeze` · **Latest Pushed Commit:** `9a34f31` (`main`) · **Production Domain:** `https://www.trysqueeze.online`

Squeeze is a **zero-upload, browser-native student file, PDF, and image studio** built with Next.js (`16.5.1`, Turbopack), React (`19.3.0`), Tailwind CSS v4, Web Workers, Three.js, Lenis, GSAP ScrollTrigger, `pdf-lib`, `pdfjs-dist`, `jszip`, `tesseract.js`, and `@huggingface/transformers`. Every conversion, PDF edit, scan cleanup, archive build, text extraction, and image-to-prompt workflow runs inside the user's browser—keeping personal IDs, forms, lecture slides, and photos completely on-device.

---

## 1. End-to-End Evolution & Milestone Timeline

| Stage / Commit | Milestone | Key Changes Shipped |
| :--- | :--- | :--- |
| Foundation (`0e64cb2` – `1792b2c`) | **Image Studio, SEO & Open Source SDK** | Client-side Web Worker image engine, perceptual SSIM quality preservation, SVG caliper monogram logo (`SqueezeLogo`), `28` educational study guides (`/learn/[slug]`), standalone `packages/trysqueeze` npm engine package, `/about`, `/contact`, `/security`, `/privacy`, `/terms`, and schema/sitemap metadata. |
| Theme Pivot (`2fb4f95`) | **Paper Academic Studio & Simplification** | Removed developer console, switched typography toward bundled studio fonts, and established student-first positioning. |
| Visual Overhaul (`2e33bd4`) | **Lively Studio Stage Cockpit** | Designed dark-mode-first **Graphite Signal Studio** (`#0C0D10` + `#E89B3C` Signal Amber + `#97B86E` Hardware Olive) paired with optional **Warm Paper Studio** light theme, Three.js WebGL backdrop shader (`AmbientShaderCanvas`), `Lenis` smooth scrolling + `GSAP ScrollTrigger` (`SmoothScrollProvider`), and paper-stack `DropZone`. |
| Security (`c5025ca`) | **Framework Upgrade** | Upgraded `next` from `16.4.0` to `16.5.1`. |
| UX Polish (`0e5d71a`) | **Plain Language & Smooth Surfaces** | Replaced technical copy with student-friendly wording, introduced concentric tray/card/tile elevation, GPU `clip-path` `AnimatedTabs`, `CommandPaletteModal` (`Ctrl/Cmd+K`), `ToolPageShell` breadcrumbs/siblings, and categorized **PDF Tools / Student Kit / Image Tools**. |
| Phase 4A (`d2dfba3`) | **Browser PDF Suite** | Added client-side PDF engine (`pdf-core.ts`, `pdf-compress.ts`, `pdf-render.ts`, `page-ranges.ts`) + self-hosted `/workers/pdf.worker.min.mjs`, shipping **Compress PDF**, **Merge PDFs**, **Split PDF**, **Reorder & Rotate**, **PDF to Images**, and **Images to PDF**. |
| Phase 4B (`7b7aad8`) | **Interactive PDF Editor & 6-Tool Student Kit** | Built canvas-over-PDF **Edit & Sign PDF** (`/pdf/edit`) + **Exam & Form Squeezer**, **Slide Handout Maker**, **Clean Note Scans**, **Notes to PDF**, **Zip Folder Maker**, and lazy opt-in **Copy Text from Photo**. |
| Prompt Studio (`e826c0e` – `790d1d0`) | **Image to Prompt & Smart Drop Routing** | Added smart file auto-routing on `/` (`smart-router.ts` + `file-handoff.ts`), pixel Visual DNA analyzer (`image-analyzer.ts`), upgraded local captioning from `vit-gpt2` to `onnx-community/Florence-2-base-ft`, improved hue-diverse accent swatches and highlight direction detection, and cohesive multi-target prompt compilation (`prompt-compiler.ts`). |
| Consumer Polish (`a48e74f` – `9a34f31`) | **Zero-Jargon Consumer Flow & Grouped Spaces** | Hid behind-the-scenes processing metrics, download percentages, API key panels, `#HEX` telemetry walls, and developer labels; streamlined Image to Prompt and OCR into direct **Input → Settings → Output** flows; organized all tools by `spaceLabel`; and added single-tap in-workspace pill switchers across category pages. |

---

## 2. Application Blueprint & Architecture

### 2.1 Tech Stack (`package.json`)
- **Framework & Compiler:** `next ^16.5.1` (`cacheComponents: true`, `partialPrefetching: true`, `turbopack`), `react ^19.3.0`, `react-dom ^19.3.0`, `typescript ^5`
- **Styling & Icons:** `tailwindcss ^4`, `@tailwindcss/turbopack ^4`, `lucide-react ^1.55.0`
- **Graphics & Motion:** `three ^0.187.0`, `gsap ^3.15.1`, `lenis ^1.3.30`
- **File, PDF & Vision Processing:** `pdf-lib ^1.17.1`, `pdfjs-dist ^6.5.438`, `jszip ^3.10.2`, `tesseract.js ^7.0.0`, `@huggingface/transformers ^4.3.2`
- **Browser-Only Bundle Guard (`next.config.ts`):** Uses `turbopack.resolveAlias` mapped to `./src/lib/empty-module.ts` for `canvas`, `@napi-rs/canvas`, `onnxruntime-node`, and `sharp` so client bundles never pull Node-only native bindings.

### 2.2 Complete Route Map (`79` Generated Build Routes)

```text
/                                  Unified Smart DropZone, Quick Student Presets, Space Switcher, Workflow Showcase & Tool Directory
├── Image Tools
│   ├── /tools/image-to-prompt     Automatic image captioning + multi-app prompt compiler (ChatGPT / Gemini / Midjourney)
│   ├── /compress/[format]         /compress/jpg, /compress/png, /compress/webp
│   └── /convert/[pair]            15 format conversion routes (JPG/PNG/WebP/SVG/ICO pairs)
├── PDF Tools
│   ├── /pdf/compress              Text-safe structural optimization OR portal KB ceiling target compression
│   ├── /pdf/merge                 Combine PDFs and photos in custom page order
│   ├── /pdf/split                 Visual thumbnail grid or page range extraction & N-page splitting
│   ├── /pdf/organize              Rotate sideways pages, duplicate, insert blank pages, reorder & delete
│   ├── /pdf/edit                  Interactive annotation overlay (Type text, Highlight, Whiteout, Signature/Draw)
│   ├── /pdf/to-image              Export PDF pages as JPG, PNG, or WebP (single or ZIP)
│   └── /tools/image-to-pdf        Convert batch photos/scans into A4 or Letter PDF
├── Student Kit
│   ├── /student/portal-squeezer   Passport photo (<50 KB), Signature (<20 KB shadow cleanup), custom KB & PDF caps
│   ├── /student/slides-handout    2-up / 4-up / 6-up lecture slide N-up imposition with optional study note lines
│   ├── /student/scan-notes        Whiteboard glow & B/W contrast enhancement + rotation + multi-page PDF export
│   ├── /student/markdown-to-pdf   Live formatted study sheet & compact cheat sheet editor with print/PDF export
│   ├── /student/ocr               Screenshot & textbook photo text extraction (.txt / clipboard copy)
│   └── /tools/zip                 In-browser ZIP creator and inspector
└── Knowledge Base & Trust Pages
    ├── /learn & /learn/[slug]     28+ student & technical study guides
    └── /about, /security, /privacy, /terms, /contact, /sitemap.xml, /robots.txt, /manifest.webmanifest
```

---

## 3. Design System, Typography & Graphics Architecture

### 3.1 Color System (`src/lib/theme.ts` & `src/app/globals.css`)
- **Dark Default — Graphite Signal Studio (`[data-theme="dark"]`):**
  - Canvas: `#0C0D10` (`--background`)
  - Tray / Surface: `#14171E` (`--surface`), Raised: `#1A1E27` (`--surface-raised`)
  - Primary Accent (Signal Amber): `#E89B3C` / Hover `#F3B463` / Foreground `#120F0A`
  - Secondary Accent (Hardware Olive): `#97B86E` / Hover `#A9CA82` / Foreground `#0E1409`
  - Bone Ivory Ink Hierarchy (low eye-strain at night): `#F7F4EC` (`--text-primary`), `#A6ABB6` (`--text-secondary`), `#6E7482` (`--text-tertiary`)
  - Semantic Status: Warning `#F3B463`, Danger `#EB6F68`
- **Optional Light Theme — Warm Paper Studio (`[data-theme="light"]`):**
  - Canvas `#F7F3EA`, Surface `#FFFDF9`, Raised `#EFE9DB`
  - Primary `#C8791B`, Secondary `#4E6B2E`, Ink `#181A20` / `#545966` / `#737885`
- **Hydration & Persistence:** Inline pre-paint `<script>` in `src/app/layout.tsx` sets `data-theme` from `localStorage['squeeze-theme']` defaulting to `'dark'` (`DEFAULT_THEME_MODE`) to eliminate theme flash.

### 3.2 Geometry, Surface Elevation & Typography
- **Concentric Surface Nesting:**
  - `.studio-tray` (`--radius-tray: 1.75rem` / `28px`) wraps cards with inset bevel and outer shadow
  - `.studio-card` (`--radius-card: 1.25rem` / `20px`) houses tools, previews, and controls
  - `.studio-tile` (`--radius-inner: 0.75rem` / `12px`) groups compact inner options and presets
- **Interactive Hover Physics:** `.spotlight-card` tracks pointer coordinates (`--mx`, `--my`) for subtle radial amber cursor highlights across directory cards.
- **Self-Hosted Variable Fonts (`src/app/fonts/` loaded via `next/font/local`):**
  - Display: `Space Grotesk` (`--font-space-grotesk`)
  - Body / UI: `Plus Jakarta Sans` (`--font-plus-jakarta-sans`)
  - Code / Numeric badges: `JetBrains Mono` (`--font-jetbrains-mono`)

### 3.3 Custom Brand Vector Graphics & Assets
- **Brand Monogram (`src/components/SqueezeLogo.tsx`, `public/logo.svg`, `public/logo-app.svg`):** The **Caliper Monogram**—twin opposing precision compression brackets surrounding a geometric `"S"` and center alignment dot.
- **Dynamic App Icons (`src/app/`):** `icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`, and `favicon.ico`.

### 3.4 Motion Physics & WebGL Shader Graphics
- **Physics Spine (`src/components/motion/SmoothScrollProvider.tsx`):**
  - Synchronizes `Lenis` (`lerp: 0.085`, `wheelMultiplier: 0.95`) with `gsap.ticker` and `ScrollTrigger.update()`.
  - Maintains a mutable `physicsRef` tracking `scrollY`, `velocity`, normalized pointer (`pointerX`, `pointerY`), drag-active state (`isDraggingFile`), and `prefers-reduced-motion` bypass.
- **Three.js Ambient Fragment Shader (`src/components/motion/AmbientShaderCanvas.tsx` & `LiquidBackground.tsx`):**
  - Zero-SSR dynamic import backed by an instant zero-JS radial CSS atmosphere fallback.
  - Full-screen orthographic quad (`THREE.PlaneGeometry(2, 2)`, capped at `dpr <= 1.5`, `powerPreference: 'low-power'`) driven by uniforms `uTime`, `uResolution`, `uPointer`, `uVelocity`, `uDrag`, and `uTheme`.
  - **Shader Effects:**
    1. Scroll-velocity sinusoidal shear warp (`velWarp`) and subtle breathing drift.
    2. Magnetic lens distortion pulling nearby coordinates toward cursor (`lens`) and boosting glow intensity when dragging files (`uDrag`).
    3. Dual ambient **Signal Amber** (`#E89B3C`) and **Hardware Olive** (`#97B86E`) radial blooms.
    4. Precision drafting dot-grid (`34px` spacing) with radial edge fade and subtle cursor intensification.
    5. Subtle static film grain (`+/- 0.022`) to avoid flat-vector sterility.
- **Tactile Paper Stack Parallax (`src/components/DropZone.tsx`):** Counter-moving layered paper sheet cards (`notes_scan.png` behind `campus_form_photo.webp`) driven by normalized pointer offsets with `prefers-reduced-motion` protection.
- **GPU-Composited Sliding Tabs (`src/components/ui/AnimatedTabs.tsx`):** Measures active tab bounds via `ResizeObserver` and animates a single pill indicator using hardware-friendly `clip-path: inset(...)` transitions (`220ms cubic-bezier(0.23, 1, 0.32, 1)`), paired with keyboard Arrow/Home/End roving support and `.tab-panel-enter` panel transitions.

---

## 4. Core Processing Pipelines & Workflows

```mermaid
flowchart TD
    Drop["User Drops File(s) or Pastes Ctrl+V"] --> Classify{"classifyDroppedBatch()\n(smart-router.ts)"}
    Classify -->|"Images only"| ImgWorker["Web Worker Pool + Canvas\n(conversion.worker.js & engine.ts)"]
    Classify -->|"Single PDF"| PdfRouter["In-Place PDF Quick Router Modal"]
    Classify -->|"2+ PDFs or PDF + Images"| MergeHandoff["IndexedDB Handoff -> /pdf/merge"]
    Classify -->|"ZIP Archive"| ZipHandoff["IndexedDB Handoff -> /tools/zip"]
    ImgWorker --> Queue["ConversionQueue & BatchDock\n(Single Download / JSZip Bundle / Send to Prompt)"]
    PdfRouter --> PdfSuite["Client PDF Suite\n(pdf-lib + /workers/pdf.worker.min.mjs)"]
```

### 4.1 Smart File Routing & Cross-Tool Handoff
- **`src/lib/workspace/smart-router.ts` (`classifyDroppedBatch`):** Automatically distinguishes single PDFs, multi-PDF or mixed PDF+image merges, ZIP archives, and image batches.
- **`src/lib/workspace/file-handoff.ts` & `useWorkspaceHandoff.ts`:** Persists binary `File` payloads cleanly across client navigation in IndexedDB (`squeeze_workspace_handoff`) with automatic memory fallback when IndexedDB is restricted.

### 4.2 Universal Image Pipeline
- **Engine Coordinator (`src/lib/engine.ts`) & Worker (`public/workers/conversion.worker.js`):**
  - Runs image decoding (`createImageBitmap`), resampling, format encoding (`JPG`, `PNG`, `WebP`, `ICO`, `SVG`), and cleanup inside Web Workers with hardware-capped pool concurrency.
  - **SVG Rasterizer:** Bridges the browser restriction where Web Workers cannot decode SVG blobs by parsing XML `width`/`height`/`viewBox` on the main thread, upscaling SVG sources to at least `512px` for crisp ICO mipmaps, drawing onto `<canvas>`, and handing pixel PNG buffers to the worker.
  - **Multi-Size ICO Builder (`src/lib/ico.ts` & worker `buildIco`):** Packs compliant binary Windows/browser `.ico` headers and `32-bpp` mipmap frames (`16px` – `256px`).
  - **Vector Tracer (`src/lib/svg-tracer.ts`):** Converts raster logos/sketches into clean SVGs.
  - **Perceptual Quality Safety (`src/lib/ssim.ts`):** Uses `8x8` luminance structural similarity checks internally during compression to prevent over-degraded outputs, while keeping final UI status clean for students (`% smaller` / `Ready`).

### 4.3 Browser PDF Suite (`src/lib/pdf/`)
All PDF manipulation avoids server uploads by pairing structural rewriting (`pdf-lib`) with local page rasterization (`pdfjs-dist` using self-hosted `public/workers/pdf.worker.min.mjs`):
1. **Page Range & Validation (`page-ranges.ts`):** Parses ranges (`1, 3-5, 8`), normalizes swapped ranges cleanly, rejects out-of-bounds syntax, chunks `splitEveryN`, and computes aligned A4/Letter image placement rects (`computeImagePagePlacement`).
2. **Core Operations (`pdf-core.ts`):** `extractPdfPages`, `splitPdfIntoGroups`, `rebuildPdfWithPageOps` (rotate `0/90/180/270`, duplicate, reorder, insert blank pages, delete), and mixed `mergeInputsToPdf` (PDFs + JPG/PNG).
3. **Thumbnail & Page Renderer (`pdf-render.ts`):** Renders crisp white-backed canvas thumbnails (`scale: 0.35`) and high-res exports (`JPG`/`PNG`/`WebP`) via `pdf.worker.min.mjs`.
4. **Two-Mode PDF Compression (`pdf-compress.ts`):**
   - *Text-Safe Mode:* Strips optional author metadata and re-saves with `useObjectStreams: true`.
   - *Target Size Mode (`200 KB` – `2 MB`):* Iteratively searches render DPI & JPEG compression ratios to fit strict assignment/scholarship portal ceilings.
5. **Interactive PDF Editor (`pdf-edit.ts` & `EditPdfClient.tsx`):** Maps top-left DOM annotation boxes to bottom-up PDF coordinates (`mapTopLeftRectToPdf`), committing typed text, translucent highlights, opaque whiteouts, and freehand signature ink strokes (`commitPdfAnnotations`) directly into downloadable PDF bytes.

### 4.4 Student Kit Pipelines (`src/lib/student/` & `src/lib/pdf/pdf-impose.ts`)
- **Exam & Form Squeezer (`portal-image.ts` & `PortalSqueezerClient.tsx`):** Iteratively scales and encodes Passport photos (`413x531`, `< 50 KB`), Exam Signatures (`320x120`, `< 20 KB` with adaptive paper-background threshold whitening), custom KB image caps, and strict PDF KB ceilings.
- **Slide Handout Imposition (`pdf-impose.ts` & `SlidesHandoutClient.tsx`):** Places `2`, `4`, or `6` lecture slides per printable sheet (`computeNUpSheetSpec`, `createSlideHandoutPdf`), with optional blank ruled lines beside or below slides for handwritten study notes.
- **Clean Note Scans (`scan-filters.ts` & `ScanNotesClient.tsx`):** Canvas pixel filter removing gray shadows from whiteboard/notebook photos (`whiteboard` mode preserves marker ink hues while lifting neutral board grays to white; `bw-notes` enforces crisp high-contrast black-on-white), plus rotation and multi-photo PDF export.
- **Notes to PDF (`markdown-parser.ts` & `NotesToPdfClient.tsx`):** Zero-dependency HTML-escaped note renderer supporting headings, bold/italic, inline code/formulas, checklists (`[x]`/`[ ]`), blockquotes, lists, and `Clean Study Sheet` vs. `Compact Cheat Sheet` print stylesheets.
- **Copy Text from Photo (`OcrClient.tsx`):** Automatically invokes lazy `tesseract.js` (`eng`) worker upon image selection, masking internal model setup cleanly behind a calm spinner before presenting editable text, clipboard copy, and `.txt` export.
- **Zip Folder Maker (`ZipToolClient.tsx`):** Client-side archive creation (`jszip`) and in-browser ZIP file inspection without external uploads.

### 4.5 Image-to-Prompt Pipeline (`src/lib/prompt/` & `ImageToPromptClient.tsx`)
1. **Pixel Visual Analysis (`image-analyzer.ts`):** Samples uploaded images on an offscreen `64x64` canvas to compute closest standard aspect ratio (`16:9`, `4:5`, `1:1`, etc.), composition hints, directional lighting & temperature (`upper-left` vs. warm/cool balance weighted toward luminous regions), and a hue-diverse color palette preventing large backgrounds from drowning warm/cool accents.
2. **On-Device Detailed Vision (`local-vision.ts`):** Runs `onnx-community/Florence-2-base-ft` (`<MORE_DETAILED_CAPTION>`) locally in WebGPU (`fp16`/`q4`) or WASM (`q8`/`q4`) fallback via `@huggingface/transformers`, executing concurrently with pixel analysis as soon as an image is dropped or pasted (`Ctrl+V`) while showing a simple `"Creating your prompt..."` shimmer.
3. **Optional Text Capture:** Toggling `"Include text in image"` lazily extracts printed lettering cleanly when needed.
4. **Target-Specific Compiler (`prompt-compiler.ts`):** Outputs tailored prompts for **ChatGPT** (cohesive paragraphs), **Gemini**, and **Midjourney** (keyword stack + `--ar` / `--style raw` / `--no` parameters), incorporating user `Style` (`Auto`, `Photo`, `Illustration`, `Poster / Design`, `Portrait`, `Product`, `Building`), length (`Short`, `Balanced`, `Detailed`), original color matching, and background cleanup.

---

## 5. Navigation, UX Grouping & Feature Spaces

To keep navigation fast across nearly 30 tools without bouncing back to the homepage:
- **Unified Space Registry (`src/lib/tools-registry.ts`):** Every tool belongs to a category (`PDF Tools`, `Student Kit`, `Image Tools`) and a plain-English sub-space (`spaceLabel` + `groupToolsBySpace()`):
  - **PDF Tools:** *Edit & Organize* (`Compress PDF`, `Merge PDFs`, `Split PDF`, `Reorder & Rotate`, `Edit & Sign PDF`) · *Convert PDF* (`PDF to Images`, `Images to PDF`)
  - **Student Kit:** *Exams & Scans* (`Exam & Form Squeezer`, `Clean Note Scans`, `Copy Text from Photo`) · *Slides, Notes & Folders* (`Slide Handout Maker`, `Notes to PDF`, `Zip Folder Maker`)
  - **Image Tools:** *Shrink & Create* (`Image to Prompt`, `Shrink JPG`, `Shrink PNG`, `Shrink WebP`) · *Change Format* (`15` format swap pages)
- **Three-Layer Quick Switching:**
  1. **Floating Glass Navbar (`Navbar.tsx`):** Categorized dropdown popovers grouped by `spaceLabel`, active route highlighting via `usePathname()`, mobile drawer, theme toggle, and `Ctrl/Cmd+K` **Quick Find Tool** (`CommandPaletteModal.tsx`).
  2. **In-Workspace Quick Switcher (`ToolPageShell.tsx`):** Horizontal scrollable pill strip positioned directly below page breadcrumbs across PDF Tools, Student Kit, and Image to Prompt, highlighting the active page cleanly.
  3. **Categorized Directory & Search (`ToolDirectory.tsx`):** Live instant filter across tool titles, descriptions, spaces, and keywords paired with smooth `AnimatedTabs` category switching.

---

## 6. Verification & Build Profile (Latest Run on `9a34f31`)

- **Automated Unit Tests (`npx tsx --test`):** **21 / 21 passing** across:
  - `src/lib/pdf/page-ranges.test.ts`
  - `src/lib/pdf/pdf-core.test.ts`
  - `src/lib/pdf/pdf-phase4b.test.ts`
  - `src/lib/prompt/image-prompt.test.ts`
  - `src/lib/student/markdown-parser.test.ts`
  - `src/lib/workspace/smart-router.test.ts`
- **Linter (`npm run lint`):** Exited `0` (zero errors, zero warnings).
- **Production Build (`npm run build`):** Compiled in `8.7s`, TypeScript verified cleanly in `29.7s`, and generated all `79 / 79` static/partial-prerendered routes plus dynamic `/sitemap.xml`.
