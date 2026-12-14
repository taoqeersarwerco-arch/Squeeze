import { applySqueezePdfMetadata } from './pdf-core';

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

export interface PdfBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfPageCoordinateFrame {
  cropBox: PdfBox;
  rotationDeg: 0 | 90 | 180 | 270;
}

export function normalizeRotation(angle: number): 0 | 90 | 180 | 270 {
  const norm = ((Math.round(angle) % 360) + 360) % 360;
  if (norm === 90 || norm === 180 || norm === 270) return norm;
  return 0;
}

export function resolvePageCoordinateFrame(
  boxOrWidth: number | PdfPageCoordinateFrame,
  maybeHeight?: number
): PdfPageCoordinateFrame {
  if (typeof boxOrWidth === 'number') {
    return {
      cropBox: {
        x: 0,
        y: 0,
        width: boxOrWidth,
        height: maybeHeight ?? boxOrWidth,
      },
      rotationDeg: 0,
    };
  }
  return {
    cropBox: boxOrWidth.cropBox,
    rotationDeg: normalizeRotation(boxOrWidth.rotationDeg),
  };
}

/**
 * Maps a normalized top-left visual point (u, v in [0..1]) into unrotated PDF page user space,
 * respecting CropBox/MediaBox origin offsets and page /Rotate (0, 90, 180, 270 CW).
 */
export function mapTopLeftPointToPdf(
  u: number,
  v: number,
  frameOrWidth: number | PdfPageCoordinateFrame,
  maybeHeight?: number
): { x: number; y: number } {
  const { cropBox, rotationDeg } = resolvePageCoordinateFrame(frameOrWidth, maybeHeight);
  const { x: cx, y: cy, width: cw, height: ch } = cropBox;

  switch (rotationDeg) {
    case 90:
      return {
        x: cx + v * cw,
        y: cy + u * ch,
      };
    case 180:
      return {
        x: cx + (1 - u) * cw,
        y: cy + v * ch,
      };
    case 270:
      return {
        x: cx + (1 - v) * cw,
        y: cy + (1 - u) * ch,
      };
    case 0:
    default:
      return {
        x: cx + u * cw,
        y: cy + (1 - v) * ch,
      };
  }
}

/**
 * Inverse mapping from unrotated PDF user space back to normalized top-left visual [0..1] coordinates.
 */
export function mapPdfPointToTopLeft(
  pdfX: number,
  pdfY: number,
  frameOrWidth: number | PdfPageCoordinateFrame,
  maybeHeight?: number
): { u: number; v: number } {
  const { cropBox, rotationDeg } = resolvePageCoordinateFrame(frameOrWidth, maybeHeight);
  const { x: cx, y: cy, width: cw, height: ch } = cropBox;
  const rx = (pdfX - cx) / cw;
  const ry = (pdfY - cy) / ch;

  switch (rotationDeg) {
    case 90:
      return { u: ry, v: rx };
    case 180:
      return { u: 1 - rx, v: ry };
    case 270:
      return { u: 1 - ry, v: 1 - rx };
    case 0:
    default:
      return { u: rx, v: 1 - ry };
  }
}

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
 * Maps top-left normalized box [0..1] into unrotated pdf-lib bottom-left axis-aligned PDF coordinates,
 * plus exact visual-bottom-left anchor and CCW rotation angle for upright drawn images/text.
 */
export function mapTopLeftRectToPdf(
  rect: { xPct: number; yPct: number; widthPct: number; heightPct: number },
  frameOrWidth: number | PdfPageCoordinateFrame,
  maybeHeight?: number
): {
  x: number;
  y: number;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  drawWidth: number;
  drawHeight: number;
  rotateDeg: 0 | 90 | 180 | 270;
} {
  const frame = resolvePageCoordinateFrame(frameOrWidth, maybeHeight);
  const { cropBox, rotationDeg } = frame;
  const { width: cw, height: ch } = cropBox;

  const isQuarter = rotationDeg === 90 || rotationDeg === 270;
  const visualPageW = isQuarter ? ch : cw;
  const visualPageH = isQuarter ? cw : ch;

  const drawWidth = Math.max(2, rect.widthPct * visualPageW);
  const drawHeight = Math.max(2, rect.heightPct * visualPageH);

  const clampedWPct = drawWidth / visualPageW;
  const clampedHPct = drawHeight / visualPageH;

  const pTopLeft = mapTopLeftPointToPdf(rect.xPct, rect.yPct, frame);
  const pBottomRight = mapTopLeftPointToPdf(
    rect.xPct + clampedWPct,
    rect.yPct + clampedHPct,
    frame
  );
  const pVisualBottomLeft = mapTopLeftPointToPdf(
    rect.xPct,
    rect.yPct + clampedHPct,
    frame
  );

  // Use directly scaled dimensions so IEEE-754 (a + b) - a drift never perturbs axis-aligned box size
  const boxWidth = isQuarter ? drawHeight : drawWidth;
  const boxHeight = isQuarter ? drawWidth : drawHeight;

  return {
    x: Math.min(pTopLeft.x, pBottomRight.x),
    y: Math.min(pTopLeft.y, pBottomRight.y),
    width: boxWidth,
    height: boxHeight,
    anchorX: pVisualBottomLeft.x,
    anchorY: pVisualBottomLeft.y,
    drawWidth,
    drawHeight,
    rotateDeg: rotationDeg,
  };
}

export function mapPdfRectToTopLeft(
  pdfRect: PdfBox,
  frameOrWidth: number | PdfPageCoordinateFrame,
  maybeHeight?: number
): { xPct: number; yPct: number; widthPct: number; heightPct: number } {
  const frame = resolvePageCoordinateFrame(frameOrWidth, maybeHeight);
  const corners = [
    mapPdfPointToTopLeft(pdfRect.x, pdfRect.y, frame),
    mapPdfPointToTopLeft(pdfRect.x + pdfRect.width, pdfRect.y, frame),
    mapPdfPointToTopLeft(pdfRect.x, pdfRect.y + pdfRect.height, frame),
    mapPdfPointToTopLeft(pdfRect.x + pdfRect.width, pdfRect.y + pdfRect.height, frame),
  ];
  const minU = Math.min(...corners.map((c) => c.u));
  const maxU = Math.max(...corners.map((c) => c.u));
  const minV = Math.min(...corners.map((c) => c.v));
  const maxV = Math.max(...corners.map((c) => c.v));
  return {
    xPct: minU,
    yPct: minV,
    widthPct: maxU - minU,
    heightPct: maxV - minV,
  };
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
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.load(sourceBytes, { ignoreEncryption: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();

  // Cache embedded signature PNGs by dataUrl so multi-page signatures stay compact
  const sigCache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();

  for (const ann of annotations) {
    const page = pages[ann.pageIndex];
    if (!page) continue;

    // Resolve true visual CropBox (fallback MediaBox) and page /Rotate
    const cropBox = page.getCropBox() ?? page.getMediaBox();
    const frame: PdfPageCoordinateFrame = {
      cropBox: {
        x: cropBox.x,
        y: cropBox.y,
        width: cropBox.width,
        height: cropBox.height,
      },
      rotationDeg: normalizeRotation(page.getRotation().angle),
    };
    const isQuarter = frame.rotationDeg === 90 || frame.rotationDeg === 270;
    const visualH = isQuarter ? frame.cropBox.width : frame.cropBox.height;

    if (ann.type === 'whiteout') {
      const box = mapTopLeftRectToPdf(ann, frame);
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
      const box = mapTopLeftRectToPdf(ann, frame);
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
      const sizePct = size / Math.max(1, visualH);
      lines.forEach((line, idx) => {
        const baselineVPct = ann.yPct + sizePct * (1 + idx * 1.25);
        const pt = mapTopLeftPointToPdf(ann.xPct, baselineVPct, frame);
        page.drawText(line, {
          x: pt.x,
          y: pt.y,
          size,
          font,
          color: rgb(r, g, b),
          rotate: degrees(frame.rotationDeg),
        });
      });
      continue;
    }

    if (ann.type === 'ink') {
      if (ann.points.length < 2) continue;
      const { r, g, b } = hexToRgbNormalized(ann.colorHex);
      for (let i = 1; i < ann.points.length; i++) {
        const p0 = mapTopLeftPointToPdf(ann.points[i - 1].xPct, ann.points[i - 1].yPct, frame);
        const p1 = mapTopLeftPointToPdf(ann.points[i].xPct, ann.points[i].yPct, frame);
        page.drawLine({
          start: { x: p0.x, y: p0.y },
          end: { x: p1.x, y: p1.y },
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
      const box = mapTopLeftRectToPdf(ann, frame);
      page.drawImage(embedded, {
        x: box.anchorX,
        y: box.anchorY,
        width: box.drawWidth,
        height: box.drawHeight,
        rotate: degrees(box.rotateDeg),
      });
    }
  }

  applySqueezePdfMetadata(doc);
  return doc.save({ useObjectStreams: true });
}
