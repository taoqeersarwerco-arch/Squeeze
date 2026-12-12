'use client';

import { imagesToPdf, structurallyOptimizePdf } from './pdf-core';
import { renderPdfPagesToBlobs } from './pdf-render';

export type PdfCompressionMode = 'balanced' | 'portal';

export interface PdfCompressOptions {
  mode: PdfCompressionMode;
  targetKb?: number; // used in 'portal' mode (e.g. 200, 500, 1024, 2048)
  stripMetadata?: boolean;
  onProgress?: (label: string) => void;
}

export interface PdfCompressResult {
  bytes: Uint8Array;
  originalBytes: number;
  compressedBytes: number;
  usedRasterCompression: boolean;
  hitTarget: boolean;
}

/**
 * Compresses a PDF in two clean tiers:
 * 1) Balanced (Text-Safe): rebuilds object streams & clears hidden tags with zero rasterization.
 * 2) Portal Squeeze: if structural cleanup is still above targetKb, re-encodes pages at calibrated DPI/quality.
 */
export async function compressPdf(
  sourceBytes: Uint8Array,
  options: PdfCompressOptions
): Promise<PdfCompressResult> {
  const originalBytes = sourceBytes.byteLength;
  options.onProgress?.('Cleaning file structure...');

  const optimized = await structurallyOptimizePdf(
    sourceBytes,
    options.stripMetadata ?? true
  );

  // Use whichever is smaller between original & structural pass when staying text-safe
  const bestStructural =
    optimized.byteLength <= originalBytes ? optimized : sourceBytes;

  if (options.mode === 'balanced') {
    return {
      bytes: bestStructural,
      originalBytes,
      compressedBytes: bestStructural.byteLength,
      usedRasterCompression: false,
      hitTarget: true,
    };
  }

  const targetBytes = (options.targetKb ?? 1024) * 1024;
  if (bestStructural.byteLength <= targetBytes) {
    return {
      bytes: bestStructural,
      originalBytes,
      compressedBytes: bestStructural.byteLength,
      usedRasterCompression: false,
      hitTarget: true,
    };
  }

  // Iterative DPI + JPEG quality pass to meet strict portal KB caps cleanly
  const attempts: { scale: number; quality: number; label: string }[] = [
    { scale: 1.5, quality: 0.78, label: 'Shrinking page images cleanly (pass 1)...' },
    { scale: 1.2, quality: 0.65, label: 'Adjusting clarity to fit limit (pass 2)...' },
    { scale: 0.95, quality: 0.52, label: 'Applying maximum portal squeeze (pass 3)...' },
  ];

  let smallestSoFar = bestStructural;

  for (const pass of attempts) {
    options.onProgress?.(pass.label);
    const rendered = await renderPdfPagesToBlobs(sourceBytes, 'jpg', {
      scale: pass.scale,
      quality: pass.quality,
    });

    const imageEntries = await Promise.all(
      rendered.map(async (page) => ({
        bytes: new Uint8Array(await page.blob.arrayBuffer()),
        isPng: false,
        width: Math.round(page.width / pass.scale),
        height: Math.round(page.height / pass.scale),
      }))
    );

    const rebuilt = await imagesToPdf(imageEntries, 'fit', 0);
    if (rebuilt.byteLength < smallestSoFar.byteLength) {
      smallestSoFar = rebuilt;
    }

    if (smallestSoFar.byteLength <= targetBytes) {
      return {
        bytes: smallestSoFar,
        originalBytes,
        compressedBytes: smallestSoFar.byteLength,
        usedRasterCompression: smallestSoFar !== bestStructural,
        hitTarget: true,
      };
    }
  }

  return {
    bytes: smallestSoFar,
    originalBytes,
    compressedBytes: smallestSoFar.byteLength,
    usedRasterCompression: smallestSoFar !== bestStructural,
    hitTarget: smallestSoFar.byteLength <= targetBytes,
  };
}
