import { isHeifBytes } from '../image/detect-heic';
import { hasPdfMagicHeader } from '../pdf/pdf-preflight';

export type DroppedBatchRoute =
  | 'images'
  | 'single-pdf'
  | 'merge-pdfs'
  | 'zip'
  | 'unsupported';

export interface ClassifiedDrop {
  route: DroppedBatchRoute;
  pdfFiles: { name: string; type: string; size: number }[];
  imageFiles: { name: string; type: string; size: number }[];
  zipFiles: { name: string; type: string; size: number }[];
}

export function isPdfLike(name: string, type: string): boolean {
  return type.toLowerCase() === 'application/pdf' || name.toLowerCase().endsWith('.pdf');
}

export function isZipLike(name: string, type: string): boolean {
  const t = type.toLowerCase();
  return (
    t === 'application/zip' ||
    t === 'application/x-zip-compressed' ||
    name.toLowerCase().endsWith('.zip')
  );
}

export function isImageLike(name: string, type: string): boolean {
  const t = type.toLowerCase();
  const n = name.toLowerCase();
  return (
    t.startsWith('image/') ||
    n.endsWith('.jpg') ||
    n.endsWith('.jpeg') ||
    n.endsWith('.png') ||
    n.endsWith('.webp') ||
    n.endsWith('.heic') ||
    n.endsWith('.heif') ||
    n.endsWith('.avif') ||
    n.endsWith('.svg') ||
    n.endsWith('.ico')
  );
}

export function classifyDroppedBatch<T extends { name: string; type: string; size: number }>(
  files: T[]
): {
  route: DroppedBatchRoute;
  pdfs: T[];
  images: T[];
  zips: T[];
} {
  const pdfs: T[] = [];
  const images: T[] = [];
  const zips: T[] = [];

  for (const file of files) {
    if (isPdfLike(file.name, file.type)) pdfs.push(file);
    else if (isZipLike(file.name, file.type)) zips.push(file);
    else if (isImageLike(file.name, file.type)) images.push(file);
  }

  return finalizeClassification(pdfs, images, zips);
}

function finalizeClassification<T>(pdfs: T[], images: T[], zips: T[]): {
  route: DroppedBatchRoute;
  pdfs: T[];
  images: T[];
  zips: T[];
} {
  if (pdfs.length === 1 && images.length === 0 && zips.length === 0) {
    return { route: 'single-pdf', pdfs, images, zips };
  }

  if (pdfs.length >= 2 || (pdfs.length >= 1 && images.length >= 1)) {
    return { route: 'merge-pdfs', pdfs, images, zips };
  }

  if (zips.length >= 1 && pdfs.length === 0 && images.length === 0) {
    return { route: 'zip', pdfs, images, zips };
  }

  if (images.length >= 1) {
    return { route: 'images', pdfs, images, zips };
  }

  return { route: 'unsupported', pdfs, images, zips };
}

/**
 * Magic-byte aware batch classifier (handles Windows/Android files sent as application/octet-stream or empty MIME).
 */
export async function classifyDroppedBatchWithMagic(files: File[]): Promise<{
  route: DroppedBatchRoute;
  pdfs: File[];
  images: File[];
  zips: File[];
}> {
  const pdfs: File[] = [];
  const images: File[] = [];
  const zips: File[] = [];

  for (const file of files) {
    if (isPdfLike(file.name, file.type)) {
      pdfs.push(file);
      continue;
    }
    if (isZipLike(file.name, file.type)) {
      zips.push(file);
      continue;
    }
    if (isImageLike(file.name, file.type)) {
      images.push(file);
      continue;
    }

    // Fall back to magic bytes when extension/MIME is missing or octet-stream
    try {
      const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
      if (hasPdfMagicHeader(head)) {
        pdfs.push(file);
      } else if (await isHeifBytes(head)) {
        images.push(file);
      }
    } catch {
      // Ignore unreadable metadata
    }
  }

  return finalizeClassification(pdfs, images, zips);
}
