'use client';

export interface RenderedPageThumbnail {
  pageNumber: number;
  width: number;
  height: number;
  dataUrl: string;
}

export interface RenderedPageImage {
  pageNumber: number;
  blob: Blob;
  width: number;
  height: number;
}

async function getPdfJs() {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';
  return pdfjs;
}

export async function renderPdfThumbnails(
  bytes: ArrayBuffer | Uint8Array,
  options?: {
    scale?: number;
    maxPages?: number;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<RenderedPageThumbnail[]> {
  const pdfjs = await getPdfJs();
  const dataCopy = new Uint8Array(bytes instanceof ArrayBuffer ? bytes.slice(0) : bytes);
  const loadingTask = pdfjs.getDocument({ data: dataCopy });
  const doc = await loadingTask.promise;

  const scale = options?.scale ?? 0.35;
  const totalPages = doc.numPages;
  const limit = options?.maxPages ? Math.min(totalPages, options.maxPages) : totalPages;
  const results: RenderedPageThumbnail[] = [];

  try {
    for (let pageNum = 1; pageNum <= limit; pageNum++) {
      const page = await doc.getPage(pageNum);
      try {
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) {
          throw new Error('Could not initialize canvas for PDF thumbnail.');
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        }).promise;

        results.push({
          pageNumber: pageNum,
          width: Math.floor(viewport.width / scale),
          height: Math.floor(viewport.height / scale),
          dataUrl: canvas.toDataURL('image/jpeg', 0.78),
        });
      } finally {
        page.cleanup();
      }

      options?.onProgress?.(pageNum, limit);
    }
  } finally {
    await doc.cleanup(false);
    await loadingTask.destroy();
  }

  return results;
}

export async function renderPdfPagesToBlobs(
  bytes: ArrayBuffer | Uint8Array,
  format: 'jpg' | 'png' | 'webp',
  options?: {
    scale?: number;
    quality?: number;
    pages?: number[];
    onProgress?: (done: number, total: number) => void;
  }
): Promise<RenderedPageImage[]> {
  const pdfjs = await getPdfJs();
  const dataCopy = new Uint8Array(bytes instanceof ArrayBuffer ? bytes.slice(0) : bytes);
  const loadingTask = pdfjs.getDocument({ data: dataCopy });
  const doc = await loadingTask.promise;

  const scale = options?.scale ?? 2.0;
  const quality = options?.quality ?? 0.9;
  const mime =
    format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';

  const targetPages =
    options?.pages && options.pages.length > 0
      ? options.pages.filter((p) => p >= 1 && p <= doc.numPages)
      : Array.from({ length: doc.numPages }, (_, idx) => idx + 1);

  const output: RenderedPageImage[] = [];

  try {
    for (let i = 0; i < targetPages.length; i++) {
      const pageNum = targetPages[i];
      const page = await doc.getPage(pageNum);
      try {
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) {
          throw new Error('Could not initialize canvas for PDF rendering.');
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        }).promise;

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, mime, quality)
        );
        if (!blob) {
          throw new Error(`Failed to render page ${pageNum}.`);
        }

        output.push({
          pageNumber: pageNum,
          blob,
          width: canvas.width,
          height: canvas.height,
        });
      } finally {
        page.cleanup();
      }

      options?.onProgress?.(i + 1, targetPages.length);
    }
  } finally {
    await doc.cleanup(false);
    await loadingTask.destroy();
  }

  return output;
}
