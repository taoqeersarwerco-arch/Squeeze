export const DEFAULT_CANVAS_AREA_FLOOR = 4_194_304; // 2048 x 2048 conservative floor
export const CANVAS_PROBE_AREAS = [
  268_435_456, // 16384 x 16384
  67_108_864,  // 8192 x 8192
  16_777_216,  // 4096 x 4096 (iOS Safari ceiling)
  8_388_608,   // ~2896 x 2896
] as const;

export const SOFT_WARN_IMAGE_BATCH = 25;
export const SOFT_WARN_PDF_PAGES = 40;

let cachedMaxCanvasArea: Promise<number> | null = null;

async function canAllocateCanvasArea(area: number): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const side = Math.max(1, Math.floor(Math.sqrt(area)));
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.fillStyle = '#010203';
    ctx.fillRect(0, 0, 1, 1);
    const px = ctx.getImageData(0, 0, 1, 1).data;
    return px[0] === 1 && px[1] === 2 && px[2] === 3;
  } catch {
    return false;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Probes the maximum usable 2D canvas pixel area once per session and caches it.
 */
export function getMaxCanvasArea(): Promise<number> {
  cachedMaxCanvasArea ??= (async () => {
    for (const area of CANVAS_PROBE_AREAS) {
      if (await canAllocateCanvasArea(area)) {
        return area;
      }
    }
    return DEFAULT_CANVAS_AREA_FLOOR;
  })();
  return cachedMaxCanvasArea;
}

export function fitDimensionsToCanvasArea(
  width: number,
  height: number,
  maxArea: number = 16_777_216
): { width: number; height: number; scaled: boolean; scaleFactor: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const area = safeW * safeH;
  if (area <= maxArea) {
    return { width: safeW, height: safeH, scaled: false, scaleFactor: 1 };
  }
  const scaleFactor = Math.sqrt(maxArea / area) * 0.995;
  const nextW = Math.max(1, Math.floor(safeW * scaleFactor));
  const nextH = Math.max(1, Math.floor(safeH * scaleFactor));
  return {
    width: nextW,
    height: nextH,
    scaled: true,
    scaleFactor: nextW / safeW,
  };
}

/**
 * Memory-aware Web Worker pool sizing.
 * Guards low-RAM 8-core mobile devices against spawning excess workers holding concurrent bitmaps.
 */
export function computeMemoryAwarePoolSize(options: {
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  isMobile?: boolean;
}): number {
  const hw = options.hardwareConcurrency ?? 4;
  const mem = options.deviceMemoryGb ?? 4;
  const memCap = Math.max(1, Math.floor(mem / 1.5));
  const mobileCap = options.isMobile ? 2 : 4;
  return Math.max(1, Math.min(hw, memCap, mobileCap));
}
