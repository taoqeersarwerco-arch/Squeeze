'use client';

import { decodeNormalizedBitmap } from '../image/heic-decode';

export type ScanFilterMode = 'whiteboard' | 'bw-notes' | 'original';

/**
 * Estimates a tight rectangular content crop box by sampling rows/columns whose
 * edge darkness indicates paper/ink rather than flat outer table background.
 */
function detectPageCropBounds(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): { sx: number; sy: number; sw: number; sh: number } {
  const step = Math.max(1, Math.floor(Math.max(width, height) / 300));
  const data = ctx.getImageData(0, 0, width, height).data;

  const rowMean = new Float32Array(height);
  const colMean = new Float32Array(width);
  const rowEdge = new Float32Array(height);
  const colEdge = new Float32Array(width);

  for (let y = 0; y < height; y += step) {
    let sum = 0;
    let grad = 0;
    let cnt = 0;
    let prevLum = -1;
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      sum += lum;
      if (prevLum >= 0) grad += Math.abs(lum - prevLum);
      prevLum = lum;
      cnt += 1;
    }
    rowMean[y] = cnt ? sum / cnt : 255;
    rowEdge[y] = cnt ? grad / cnt : 0;
  }

  for (let x = 0; x < width; x += step) {
    let sum = 0;
    let grad = 0;
    let cnt = 0;
    let prevLum = -1;
    for (let y = 0; y < height; y += step) {
      const idx = (y * width + x) * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      sum += lum;
      if (prevLum >= 0) grad += Math.abs(lum - prevLum);
      prevLum = lum;
      cnt += 1;
    }
    colMean[x] = cnt ? sum / cnt : 255;
    colEdge[x] = cnt ? grad / cnt : 0;
  }

  const maxTrimY = Math.floor(height * 0.22);
  const maxTrimX = Math.floor(width * 0.22);

  let top = 0;
  while (top < maxTrimY && (rowEdge[top] < 2.2 && rowMean[top] < 190)) top += step;
  let bottom = height - 1;
  while (bottom > height - 1 - maxTrimY && (rowEdge[bottom] < 2.2 && rowMean[bottom] < 190)) {
    bottom -= step;
  }
  let left = 0;
  while (left < maxTrimX && (colEdge[left] < 2.2 && colMean[left] < 190)) left += step;
  let right = width - 1;
  while (right > width - 1 - maxTrimX && (colEdge[right] < 2.2 && colMean[right] < 190)) {
    right -= step;
  }

  const sw = Math.max(Math.round(width * 0.5), right - left + 1);
  const sh = Math.max(Math.round(height * 0.5), bottom - top + 1);
  return { sx: left, sy: top, sw: Math.min(width - left, sw), sh: Math.min(height - top, sh) };
}

export async function processNoteScanImage(
  file: File,
  options: {
    mode: ScanFilterMode;
    rotationDeg: 0 | 90 | 180 | 270;
    intensity?: number; // 0.2 to 1.0
    autoTrim?: boolean;
    maxEdge?: number;
    onStatus?: (msg: string) => void;
  }
): Promise<{
  blob: Blob;
  url: string;
  width: number;
  height: number;
  isPng: boolean;
  scaledNotice?: string;
}> {
  const { bitmap, scaledNotice } = await decodeNormalizedBitmap(file, {
    maxEdge: options.maxEdge ?? 1800,
    onStatus: options.onStatus,
  });

  const strength = Math.max(0.2, Math.min(1.0, options.intensity ?? 0.78));
  const canvas = document.createElement('canvas');
  try {
    const w = bitmap.width;
    const h = bitmap.height;
    const rotatedQuarter = options.rotationDeg === 90 || options.rotationDeg === 270;
    canvas.width = rotatedQuarter ? h : w;
    canvas.height = rotatedQuarter ? w : h;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not initialize scan canvas.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((options.rotationDeg * Math.PI) / 180);
    ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
    ctx.restore();

    if (options.autoTrim) {
      const box = detectPageCropBounds(ctx, canvas.width, canvas.height);
      if (box.sw < canvas.width * 0.96 || box.sh < canvas.height * 0.96) {
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = box.sw;
        cropCanvas.height = box.sh;
        const cctx = cropCanvas.getContext('2d', { alpha: false });
        if (cctx) {
          cctx.drawImage(canvas, box.sx, box.sy, box.sw, box.sh, 0, 0, box.sw, box.sh);
          canvas.width = box.sw;
          canvas.height = box.sh;
          ctx.drawImage(cropCanvas, 0, 0);
        }
        cropCanvas.width = 0;
        cropCanvas.height = 0;
      }
    }

    if (options.mode !== 'original') {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      const whiteThreshold = Math.round(182 - strength * 30);
      const contrastBoost = 1.0 + strength * 0.48;

      if (options.mode === 'whiteboard') {
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);

          if (lum > whiteThreshold && sat < 42) {
            d[i] = 252;
            d[i + 1] = 252;
            d[i + 2] = 252;
          } else {
            d[i] = Math.min(255, Math.max(0, Math.round((r - 128) * contrastBoost + 122)));
            d[i + 1] = Math.min(255, Math.max(0, Math.round((g - 128) * contrastBoost + 122)));
            d[i + 2] = Math.min(255, Math.max(0, Math.round((b - 128) * contrastBoost + 122)));
          }
        }
      } else {
        const bwCut = Math.round(175 - strength * 28);
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const boosted =
            lum > bwCut
              ? 255
              : Math.max(0, Math.min(255, Math.round((lum - 35) * (1.15 + strength * 0.45))));
          d[i] = boosted;
          d[i + 1] = boosted;
          d[i + 2] = boosted;
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    const finalW = canvas.width;
    const finalH = canvas.height;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.88)
    );
    if (!blob) throw new Error('Could not export scanned page.');
    const url = URL.createObjectURL(blob);

    return { blob, url, width: finalW, height: finalH, isPng: false, scaledNotice };
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
