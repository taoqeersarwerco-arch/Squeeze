const HEIF_BRANDS = new Set([
  'heic',
  'heix',
  'heim',
  'heis',
  'hevc',
  'hevx',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
  'avif',
  'avis',
]);

const HEIC_ONLY_BRANDS = new Set([
  'heic',
  'heix',
  'heim',
  'heis',
  'hevc',
  'hevx',
  'hevm',
  'hevs',
  'mif1',
  'msf1',
]);

/**
 * Extracts ISO BMFF major brand from the first >=12 bytes (`ftyp<brand>`).
 */
export function parseFtypBrand(head: Uint8Array): string | null {
  if (head.length < 12) return null;
  // bytes 4-7 must be 'ftyp'
  if (
    head[4] !== 0x66 ||
    head[5] !== 0x74 ||
    head[6] !== 0x79 ||
    head[7] !== 0x70
  ) {
    return null;
  }
  return String.fromCharCode(head[8], head[9], head[10], head[11]).toLowerCase();
}

export function detectImageMagicKind(head: Uint8Array): 'heic' | 'avif' | 'jpg' | 'png' | 'webp' | null {
  const brand = parseFtypBrand(head);
  if (brand) {
    if (brand === 'avif' || brand === 'avis') return 'avif';
    if (HEIC_ONLY_BRANDS.has(brand)) return 'heic';
  }
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return 'jpg';
  }
  if (
    head.length >= 8 &&
    head[0] === 0x89 &&
    head[1] === 0x50 &&
    head[2] === 0x4e &&
    head[3] === 0x47
  ) {
    return 'png';
  }
  if (
    head.length >= 12 &&
    head[0] === 0x52 &&
    head[1] === 0x49 &&
    head[2] === 0x46 &&
    head[3] === 0x46 &&
    head[8] === 0x57 &&
    head[9] === 0x45 &&
    head[10] === 0x42 &&
    head[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

export function isHeifBytes(head: Uint8Array): boolean {
  const brand = parseFtypBrand(head);
  return brand !== null && HEIF_BRANDS.has(brand);
}

export async function isHeifLike(file: Blob): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  return isHeifBytes(head);
}

export async function isHeicContainer(file: Blob): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const brand = parseFtypBrand(head);
  return brand !== null && HEIC_ONLY_BRANDS.has(brand);
}
