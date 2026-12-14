export type PdfAnnotation =
  | {
      id: string;
      type: 'text';
      pageIndex: number;
      xPct: number;
      yPct: number;
      text: string;
      fontSize: number;
      colorHex: string;
    }
  | {
      id: string;
      type: 'highlight' | 'whiteout';
      pageIndex: number;
      xPct: number;
      yPct: number;
      widthPct: number;
      heightPct: number;
      colorHex: string;
    }
  | {
      id: string;
      type: 'ink';
      pageIndex: number;
      points: { xPct: number; yPct: number }[];
      colorHex: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'signature';
      pageIndex: number;
      xPct: number;
      yPct: number;
      widthPct: number;
      heightPct: number;
      pngDataUrl: string;
    };

export function hexToRgbNormalized(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 0.09, g: 0.1, b: 0.12 };
  }
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

/**
 * Maps top-left normalized box [0..1] into pdf-lib bottom-left page coordinates.
 */
export function mapTopLeftRectToPdf(
  rect: { xPct: number; yPct: number; widthPct: number; heightPct: number },
  pageWidth: number,
  pageHeight: number
) {
  const x = rect.xPct * pageWidth;
  const width = Math.max(2, rect.widthPct * pageWidth);
  const height = Math.max(2, rect.heightPct * pageHeight);
  const y = pageHeight - rect.yPct * pageHeight - height;
  return { x, y, width, height };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export async function commitPdfAnnotations(
  sourceBytes: ArrayBuffer | Uint8Array,
  annotations: PdfAnnotation[]
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.load(sourceBytes, { ignoreEncryption: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  // Cache embedded signature PNGs by dataUrl so multi-page signatures stay compact
  const sigCache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();

  for (const ann of annotations) {
    const page = pages[ann.pageIndex];
    if (!page) continue;
    const { width: pw, height: ph } = page.getSize();

    if (ann.type === 'whiteout') {
      const box = mapTopLeftRectToPdf(ann, pw, ph);
      page.drawRectangle({
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        color: rgb(1, 1, 1),
        opacity: 1,
      });
      continue;
    }

    if (ann.type === 'highlight') {
      const box = mapTopLeftRectToPdf(ann, pw, ph);
      const { r, g, b } = hexToRgbNormalized(ann.colorHex);
      page.drawRectangle({
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        color: rgb(r, g, b),
        opacity: 0.34,
      });
      continue;
    }

    if (ann.type === 'text') {
      const lines = ann.text.split(/\r?\n/);
      const { r, g, b } = hexToRgbNormalized(ann.colorHex);
      const size = Math.max(8, Math.min(48, ann.fontSize));
      const x = ann.xPct * pw;
      const topY = ph - ann.yPct * ph - size;
      lines.forEach((line, idx) => {
        page.drawText(line, {
          x,
          y: topY - idx * (size * 1.25),
          size,
          font,
          color: rgb(r, g, b),
        });
      });
      continue;
    }

    if (ann.type === 'ink') {
      if (ann.points.length < 2) continue;
      const { r, g, b } = hexToRgbNormalized(ann.colorHex);
      for (let i = 1; i < ann.points.length; i++) {
        const p0 = ann.points[i - 1];
        const p1 = ann.points[i];
        page.drawLine({
          start: { x: p0.xPct * pw, y: ph - p0.yPct * ph },
          end: { x: p1.xPct * pw, y: ph - p1.yPct * ph },
          thickness: Math.max(1, ann.strokeWidth),
          color: rgb(r, g, b),
          opacity: 0.95,
        });
      }
      continue;
    }

    if (ann.type === 'signature') {
      let embedded = sigCache.get(ann.pngDataUrl);
      if (!embedded) {
        embedded = await doc.embedPng(dataUrlToUint8Array(ann.pngDataUrl));
        sigCache.set(ann.pngDataUrl, embedded);
      }
      const box = mapTopLeftRectToPdf(ann, pw, ph);
      page.drawImage(embedded, {
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
      });
    }
  }

  return doc.save({ useObjectStreams: true });
}
