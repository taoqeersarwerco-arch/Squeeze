'use client';

import { fitDimensionsToCanvasArea, getMaxCanvasArea } from './canvas-limits';
import { isHeicContainer, isHeifLike } from './detect-heic';
import { canDecodeHeifNatively } from './heic-support';

export interface NormalizedImageResult {
  file: File;
  wasHeifDecoded: boolean;
  scaledNotice?: string;
}

async function bitmapToPngFile(
  bitmap: ImageBitmap,
  originalName: string,
  maxArea: number
): Promise<{ file: File; scaledNotice?: string }> {
  const fitted = fitDimensionsToCanvasArea(bitmap.width, bitmap.height, maxArea);
  const canvas = document.createElement('canvas');
  canvas.width = fitted.width;
  canvas.height = fitted.height;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize image canvas in this browser.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, fitted.width, fitted.height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    );
    if (!pngBlob) {
      throw new Error('Could not finish unpacking this image.');
    }

    const baseName = originalName.replace(/\.[^.]+$/, '') || 'photo';
    const outFile = new File([pngBlob], `${baseName}.png`, { type: 'image/png' });
    const scaledNotice = fitted.scaled
      ? `Scaled to ${fitted.width} × ${fitted.height} — the largest this browser can handle.`
      : undefined;
    return { file: outFile, scaledNotice };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Normalizes HEIC / HEIF / AVIF uploads cleanly across all browsers.
 * - Safari decodes HEIC natively (zero WASM payload downloaded).
 * - Non-Safari browsers lazy-load `heic-to/csp` (no unsafe-eval, bundled WASM) on first HEIC file.
 * - Corrupt or truncated HEIC throws a readable user error instead of failing silently.
 */
export async function normalizeImageInputFile(
  file: File,
  options?: { onStatus?: (msg: string) => void }
): Promise<NormalizedImageResult> {
  const nameLower = file.name.toLowerCase();
  const typeLower = file.type.toLowerCase();
  const heifMagic = await isHeifLike(file);
  const heicExtOrMime =
    typeLower.includes('heic') ||
    typeLower.includes('heif') ||
    nameLower.endsWith('.heic') ||
    nameLower.endsWith('.heif');
  const isHeic = (await isHeicContainer(file)) || heicExtOrMime;

  if (!heifMagic && !heicExtOrMime) {
    return { file, wasHeifDecoded: false };
  }

  // First try native browser decoding (works natively for AVIF everywhere and for HEIC on Safari)
  const nativeLikely = !isHeic || (await canDecodeHeifNatively(isHeic ? file : undefined));
  if (nativeLikely) {
    try {
      const bmp = await createImageBitmap(file);
      const maxArea = await getMaxCanvasArea();
      const fitted = fitDimensionsToCanvasArea(bmp.width, bmp.height, maxArea);
      if (!isHeic && !fitted.scaled) {
        bmp.close();
        return { file, wasHeifDecoded: false };
      }
      try {
        const converted = await bitmapToPngFile(bmp, file.name, maxArea);
        return {
          file: converted.file,
          wasHeifDecoded: isHeic,
          scaledNotice: converted.scaledNotice,
        };
      } finally {
        bmp.close();
      }
    } catch {
      // If an alleged .heic or truncated file failed native decode, fall through to WASM only if not truncated
      if (!isHeic) {
        throw new Error(
          "This image couldn't be opened — it may be corrupted or an unsupported format."
        );
      }
    }
  }

  // Non-Safari HEIC/HEIF -> lazy-load CSP-safe WASM decoder once
  options?.onStatus?.('iPhone photo detected — unpacking it (one-time, a few seconds).');
  let bmp: ImageBitmap | null = null;
  try {
    const { heicTo } = await import('heic-to/csp');
    const maxArea = await getMaxCanvasArea();
    bmp = await heicTo({ blob: file, type: 'bitmap' });
    const converted = await bitmapToPngFile(bmp, file.name, maxArea);
    return {
      file: converted.file,
      wasHeifDecoded: true,
      scaledNotice: converted.scaledNotice,
    };
  } catch {
    throw new Error(
      "This iPhone photo (HEIC) couldn't be opened — the file may be damaged or incomplete."
    );
  } finally {
    bmp?.close();
  }
}

/**
 * Decodes any File (including HEIC/HEIF/AVIF) directly into an ImageBitmap bounded by canvas limits.
 * Caller MUST call `bitmap.close()` in a `finally` block.
 */
export async function decodeNormalizedBitmap(
  file: File,
  options?: { maxEdge?: number; onStatus?: (msg: string) => void }
): Promise<{ bitmap: ImageBitmap; scaledNotice?: string }> {
  const norm = await normalizeImageInputFile(file, { onStatus: options?.onStatus });
  const maxArea = await getMaxCanvasArea();

  let rawBmp: ImageBitmap | null = null;
  try {
    try {
      rawBmp = await createImageBitmap(norm.file, { imageOrientation: 'from-image' });
    } catch {
      rawBmp = await createImageBitmap(norm.file);
    }
    let targetW = rawBmp.width;
    let targetH = rawBmp.height;

    if (options?.maxEdge && options.maxEdge > 0 && Math.max(targetW, targetH) > options.maxEdge) {
      const k = options.maxEdge / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * k));
      targetH = Math.max(1, Math.round(targetH * k));
    }

    const fitted = fitDimensionsToCanvasArea(targetW, targetH, maxArea);
    if (fitted.width === rawBmp.width && fitted.height === rawBmp.height) {
      const resultBmp = rawBmp;
      rawBmp = null; // transfer ownership
      return { bitmap: resultBmp, scaledNotice: norm.scaledNotice };
    }

    // Re-decode/downsample cleanly during decode when supported
    let resized: ImageBitmap;
    try {
      resized = await createImageBitmap(norm.file, {
        imageOrientation: 'from-image',
        resizeWidth: fitted.width,
        resizeHeight: fitted.height,
        resizeQuality: 'high',
      });
    } catch {
      resized = await createImageBitmap(norm.file, {
        resizeWidth: fitted.width,
        resizeHeight: fitted.height,
        resizeQuality: 'high',
      });
    }
    return {
      bitmap: resized,
      scaledNotice:
        norm.scaledNotice ??
        (fitted.scaled
          ? `Scaled to ${fitted.width} × ${fitted.height} — the largest this browser can handle.`
          : undefined),
    };
  } finally {
    rawBmp?.close();
  }
}
