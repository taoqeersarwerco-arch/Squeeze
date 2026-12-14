import { SOFT_WARN_PDF_PAGES } from '../image/canvas-limits';
import { fitDimensionsToCanvasArea, getMaxCanvasArea } from '../image/canvas-limits';
import { imagesToPdf } from './pdf-core';

export type PdfPreflight =
  | {
      kind: 'ok';
      pageCount: number;
      bytes: Uint8Array;
      hasDigitalSignatures: boolean;
      hadOwnerRestrictionsDropped: boolean;
    }
  | {
      kind: 'encrypted';
      needsPassword: true;
      bytes: Uint8Array;
      hasDigitalSignatures: boolean;
    }
  | {
      kind: 'corrupt';
      reason: string;
    }
  | {
      kind: 'too-large';
      pageCount: number;
      sizeBytes: number;
      bytes: Uint8Array;
      hasDigitalSignatures: boolean;
      hadOwnerRestrictionsDropped: boolean;
    };

export function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 16) return false;
  const limit = Math.min(1024, bytes.byteLength - 4);
  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}

function rawContainsSigFlags(bytes: Uint8Array): boolean {
  const snippet = new TextDecoder('latin1').decode(bytes);
  return snippet.includes('/SigFlags');
}

async function getPdfJsRuntime() {
  if (typeof window === 'undefined') {
    const legacySpec = ['pdfjs-dist', 'legacy', 'build', 'pdf.mjs'].join('/');
    const pdfjs = await import(/* webpackIgnore: true */ legacySpec);
    return pdfjs;
  }
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';
  return pdfjs;
}

/**
 * Classifies a PDF File/Uint8Array before running any tool operation:
 * ok / owner-password (unencrypted user access) / user-password encrypted / corrupt / too-large,
 * plus detects /AcroForm /SigFlags digital signatures.
 */
export async function preflightPdfBytes(
  rawInput: ArrayBuffer | Uint8Array,
  options?: { softPageLimit?: number }
): Promise<PdfPreflight> {
  const bytes = rawInput instanceof Uint8Array ? rawInput : new Uint8Array(rawInput);

  if (!hasPdfMagicHeader(bytes)) {
    return {
      kind: 'corrupt',
      reason: "This file isn't a PDF, or it's damaged.",
    };
  }

  const softLimit = options?.softPageLimit ?? SOFT_WARN_PDF_PAGES;
  const { PDFDocument, PDFDict, PDFName } = await import('pdf-lib');

  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const pageCount = doc.getPageCount();
    if (pageCount <= 0) {
      return { kind: 'corrupt', reason: 'This PDF has no readable pages.' };
    }

    let hasDigitalSignatures = rawContainsSigFlags(bytes);
    try {
      const acroForm = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
      if (acroForm?.has(PDFName.of('SigFlags'))) {
        hasDigitalSignatures = true;
      }
    } catch {
      // Fallback to raw detection
    }

    if (pageCount > softLimit) {
      return {
        kind: 'too-large',
        pageCount,
        sizeBytes: bytes.byteLength,
        bytes,
        hasDigitalSignatures,
        hadOwnerRestrictionsDropped: false,
      };
    }

    return {
      kind: 'ok',
      pageCount,
      bytes,
      hasDigitalSignatures,
      hadOwnerRestrictionsDropped: false,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const errName = err instanceof Error ? err.name : '';
    const looksEncrypted =
      errName === 'EncryptedPDFError' || /encrypt/i.test(msg) || /password/i.test(msg);

    if (!looksEncrypted) {
      return {
        kind: 'corrupt',
        reason: "This file isn't a PDF, or it's damaged.",
      };
    }

    // Encrypted: determine if it is owner-password-only (empty user password) or needs a user password
    const hasSig = rawContainsSigFlags(bytes);
    try {
      const pdfjs = await getPdfJsRuntime();
      const task = pdfjs.getDocument({
        data: new Uint8Array(bytes),
        password: '',
        ...(typeof window === 'undefined' ? { verbosity: 0 } : {}),
      });
      const pdfDoc = await task.promise;
      const pageCount = pdfDoc.numPages;
      await pdfDoc.cleanup(false);
      await task.destroy();

      if (pageCount > softLimit) {
        return {
          kind: 'too-large',
          pageCount,
          sizeBytes: bytes.byteLength,
          bytes,
          hasDigitalSignatures: hasSig,
          hadOwnerRestrictionsDropped: true,
        };
      }

      return {
        kind: 'ok',
        pageCount,
        bytes,
        hasDigitalSignatures: hasSig,
        hadOwnerRestrictionsDropped: true,
      };
    } catch (pdfJsErr) {
      const pName = pdfJsErr instanceof Error ? pdfJsErr.name : '';
      const pMsg = pdfJsErr instanceof Error ? pdfJsErr.message : '';
      if (pName === 'PasswordException' || /password/i.test(pMsg)) {
        return {
          kind: 'encrypted',
          needsPassword: true,
          bytes,
          hasDigitalSignatures: hasSig,
        };
      }
      // Fallback: if pdf-lib ignoreEncryption loads metadata cleanly in environments without worker
      try {
        const relaxed = await PDFDocument.load(bytes, { ignoreEncryption: true });
        return {
          kind: 'encrypted',
          needsPassword: true,
          bytes,
          hasDigitalSignatures: hasSig || relaxed.getPageCount() < 0,
        };
      } catch {
        return {
          kind: 'corrupt',
          reason: "This file isn't a PDF, or it's damaged.",
        };
      }
    }
  }
}

export async function preflightPdf(
  file: File,
  options?: { softPageLimit?: number }
): Promise<PdfPreflight> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return preflightPdfBytes(bytes, options);
}

/**
 * Unlocks a password-protected or owner-restricted PDF client-side via pdfjs-dist,
 * rasterizes each page sequentially under canvas ceilings, and rebuilds a clean unlocked PDF via pdf-lib.
 */
export async function unlockPdfWithPassword(
  sourceBytes: Uint8Array,
  password: string,
  options?: {
    scale?: number;
    signal?: AbortSignal;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfjs = await getPdfJsRuntime();
  const task = pdfjs.getDocument({
    data: new Uint8Array(sourceBytes),
    password,
    ...(typeof window === 'undefined' ? { verbosity: 0 } : {}),
  });

  const doc = await task.promise;
  const pageCount = doc.numPages;
  const scale = options?.scale ?? 1.8;
  const maxArea = await getMaxCanvasArea();
  const pageImages: { bytes: Uint8Array; isPng: boolean; width: number; height: number }[] = [];

  try {
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      if (options?.signal?.aborted) {
        throw new DOMException('Cancelled', 'AbortError');
      }
      const page = await doc.getPage(pageNum);
      const canvas = document.createElement('canvas');
      try {
        const baseViewport = page.getViewport({ scale });
        const fitted = fitDimensionsToCanvasArea(
          baseViewport.width,
          baseViewport.height,
          maxArea
        );
        const viewport = fitted.scaled
          ? page.getViewport({ scale: scale * fitted.scaleFactor })
          : baseViewport;

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) throw new Error('Could not initialize canvas to unlock PDF.');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const jpgBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', 0.9)
        );
        if (!jpgBlob) throw new Error(`Could not unlock page ${pageNum}.`);

        pageImages.push({
          bytes: new Uint8Array(await jpgBlob.arrayBuffer()),
          isPng: false,
          width: Math.max(72, Math.round(viewport.width / scale)),
          height: Math.max(72, Math.round(viewport.height / scale)),
        });
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
      options?.onProgress?.(pageNum, pageCount);
    }
  } finally {
    await doc.cleanup(false);
    await task.destroy();
  }

  const rebuilt = await imagesToPdf(pageImages, 'fit', 0);
  return { bytes: rebuilt, pageCount };
}
