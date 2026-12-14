'use client';

export type ScanFilterMode = 'whiteboard' | 'bw-notes' | 'original';

export async function processNoteScanImage(
  file: File,
  options: {
    mode: ScanFilterMode;
    rotationDeg: 0 | 90 | 180 | 270;
    maxEdge?: number;
  }
): Promise<{ blob: Blob; url: string; width: number; height: number; isPng: boolean }> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = options.maxEdge ?? 1800;
    const rawW = bitmap.width;
    const rawH = bitmap.height;
    const scale =
      Math.max(rawW, rawH) > maxEdge ? maxEdge / Math.max(rawW, rawH) : 1;
    const w = Math.max(1, Math.round(rawW * scale));
    const h = Math.max(1, Math.round(rawH * scale));

    const rotatedQuarter = options.rotationDeg === 90 || options.rotationDeg === 270;
    const canvas = document.createElement('canvas');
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

          // Lift neutral off-white paper/board backgrounds to clean white while preserving ink colors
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
        // Crisp B&W ink-on-paper look for handwritten notebook pages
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

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.88)
    );
    if (!blob) throw new Error('Could not export scanned page.');
    const url = URL.createObjectURL(blob);
    return { blob, url, width: canvas.width, height: canvas.height, isPng: false };
  } finally {
    bitmap.close();
  }
}
