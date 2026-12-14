'use client';

import { fitDimensionsToCanvasArea, getMaxCanvasArea } from '../image/canvas-limits';
import { decodeNormalizedBitmap } from '../image/heic-decode';
import { computeSsim, extractLuma } from '../ssim';
import {
  DPI_LADDER,
  boundedSizeTargetSearch,
  type SizeTargetResult,
} from '../size-target';

export interface PortalImagePresetSpec {
  id: 'passport' | 'signature' | 'photo-100kb' | 'custom';
  label: string;
  targetKb: number;
  targetWidth?: number;
  targetHeight?: number;
  boostSignatureContrast?: boolean;
}

export const PORTAL_IMAGE_PRESETS: PortalImagePresetSpec[] = [
  {
    id: 'passport',
    label: 'Passport Photo (< 50 KB)',
    targetKb: 50,
    targetWidth: 413,
    targetHeight: 531,
  },
  {
    id: 'signature',
    label: 'Exam Signature (< 20 KB)',
    targetKb: 20,
    targetWidth: 320,
    targetHeight: 120,
    boostSignatureContrast: true,
  },
  {
    id: 'photo-100kb',
    label: 'Portal Photo (< 100 KB)',
    targetKb: 100,
    targetWidth: 900,
  },
  {
    id: 'custom',
    label: 'Custom KB Limit',
    targetKb: 80,
  },
];

function drawToSizedCanvas(
  bitmap: ImageBitmap,
  targetW: number,
  targetH: number,
  cropMode: 'cover' | 'contain',
  boostInk: boolean,
  verticalBias: number = 0
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetW));
  canvas.height = Math.max(1, Math.round(targetH));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Could not initialize image canvas.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (cropMode === 'cover') {
    const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
    const drawW = bitmap.width * scale;
    const drawH = bitmap.height * scale;
    const dx = (canvas.width - drawW) / 2;
    const maxShiftY = Math.max(0, (drawH - canvas.height) / 2);
    const clampedBias = Math.max(-1, Math.min(1, verticalBias));
    const dy = (canvas.height - drawH) / 2 + clampedBias * maxShiftY;
    ctx.drawImage(bitmap, dx, dy, drawW, drawH);
  } else {
    const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height);
    const drawW = bitmap.width * scale;
    const drawH = bitmap.height * scale;
    const dx = (canvas.width - drawW) / 2;
    const dy = (canvas.height - drawH) / 2;
    ctx.drawImage(bitmap, dx, dy, drawW, drawH);
  }

  if (boostInk) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (lum > 185) {
        d[i] = 255;
        d[i + 1] = 255;
        d[i + 2] = 255;
      } else {
        const dark = Math.max(0, Math.round((lum - 25) * 0.85));
        d[i] = dark;
        d[i + 1] = dark;
        d[i + 2] = dark;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

async function encodeJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality)
  );
  if (!blob) throw new Error('Could not encode JPEG file.');
  return blob;
}

/**
 * Squeezes any uploaded photo cleanly under targetKb using formally bounded bisection over quality
 * nested inside a bounded DPI/scale ladder, with AbortSignal support and discriminated output states.
 */
export async function squeezeImageUnderKb(
  file: File,
  options: {
    targetKb: number;
    targetWidth?: number;
    targetHeight?: number;
    cropMode?: 'cover' | 'contain';
    boostSignatureContrast?: boolean;
    verticalBias?: number;
    signal?: AbortSignal;
    onStatus?: (msg: string) => void;
  }
): Promise<{
  result: SizeTargetResult<Blob>;
  blob: Blob;
  width: number;
  height: number;
  hitTarget: boolean;
  ssim?: number;
  sharpnessLabel?: 'Still sharp' | 'Getting soft — try a tighter crop';
  scaledNotice?: string;
}> {
  const { bitmap, scaledNotice } = await decodeNormalizedBitmap(file, {
    maxEdge: options.targetWidth ? undefined : 1600,
    onStatus: options.onStatus,
  });

  const targetBytes = Math.max(4 * 1024, options.targetKb * 1024);
  const maxArea = await getMaxCanvasArea();

  try {
    let baseW = options.targetWidth ?? bitmap.width;
    let baseH = options.targetHeight ?? Math.round((bitmap.height / bitmap.width) * baseW);

    const fitted = fitDimensionsToCanvasArea(baseW, baseH, maxArea);
    baseW = fitted.width;
    baseH = fitted.height;

    const mode = options.cropMode ?? (options.targetHeight ? 'cover' : 'contain');
    let lastWidth = baseW;
    let lastHeight = baseH;
    const canvasState: { dpi: number | null; el: HTMLCanvasElement | null } = {
      dpi: null,
      el: null,
    };

    try {
      const result = await boundedSizeTargetSearch<Blob>({
        targetBytes,
        signal: options.signal,
        impossibleSuggestion: `${options.targetKb} KB can't be reached at this size. Crop tighter, or switch the signature to black-and-white — that usually gets there.`,
        onProgress: ({ iteration, maxIterations }) => {
          options.onStatus?.(`Fitting under ${options.targetKb} KB (${iteration}/${maxIterations})...`);
        },
        encode: async (dpi, quality) => {
          if (canvasState.dpi !== dpi || !canvasState.el) {
            if (canvasState.el) {
              canvasState.el.width = 0;
              canvasState.el.height = 0;
            }
            const scaleFactor = dpi / DPI_LADDER[0];
            const nextW = Math.max(60, Math.round(baseW * scaleFactor));
            const nextH = Math.max(40, Math.round(baseH * scaleFactor));
            lastWidth = nextW;
            lastHeight = nextH;
            canvasState.dpi = dpi;
            canvasState.el = drawToSizedCanvas(
              bitmap,
              nextW,
              nextH,
              mode,
              Boolean(options.boostSignatureContrast),
              options.verticalBias ?? 0
            );
          }
          const candidate = await encodeJpeg(canvasState.el, quality);
          return { payload: candidate, bytes: candidate.size };
        },
      });

      const blob = result.payload;
      let ssimScore: number | undefined;
      let sharpnessLabel: 'Still sharp' | 'Getting soft — try a tighter crop' | undefined;
      try {
        const refCanvas = drawToSizedCanvas(
          bitmap,
          lastWidth,
          lastHeight,
          mode,
          Boolean(options.boostSignatureContrast),
          options.verticalBias ?? 0
        );
        const outBmp = await createImageBitmap(blob);
        const testCanvas = document.createElement('canvas');
        testCanvas.width = lastWidth;
        testCanvas.height = lastHeight;
        const refCtx = refCanvas.getContext('2d');
        const testCtx = testCanvas.getContext('2d');
        if (refCtx && testCtx) {
          testCtx.drawImage(outBmp, 0, 0, lastWidth, lastHeight);
          const refData = refCtx.getImageData(0, 0, lastWidth, lastHeight);
          const testData = testCtx.getImageData(0, 0, lastWidth, lastHeight);
          const refLuma = extractLuma(refData.data, lastWidth, lastHeight);
          const testLuma = extractLuma(testData.data, lastWidth, lastHeight);
          ssimScore = computeSsim(
            refLuma,
            testLuma,
            lastWidth,
            lastHeight
          );
          sharpnessLabel =
            ssimScore >= 0.88 ? 'Still sharp' : 'Getting soft — try a tighter crop';
        }
        outBmp.close();
        refCanvas.width = 0;
        refCanvas.height = 0;
        testCanvas.width = 0;
        testCanvas.height = 0;
      } catch {
        // Non-fatal if browser blocks SSIM readback
      }

      return {
        result,
        blob,
        width: lastWidth,
        height: lastHeight,
        hitTarget: result.status === 'hit',
        ssim: ssimScore,
        sharpnessLabel,
        scaledNotice:
          scaledNotice ??
          (fitted.scaled
            ? `Scaled to ${fitted.width} × ${fitted.height} — the largest this browser can handle.`
            : undefined),
      };
    } finally {
      if (canvasState.el) {
        canvasState.el.width = 0;
        canvasState.el.height = 0;
        canvasState.el = null;
      }
    }
  } finally {
    bitmap.close();
  }
}
