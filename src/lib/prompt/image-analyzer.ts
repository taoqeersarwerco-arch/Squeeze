import { decodeNormalizedBitmap } from '../image/heic-decode';

export interface ColorSwatch {
  hex: string;
  name: string;
  r: number;
  g: number;
  b: number;
  percentage: number;
  temperature: 'warm' | 'cool' | 'neutral';
  role?: 'dominant' | 'accent';
}

export type LightingProfile =
  | 'high-key'
  | 'low-key'
  | 'dramatic'
  | 'warm-cool-split'
  | 'soft-diffused'
  | 'balanced';

export type VisualMediumGuess =
  | 'stylized-art'
  | 'photo-or-art'
  | 'flat-graphic'
  | 'sketch-document';

export interface VisualDnaProfile {
  width: number;
  height: number;
  aspectRatioLabel: string;
  orientationLabel: string;
  palette: ColorSwatch[];
  overallTemperature: 'warm' | 'cool' | 'neutral' | 'mixed';
  lightingProfile: LightingProfile;
  lightingDescription: string;
  contrastLabel: 'high contrast' | 'moderate contrast' | 'soft low contrast';
  saturationLabel:
    | 'vivid saturated colors'
    | 'balanced natural tones'
    | 'muted desaturated palette'
    | 'near-monochrome tones';
  mediumGuess: VisualMediumGuess;
  mediumLabel: string;
  compositionLabel: string;
  focalHint: string;
  // Clean plain-English pill labels for UI display (no raw enum strings)
  lightingChipLabel: string;
  compositionChipLabel: string;
  paletteChipLabel: string;
  mediumChipLabel: string;
}

const KNOWN_RATIO_CANDIDATES: { label: string; value: number }[] = [
  { label: '1:1', value: 1 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:4', value: 3 / 4 },
  { label: '3:2', value: 3 / 2 },
  { label: '2:3', value: 2 / 3 },
  { label: '4:5', value: 4 / 5 },
  { label: '5:4', value: 5 / 4 },
  { label: '21:9', value: 21 / 9 },
];

export function computeClosestRatio(
  width: number,
  height: number
): { aspectRatioLabel: string; orientationLabel: string } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const ratio = safeW / safeH;

  let best = KNOWN_RATIO_CANDIDATES[0];
  let bestDiff = Math.abs(ratio - best.value);
  for (const cand of KNOWN_RATIO_CANDIDATES) {
    const diff = Math.abs(ratio - cand.value);
    if (diff < bestDiff) {
      best = cand;
      bestDiff = diff;
    }
  }

  let orientationLabel = 'square 1:1 framing';
  if (ratio > 1.55) orientationLabel = 'wide horizontal framing';
  else if (ratio > 1.08) orientationLabel = 'landscape framing';
  else if (ratio < 0.68) orientationLabel = 'tall vertical portrait framing';
  else if (ratio < 0.92) orientationLabel = 'vertical portrait framing';

  return {
    aspectRatioLabel: best.label,
    orientationLabel,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}

export function rgbToHsl(
  r: number,
  g: number,
  b: number
): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;

  return { h: h * 60, s, l };
}

function circularHueDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export function describeColorName(
  r: number,
  g: number,
  b: number
): { name: string; temperature: 'warm' | 'cool' | 'neutral' } {
  const { h, s, l } = rgbToHsl(r, g, b);
  const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

  if (s < 0.12 || chroma < 0.06) {
    if (l < 0.14) return { name: 'deep charcoal', temperature: 'neutral' };
    if (l < 0.32) return { name: 'dark slate gray', temperature: 'neutral' };
    if (l < 0.62) return { name: 'neutral mid-gray', temperature: 'neutral' };
    if (l < 0.86) return { name: 'warm off-white', temperature: r > b + 6 ? 'warm' : 'neutral' };
    return { name: 'crisp white', temperature: 'neutral' };
  }

  const temp: 'warm' | 'cool' = h < 68 || h >= 295 ? 'warm' : 'cool';

  const prefix =
    l < 0.25 ? 'deep ' : l > 0.72 ? 'soft pastel ' : s < 0.35 ? 'muted ' : 'rich ';

  let base = 'gray';
  if (h < 18 || h >= 340) base = 'crimson red';
  else if (h < 30) base = l < 0.45 ? 'terracotta rust' : 'warm coral orange';
  else if (h < 52) base = l > 0.68 ? 'warm cream gold' : 'amber gold';
  else if (h < 76) base = 'ochre yellow';
  else if (h < 150) base = s < 0.38 ? 'sage olive' : 'emerald green';
  else if (h < 192) base = 'teal cyan';
  else if (h < 238) base = s < 0.4 ? 'slate blue' : 'cobalt blue';
  else if (h < 280) base = 'indigo violet';
  else base = 'plum magenta';

  return { name: `${prefix}${base}`, temperature: temp };
}

/**
 * Pinpoints light source direction using bright-pixel concentration so dark corners don't dilute strong rays/lamps.
 */
function describeHighlightDirection(
  gridBrightEnergy: Float64Array,
  gridCounts: Float64Array,
  pixelCount: number
): string {
  let totalBright = 0;
  let maxAvg = 0;
  let maxIdx = 4;

  for (let i = 0; i < 9; i++) {
    totalBright += gridBrightEnergy[i];
    const cellAvg = gridCounts[i] > 0 ? gridBrightEnergy[i] / gridCounts[i] : 0;
    if (cellAvg > maxAvg) {
      maxAvg = cellAvg;
      maxIdx = i;
    }
  }

  const meanBright = totalBright / Math.max(1, pixelCount);
  if (totalBright < pixelCount * 0.4 || maxAvg < meanBright * 1.38) {
    return '';
  }

  const labels = [
    'from the upper-left',
    'from directly above',
    'from the upper-right',
    'from the left side',
    'from the center',
    'from the right side',
    'from the lower-left',
    'from below',
    'from the lower-right',
  ];
  return labels[maxIdx] || '';
}

export function analyzePixelBuffer(
  rgba: Uint8ClampedArray,
  sampleWidth: number,
  sampleHeight: number,
  originalWidth = sampleWidth,
  originalHeight = sampleHeight
): VisualDnaProfile {
  const pixelCount = Math.max(1, sampleWidth * sampleHeight);
  const { aspectRatioLabel, orientationLabel } = computeClosestRatio(
    originalWidth,
    originalHeight
  );

  let lumSum = 0;
  let satSum = 0;
  let vividCount = 0;
  let shadowCount = 0;
  let highlightCount = 0;
  let warmGlowCount = 0;
  let coolToneCount = 0;
  const luminances: number[] = [];

  const buckets = new Map<
    number,
    { count: number; rSum: number; gSum: number; bSum: number; satSum: number }
  >();

  const gridEnergy = new Float64Array(9);
  const gridBrightEnergy = new Float64Array(9);
  const gridCounts = new Float64Array(9);

  let edgeHits = 0;
  let nearFlatTransitions = 0;

  for (let y = 0; y < sampleHeight; y++) {
    const gy = Math.min(2, Math.floor((y / sampleHeight) * 3));
    for (let x = 0; x < sampleWidth; x++) {
      const gx = Math.min(2, Math.floor((x / sampleWidth) * 3));
      const idx = (y * sampleWidth + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      luminances.push(lum);
      lumSum += lum;
      if (lum < 48) shadowCount++;
      if (lum > 218) highlightCount++;

      const { s } = rgbToHsl(r, g, b);
      const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      satSum += s;
      if (s > 0.45 && chroma > 0.22) vividCount++;
      if (r > b + 20 && lum > 105) warmGlowCount++;
      if (b > r + 14) coolToneCount++;

      const cell = gy * 3 + gx;
      if (lum > 168) {
        const warmBoost = r > b + 20 ? 1.65 : 1;
        gridBrightEnergy[cell] += (lum - 160) * warmBoost;
      }
      gridCounts[cell]++;

      const qr = r >> 4;
      const qg = g >> 4;
      const qb = b >> 4;
      const key = (qr << 8) | (qg << 4) | qb;
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.count++;
        bucket.rSum += r;
        bucket.gSum += g;
        bucket.bSum += b;
        bucket.satSum += chroma;
      } else {
        buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b, satSum: chroma });
      }

      if (x > 0 && y > 0) {
        const leftIdx = idx - 4;
        const topIdx = idx - sampleWidth * 4;
        const diffLeft =
          Math.abs(r - rgba[leftIdx]) +
          Math.abs(g - rgba[leftIdx + 1]) +
          Math.abs(b - rgba[leftIdx + 2]);
        const diffTop =
          Math.abs(r - rgba[topIdx]) +
          Math.abs(g - rgba[topIdx + 1]) +
          Math.abs(b - rgba[topIdx + 2]);
        const grad = (diffLeft + diffTop) / 6;

        if (grad > 22) edgeHits++;
        if (grad < 2.2) nearFlatTransitions++;
        gridEnergy[cell] += grad;
      }
    }
  }

  const allBuckets = Array.from(buckets.values());
  const byArea = [...allBuckets].sort((a, b) => b.count - a.count);

  const minAccentPixels = Math.max(2, Math.floor(pixelCount * 0.004));
  const chromaticAccents = allBuckets
    .filter((bkt) => bkt.count >= minAccentPixels && bkt.satSum / bkt.count > 0.2)
    .map((bkt) => {
      const r = Math.round(bkt.rSum / bkt.count);
      const g = Math.round(bkt.gSum / bkt.count);
      const b = Math.round(bkt.bSum / bkt.count);
      const info = describeColorName(r, g, b);
      return {
        bkt,
        r,
        g,
        b,
        temp: info.temperature,
        score: (bkt.satSum / bkt.count) * Math.sqrt(bkt.count),
      };
    })
    .sort((a, b) => b.score - a.score);

  const warmAccents = chromaticAccents.filter((a) => a.temp === 'warm');
  const coolAccents = chromaticAccents.filter((a) => a.temp === 'cool');

  const chosen: ColorSwatch[] = [];

  const isTooSimilarToChosen = (r: number, g: number, b: number, strictHue: boolean) => {
    const { h, s, l } = rgbToHsl(r, g, b);
    const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    return chosen.some((c) => {
      const rgbDist = Math.hypot(c.r - r, c.g - g, c.b - b);
      if (rgbDist < 48) return true;
      if (strictHue && chroma > 0.16 && s > 0.25) {
        const ch = rgbToHsl(c.r, c.g, c.b);
        const cChroma = (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255;
        if (cChroma > 0.16 && circularHueDistance(h, ch.h) < 32 && Math.abs(l - ch.l) < 0.24) {
          return true;
        }
      }
      return false;
    });
  };

  const tryPushBucket = (
    bkt: (typeof allBuckets)[number],
    role: 'dominant' | 'accent',
    strictHue: boolean
  ) => {
    const r = Math.round(bkt.rSum / bkt.count);
    const g = Math.round(bkt.gSum / bkt.count);
    const b = Math.round(bkt.bSum / bkt.count);
    if (isTooSimilarToChosen(r, g, b, strictHue)) return false;

    const info = describeColorName(r, g, b);
    chosen.push({
      hex: rgbToHex(r, g, b),
      name: info.name,
      r,
      g,
      b,
      percentage: Math.max(1, Math.round((bkt.count / pixelCount) * 100)),
      temperature: info.temperature,
      role,
    });
    return true;
  };

  // 1) Pick up to 2 dominant background/base tones (strict hue separation so sky doesn't hog 2 identical blues)
  for (const bkt of byArea) {
    tryPushBucket(bkt, 'dominant', true);
    if (chosen.length >= 2) break;
  }

  // 2) Guarantee warm hero accent coverage (e.g. golden sunlight, crimson cloak, warm lamp)
  for (const item of warmAccents) {
    if (chosen.length >= 4) break;
    tryPushBucket(item.bkt, 'accent', true);
  }

  // 3) Guarantee cool distinct accent if slots remain
  for (const item of coolAccents) {
    if (chosen.length >= 5) break;
    tryPushBucket(item.bkt, 'accent', true);
  }

  // 4) Fill any remaining slots up to 5 with remaining accents then area buckets
  if (chosen.length < 5) {
    for (const item of chromaticAccents) {
      if (chosen.length >= 5) break;
      tryPushBucket(item.bkt, 'accent', false);
    }
  }
  if (chosen.length < 5) {
    for (const bkt of byArea) {
      if (chosen.length >= 5) break;
      tryPushBucket(bkt, 'dominant', false);
    }
  }

  const hasWarmSwatch = chosen.some((sw) => sw.temperature === 'warm');
  const hasCoolSwatch = chosen.some((sw) => sw.temperature === 'cool');
  let warmScore = 0;
  let coolScore = 0;
  for (const sw of chosen) {
    const weight = sw.role === 'accent' ? Math.max(15, sw.percentage) : sw.percentage;
    if (sw.temperature === 'warm') warmScore += weight;
    if (sw.temperature === 'cool') coolScore += weight;
  }

  let overallTemperature: VisualDnaProfile['overallTemperature'] = 'neutral';
  let paletteChipLabel = 'Neutral Tones';
  if (hasWarmSwatch && hasCoolSwatch) {
    overallTemperature = 'mixed';
    paletteChipLabel = 'Warm & Cool Mix';
  } else if (warmScore > coolScore + 8) {
    overallTemperature = 'warm';
    paletteChipLabel = 'Warm Colors';
  } else if (coolScore > warmScore + 8) {
    overallTemperature = 'cool';
    paletteChipLabel = 'Cool Colors';
  }

  luminances.sort((a, b) => a - b);
  const p10 = luminances[Math.floor(luminances.length * 0.1)] ?? 0;
  const p90 = luminances[Math.floor(luminances.length * 0.9)] ?? 255;
  const meanLum = lumSum / pixelCount;
  const contrastSpread = p90 - p10;
  const shadowRatio = shadowCount / pixelCount;
  const highlightRatio = highlightCount / pixelCount;
  const warmGlowRatio = warmGlowCount / pixelCount;
  const coolToneRatio = coolToneCount / pixelCount;

  let contrastLabel: VisualDnaProfile['contrastLabel'] = 'moderate contrast';
  if (contrastSpread > 155) contrastLabel = 'high contrast';
  else if (contrastSpread < 78) contrastLabel = 'soft low contrast';

  const lightDir = describeHighlightDirection(gridBrightEnergy, gridCounts, pixelCount);
  let lightingProfile: LightingProfile = 'balanced';
  let lightingDescription = lightDir
    ? `natural lighting ${lightDir}`
    : 'balanced natural lighting';
  let lightingChipLabel = 'Natural Light';

  if (warmGlowRatio > 0.025 && coolToneRatio > 0.12) {
    lightingProfile = 'warm-cool-split';
    lightingDescription = `dramatic warm-vs-cool lighting${lightDir ? ` ${lightDir}` : ''}, glowing warm highlights contrasting with cool shadows`;
    lightingChipLabel = 'Warm & Cool Light';
  } else if (meanLum > 170 && shadowRatio < 0.1) {
    lightingProfile = 'high-key';
    lightingDescription = `bright studio lighting${lightDir ? ` ${lightDir}` : ''} with soft highlights`;
    lightingChipLabel = 'Bright Light';
  } else if (meanLum < 85 && shadowRatio > 0.36) {
    lightingProfile = 'low-key';
    lightingDescription = `moody dark lighting${lightDir ? ` ${lightDir}` : ''} with deep shadows`;
    lightingChipLabel = 'Moody Dark Light';
  } else if (contrastSpread > 165 && highlightRatio > 0.08 && shadowRatio > 0.18) {
    lightingProfile = 'dramatic';
    lightingDescription = `strong directional light${lightDir ? ` ${lightDir}` : ''} with deep shadows`;
    lightingChipLabel = 'Dramatic Light';
  } else if (contrastSpread < 90) {
    lightingProfile = 'soft-diffused';
    lightingDescription = 'soft even daylight with gentle shadow transitions';
    lightingChipLabel = 'Soft Even Light';
  }

  const meanSat = satSum / pixelCount;
  const vividRatio = vividCount / pixelCount;
  let saturationLabel: VisualDnaProfile['saturationLabel'] = 'balanced natural tones';
  if (meanSat < 0.09) saturationLabel = 'near-monochrome tones';
  else if (meanSat < 0.24 && vividRatio < 0.08) saturationLabel = 'muted desaturated palette';
  else if (meanSat > 0.45 || vividRatio > 0.28) saturationLabel = 'vivid saturated colors';

  const innerPixels = Math.max(1, (sampleWidth - 1) * (sampleHeight - 1));
  const flatRatio = nearFlatTransitions / innerPixels;
  const edgeRatio = edgeHits / innerPixels;

  let mediumGuess: VisualMediumGuess = 'photo-or-art';
  let mediumLabel = 'Detailed illustration or rich natural scene';
  let mediumChipLabel = 'Rich Artwork / Scene';

  if (meanSat < 0.08 && meanLum > 165 && edgeRatio > 0.06) {
    mediumGuess = 'sketch-document';
    mediumLabel = 'Crisp line drawing or sketch on light paper';
    mediumChipLabel = 'Line Sketch';
  } else if (flatRatio > 0.62 && allBuckets.length < 180) {
    mediumGuess = 'flat-graphic';
    mediumLabel = 'Clean flat graphic or vector-style illustration';
    mediumChipLabel = 'Flat Graphic';
  } else if (vividRatio > 0.22) {
    mediumGuess = 'stylized-art';
    mediumLabel = 'Colorful digital painting or expressive fantasy illustration';
    mediumChipLabel = 'Digital Art / Painting';
  }

  const cellAvg = new Array<number>(9).fill(0);
  let totalAvg = 0;
  for (let i = 0; i < 9; i++) {
    cellAvg[i] = gridCounts[i] > 0 ? gridEnergy[i] / gridCounts[i] : 0;
    totalAvg += cellAvg[i];
  }
  const centerWeight = totalAvg > 0 ? cellAvg[4] / (totalAvg / 9) : 1;
  const leftWeight = cellAvg[0] + cellAvg[3] + cellAvg[6];
  const rightWeight = cellAvg[2] + cellAvg[5] + cellAvg[8];
  const cornerSum = cellAvg[0] + cellAvg[2] + cellAvg[6] + cellAvg[8];

  let focalHint = 'wide scene framing with deep background scenery';
  let compositionLabel = 'Wide Scene';
  let compositionChipLabel = 'Wide Scene';
  if (centerWeight > 1.38 && cornerSum < cellAvg[4] * 2.1) {
    focalHint = 'centered subject with open breathing room around the edges';
    compositionLabel = 'Centered Subject';
    compositionChipLabel = 'Centered Subject';
  } else if (leftWeight > rightWeight * 1.25) {
    focalHint = 'subject framed toward the left with depth across the background';
    compositionLabel = 'Left-Side Focus';
    compositionChipLabel = 'Left-Side Focus';
  } else if (rightWeight > leftWeight * 1.25) {
    focalHint = 'subject framed toward the right with depth across the background';
    compositionLabel = 'Right-Side Focus';
    compositionChipLabel = 'Right-Side Focus';
  }

  return {
    width: originalWidth,
    height: originalHeight,
    aspectRatioLabel,
    orientationLabel,
    palette: chosen,
    overallTemperature,
    lightingProfile,
    lightingDescription,
    contrastLabel,
    saturationLabel,
    mediumGuess,
    mediumLabel,
    compositionLabel,
    focalHint,
    lightingChipLabel,
    compositionChipLabel,
    paletteChipLabel,
    mediumChipLabel,
  };
}

export async function analyzeImageFile(file: File | Blob): Promise<VisualDnaProfile> {
  const normalizedFile =
    file instanceof File
      ? file
      : new File([file], 'image.png', { type: file.type || 'image/png' });
  const { bitmap } = await decodeNormalizedBitmap(normalizedFile);
  const canvas = document.createElement('canvas');
  try {
    const origW = bitmap.width;
    const origH = bitmap.height;
    const maxSample = 220;
    const scale =
      Math.max(origW, origH) > maxSample ? maxSample / Math.max(origW, origH) : 1;
    const sw = Math.max(16, Math.round(origW * scale));
    const sh = Math.max(16, Math.round(origH * scale));

    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Could not initialize canvas for reading image.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sw, sh);
    ctx.drawImage(bitmap, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;
    return analyzePixelBuffer(data, sw, sh, origW, origH);
  } finally {
    bitmap.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
