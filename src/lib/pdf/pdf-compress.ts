'use client';

import {
  DPI_LADDER,
  boundedSizeTargetSearch,
  type SizeTargetResult,
} from '../size-target';
import { imagesToPdf, structurallyOptimizePdf } from './pdf-core';
import { renderPdfPagesToBlobs } from './pdf-render';
import { beginWorkerJob } from '../perf/motion-budget';

export type PdfCompressionMode = 'balanced' | 'portal';

export interface PdfCompressOptions {
  mode: PdfCompressionMode;
  targetKb?: number; // used in 'portal' mode (e.g. 200, 500, 1024, 2048)
  stripMetadata?: boolean;
  signal?: AbortSignal;
  onProgress?: (label: string) => void;
}

export interface PdfCompressResult {
  bytes: Uint8Array;
  originalBytes: number;
  compressedBytes: number;
  usedRasterCompression: boolean;
  hitTarget: boolean;
  targetResult?: SizeTargetResult<Uint8Array>;
}

/**
 * Compresses a PDF in two clean tiers:
 * 1) Balanced (Text-Safe): rebuilds object streams & clears hidden tags with zero rasterization.
 * 2) Portal Squeeze: if structural cleanup exceeds targetKb, runs a bounded quality bisection
 *    nested inside a finite DPI ladder with AbortSignal support and sequential canvas disposal.
 */
export async function compressPdf(
  sourceBytes: Uint8Array,
  options: PdfCompressOptions
): Promise<PdfCompressResult> {
  if (options.signal?.aborted) {
    throw new DOMException('Cancelled', 'AbortError');
  }

  const endJob = beginWorkerJob();
  try {
  const originalBytes = sourceBytes.byteLength;
  options.onProgress?.('Cleaning file structure...');

  const optimized = await structurallyOptimizePdf(
    sourceBytes,
    options.stripMetadata ?? true
  );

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

  const targetKb = options.targetKb ?? 1024;
  const targetBytes = Math.max(20 * 1024, targetKb * 1024);
  if (bestStructural.byteLength <= targetBytes) {
    return {
      bytes: bestStructural,
      originalBytes,
      compressedBytes: bestStructural.byteLength,
      usedRasterCompression: false,
      hitTarget: true,
    };
  }

  const searchRes = await boundedSizeTargetSearch<Uint8Array>({
    targetBytes,
    signal: options.signal,
    dpiLadder: DPI_LADDER,
    impossibleSuggestion: `${targetKb} KB can't be reached while keeping all pages readable. Use Split PDF to remove extra pages first, or choose a higher size limit.`,
    onProgress: ({ dpi, iteration, maxIterations }) => {
      options.onProgress?.(`Fitting under ${targetKb} KB (${dpi} DPI · step ${iteration}/${maxIterations})...`);
    },
    encode: async (dpi, quality) => {
      // Standard PDF point density is 72 DPI
      const scale = Math.max(0.75, Math.min(2.0, dpi / 96));
      const rendered = await renderPdfPagesToBlobs(sourceBytes, 'jpg', {
        scale,
        quality,
        signal: options.signal,
      });

      const imageEntries: { bytes: Uint8Array; isPng: boolean; width: number; height: number }[] = [];
      for (const page of rendered) {
        if (options.signal?.aborted) {
          throw new DOMException('Cancelled', 'AbortError');
        }
        imageEntries.push({
          bytes: new Uint8Array(await page.blob.arrayBuffer()),
          isPng: false,
          width: Math.max(72, Math.round(page.width / scale)),
          height: Math.max(72, Math.round(page.height / scale)),
        });
      }

      const rebuilt = await imagesToPdf(imageEntries, 'fit', 0);
      return { payload: rebuilt, bytes: rebuilt.byteLength };
    },
  });

  const bestRaster = searchRes.payload;
  const chosen =
    bestRaster.byteLength < bestStructural.byteLength ? bestRaster : bestStructural;

  return {
    bytes: chosen,
    originalBytes,
    compressedBytes: chosen.byteLength,
    usedRasterCompression: chosen === bestRaster,
    hitTarget: chosen.byteLength <= targetBytes,
    targetResult: searchRes,
  };
  } finally {
    endJob();
  }
}
