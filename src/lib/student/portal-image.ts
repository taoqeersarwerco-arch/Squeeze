'use client';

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
  boostInk: boolean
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
    const dy = (canvas.height - drawH) / 2;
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
 * Squeezes any uploaded photo cleanly under targetKb using binary quality search
 * and gentle scaling fallback if needed.
 */
export async function squeezeImageUnderKb(
  file: File,
  options: {
    targetKb: number;
    targetWidth?: number;
    targetHeight?: number;
    cropMode?: 'cover' | 'contain';
    boostSignatureContrast?: boolean;
  }
): Promise<{ blob: Blob; width: number; height: number; hitTarget: boolean }> {
  const bitmap = await createImageBitmap(file);
  const targetBytes = Math.max(4 * 1024, options.targetKb * 1024);

  try {
    let w = options.targetWidth ?? bitmap.width;
    let h = options.targetHeight ?? Math.round((bitmap.height / bitmap.width) * w);

    // Prevent huge raw camera resolutions from blowing past tiny limits initially
    if (!options.targetWidth && Math.max(w, h) > 1600) {
      const cap = 1600 / Math.max(w, h);
      w = Math.round(w * cap);
      h = Math.round(h * cap);
    }

    const mode = options.cropMode ?? (options.targetHeight ? 'cover' : 'contain');
    let bestBlob: Blob | null = null;
    let finalW = w;
    let finalH = h;

    for (let scalePass = 0; scalePass < 4; scalePass++) {
      const canvas = drawToSizedCanvas(
        bitmap,
        finalW,
        finalH,
        mode,
        Boolean(options.boostSignatureContrast)
      );

      let lo = 0.25;
      let hi = 0.94;
      let passBest: Blob | null = null;

      for (let iter = 0; iter < 6; iter++) {
        const mid = (lo + hi) / 2;
        const candidate = await encodeJpeg(canvas, mid);
        if (candidate.size <= targetBytes) {
          passBest = candidate;
          lo = mid;
        } else {
          hi = mid;
        }
      }

      if (passBest) {
        return { blob: passBest, width: finalW, height: finalH, hitTarget: true };
      }

      bestBlob = await encodeJpeg(canvas, 0.28);
      if (bestBlob.size <= targetBytes) {
        return { blob: bestBlob, width: finalW, height: finalH, hitTarget: true };
      }

      // Shrink dimensions slightly on next pass if even low quality exceeded target
      finalW = Math.max(80, Math.round(finalW * 0.78));
      finalH = Math.max(60, Math.round(finalH * 0.78));
    }

    if (!bestBlob) throw new Error('Could not process image.');
    return {
      blob: bestBlob,
      width: finalW,
      height: finalH,
      hitTarget: bestBlob.size <= targetBytes,
    };
  } finally {
    bitmap.close();
  }
}
