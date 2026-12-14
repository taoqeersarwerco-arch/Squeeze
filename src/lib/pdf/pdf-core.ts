import { computeImagePagePlacement, type PagePaperPreset } from './page-ranges';
import { decodeNormalizedBitmap } from '../image/heic-decode';

export type MergeSourceItem =
  | {
      kind: 'pdf';
      name: string;
      bytes: Uint8Array;
    }
  | {
      kind: 'image';
      name: string;
      bytes: Uint8Array;
      isPng: boolean;
      width: number;
      height: number;
    };

export type OrganizedPageOp =
  | {
      type: 'page';
      sourceIndex: number;
      rotationDelta: number;
    }
  | {
      type: 'blank';
      width: number;
      height: number;
    };

async function getPdfLib() {
  return import('pdf-lib');
}

export function applySqueezePdfMetadata(doc: {
  setTitle: (v: string) => void;
  setAuthor: (v: string) => void;
  setSubject: (v: string) => void;
  setCreator: (v: string) => void;
  setProducer: (v: string) => void;
  setKeywords: (v: string[]) => void;
}): void {
  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setCreator('Squeeze');
  doc.setProducer('Squeeze');
}

export async function getPdfPageCount(bytes: ArrayBuffer | Uint8Array): Promise<number> {
  const { PDFDocument } = await getPdfLib();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return doc.getPageCount();
}

export async function extractPdfPages(
  bytes: ArrayBuffer | Uint8Array,
  oneBasedPages: number[]
): Promise<Uint8Array> {
  const { PDFDocument } = await getPdfLib();
  const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const total = srcDoc.getPageCount();
  const validIndices = oneBasedPages
    .filter((p) => Number.isInteger(p) && p >= 1 && p <= total)
    .map((p) => p - 1);

  if (validIndices.length === 0) {
    throw new Error('No valid pages selected.');
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, validIndices);
  for (const page of copied) {
    outDoc.addPage(page);
  }
  applySqueezePdfMetadata(outDoc);
  return outDoc.save({ useObjectStreams: true });
}

export async function splitPdfIntoGroups(
  bytes: ArrayBuffer | Uint8Array,
  groups: number[][]
): Promise<Uint8Array[]> {
  const { PDFDocument } = await getPdfLib();
  const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const total = srcDoc.getPageCount();
  const outputs: Uint8Array[] = [];

  for (const group of groups) {
    const validIndices = group
      .filter((p) => Number.isInteger(p) && p >= 1 && p <= total)
      .map((p) => p - 1);
    if (validIndices.length === 0) continue;

    const chunkDoc = await PDFDocument.create();
    const copied = await chunkDoc.copyPages(srcDoc, validIndices);
    for (const page of copied) {
      chunkDoc.addPage(page);
    }
    outputs.push(await chunkDoc.save({ useObjectStreams: true }));
  }

  return outputs;
}

export async function rebuildPdfWithPageOps(
  bytes: ArrayBuffer | Uint8Array,
  ops: OrganizedPageOp[]
): Promise<Uint8Array> {
  if (ops.length === 0) {
    throw new Error('Add at least one page before saving.');
  }

  const { PDFDocument, degrees } = await getPdfLib();
  const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const total = srcDoc.getPageCount();
  const outDoc = await PDFDocument.create();

  for (const op of ops) {
    if (op.type === 'blank') {
      outDoc.addPage([Math.max(72, op.width), Math.max(72, op.height)]);
      continue;
    }

    if (op.sourceIndex < 0 || op.sourceIndex >= total) continue;
    const [copied] = await outDoc.copyPages(srcDoc, [op.sourceIndex]);
    const currentAngle = copied.getRotation().angle;
    const normalized = (((currentAngle + op.rotationDelta) % 360) + 360) % 360;
    copied.setRotation(degrees(normalized));
    outDoc.addPage(copied);
  }

  if (outDoc.getPageCount() === 0) {
    throw new Error('No pages remained after edits.');
  }

  applySqueezePdfMetadata(outDoc);
  return outDoc.save({ useObjectStreams: true });
}

export async function mergeInputsToPdf(
  items: MergeSourceItem[],
  paperPreset: PagePaperPreset = 'a4'
): Promise<Uint8Array> {
  if (items.length === 0) {
    throw new Error('Add at least one PDF or photo to combine.');
  }

  const { PDFDocument } = await getPdfLib();
  const outDoc = await PDFDocument.create();

  for (const item of items) {
    if (item.kind === 'pdf') {
      const srcDoc = await PDFDocument.load(item.bytes, { ignoreEncryption: false });
      const copied = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
      for (const page of copied) {
        outDoc.addPage(page);
      }
      continue;
    }

    const embedded = item.isPng
      ? await outDoc.embedPng(item.bytes)
      : await outDoc.embedJpg(item.bytes);

    const w = item.width > 0 ? item.width : embedded.width;
    const h = item.height > 0 ? item.height : embedded.height;
    const placement = computeImagePagePlacement(w, h, paperPreset);
    const page = outDoc.addPage([placement.pageWidth, placement.pageHeight]);
    page.drawImage(embedded, {
      x: placement.drawX,
      y: placement.drawY,
      width: placement.drawWidth,
      height: placement.drawHeight,
    });
  }

  applySqueezePdfMetadata(outDoc);
  return outDoc.save({ useObjectStreams: true });
}

export async function imagesToPdf(
  images: { bytes: Uint8Array; isPng: boolean; width: number; height: number }[],
  paperPreset: PagePaperPreset = 'a4',
  marginPt = 24
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error('Choose at least one image first.');
  }

  const { PDFDocument } = await getPdfLib();
  const outDoc = await PDFDocument.create();

  for (const img of images) {
    const embedded = img.isPng
      ? await outDoc.embedPng(img.bytes)
      : await outDoc.embedJpg(img.bytes);
    const w = img.width > 0 ? img.width : embedded.width;
    const h = img.height > 0 ? img.height : embedded.height;
    const placement = computeImagePagePlacement(w, h, paperPreset, marginPt);
    const page = outDoc.addPage([placement.pageWidth, placement.pageHeight]);
    page.drawImage(embedded, {
      x: placement.drawX,
      y: placement.drawY,
      width: placement.drawWidth,
      height: placement.drawHeight,
    });
  }

  applySqueezePdfMetadata(outDoc);
  return outDoc.save({ useObjectStreams: true });
}

export async function structurallyOptimizePdf(
  bytes: ArrayBuffer | Uint8Array,
  stripMetadata = true
): Promise<Uint8Array> {
  const { PDFDocument } = await getPdfLib();
  const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  for (const page of copied) {
    outDoc.addPage(page);
  }

  if (stripMetadata) {
    applySqueezePdfMetadata(outDoc);
  }

  return outDoc.save({ useObjectStreams: true, addDefaultPage: false });
}

/**
 * Browser helper: converts any browser image File (JPG, PNG, WebP, HEIC, AVIF, etc.)
 * into clean JPEG or PNG bytes ready for pdf-lib embedding, enforcing canvas ceilings & bitmap cleanup.
 */
export async function normalizeImageFileForPdf(file: File): Promise<{
  bytes: Uint8Array;
  isPng: boolean;
  width: number;
  height: number;
}> {
  const type = file.type.toLowerCase();
  const nameLower = file.name.toLowerCase();
  const isNativeJpeg =
    type === 'image/jpeg' || type === 'image/jpg' || nameLower.endsWith('.jpg') || nameLower.endsWith('.jpeg');
  const isNativePng = type === 'image/png' || nameLower.endsWith('.png');

  const { bitmap } = await decodeNormalizedBitmap(file);
  const width = bitmap.width;
  const height = bitmap.height;

  try {
    if (isNativeJpeg) {
      const raw = new Uint8Array(await file.arrayBuffer());
      return { bytes: raw, isPng: false, width, height };
    }

    if (isNativePng) {
      const raw = new Uint8Array(await file.arrayBuffer());
      return { bytes: raw, isPng: true, width, height };
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not prepare image for PDF embedding.');
      }
      ctx.drawImage(bitmap, 0, 0);

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (!pngBlob) {
        throw new Error(`Could not convert ${file.name} into PDF image bytes.`);
      }
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      return { bytes: pngBytes, isPng: true, width, height };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    bitmap.close();
  }
}
