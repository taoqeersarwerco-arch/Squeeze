'use client';

import { decodeNormalizedBitmap } from '../image/heic-decode';

export type ScanFilterMode = 'whiteboard' | 'bw-notes' | 'original';

export async function processNoteScanImage(
  file: File,
  options: {
    mode: ScanFilterMode;
    rotationDeg: 0 | 90 | 180 | 270;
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

    if (options.mode !== 'original') {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;

      if (options.mode === 'whiteboard') {
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);

          if (lum > 165 && sat < 38) {
            d[i] = 252;
            d[i + 1] = 252;
            d[i + 2] = 252;
          } else {
            d[i] = Math.min(255, Math.max(0, Math.round((r - 128) * 1.28 + 122)));
            d[i + 1] = Math.min(255, Math.max(0, Math.round((g - 128) * 1.28 + 122)));
            d[i + 2] = Math.min(255, Math.max(0, Math.round((b - 128) * 1.28 + 122)));
          }
        }
      } else {
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const boosted =
            lum > 158 ? 255 : Math.max(0, Math.min(255, Math.round((lum - 40) * 1.45)));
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
