export interface ParsedPageRanges {
  /** Validated 1-based page numbers in sorted order without duplicates. */
  pages: number[];
  /** Plain-English error message if the range string cannot be parsed cleanly. */
  error?: string;
}

/**
 * Parse student-entered page ranges such as "1-3, 5, 8-10" against a PDF's page count.
 */
export function parsePageRanges(input: string, totalPages: number): ParsedPageRanges {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return { pages: [], error: 'This PDF has no pages to select.' };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return { pages: [], error: 'Enter page numbers like "1-3, 5" to pick pages.' };
  }

  const tokens = trimmed.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0) {
    return { pages: [], error: 'Enter page numbers like "1-3, 5" to pick pages.' };
  }

  const picked = new Set<number>();

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const page = Number(token);
      if (page < 1 || page > totalPages) {
        return {
          pages: [],
          error: `Page ${page} does not exist—this PDF has ${totalPages} page${totalPages === 1 ? '' : 's'}.`,
        };
      }
      picked.add(page);
      continue;
    }

    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!rangeMatch) {
      return {
        pages: [],
        error: `"${token}" is not valid. Try single pages or ranges like 1-3, 5.`,
      };
    }

    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
      return {
        pages: [],
        error: `Range ${start}-${end} goes outside pages 1–${totalPages}.`,
      };
    }

    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    for (let p = lo; p <= hi; p++) {
      picked.add(p);
    }
  }

  return {
    pages: Array.from(picked).sort((a, b) => a - b),
  };
}

/**
 * Split 1..totalPages into consecutive chunks of size N (e.g. 10 pages per chapter).
 */
export function splitEveryN(totalPages: number, chunkSize: number): number[][] {
  if (!Number.isInteger(totalPages) || totalPages < 1) return [];
  const size = Math.max(1, Math.floor(chunkSize));
  const groups: number[][] = [];
  for (let start = 1; start <= totalPages; start += size) {
    const chunk: number[] = [];
    for (let p = start; p < Math.min(totalPages + 1, start + size); p++) {
      chunk.push(p);
    }
    groups.push(chunk);
  }
  return groups;
}

export type PagePaperPreset = 'fit' | 'a4' | 'letter';

export interface PagePlacement {
  pageWidth: number;
  pageHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

/**
 * Calculate centered image placement inside a PDF page (A4, Letter, or exact image dimensions).
 */
export function computeImagePagePlacement(
  imgWidth: number,
  imgHeight: number,
  preset: PagePaperPreset,
  marginPt = 24
): PagePlacement {
  const safeW = Math.max(1, imgWidth);
  const safeH = Math.max(1, imgHeight);

  if (preset === 'fit') {
    // Convert px to 72-pt PDF coordinates cleanly while keeping aspect ratio
    return {
      pageWidth: safeW,
      pageHeight: safeH,
      drawX: 0,
      drawY: 0,
      drawWidth: safeW,
      drawHeight: safeH,
    };
  }

  const baseW = preset === 'a4' ? 595.28 : 612;
  const baseH = preset === 'a4' ? 841.89 : 792;
  const isLandscape = safeW > safeH;
  const pageWidth = isLandscape ? baseH : baseW;
  const pageHeight = isLandscape ? baseW : baseH;

  const usableW = Math.max(20, pageWidth - marginPt * 2);
  const usableH = Math.max(20, pageHeight - marginPt * 2);
  const scale = Math.min(usableW / safeW, usableH / safeH);
  const drawWidth = safeW * scale;
  const drawHeight = safeH * scale;

  return {
    pageWidth,
    pageHeight,
    drawX: (pageWidth - drawWidth) / 2,
    drawY: (pageHeight - drawHeight) / 2,
    drawWidth,
    drawHeight,
  };
}
