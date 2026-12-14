import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageMagicKind,
  isHeifLike,
  parseFtypBrand,
} from './detect-heic';

function makeFtypBlob(brand: string, mime = 'application/octet-stream'): File {
  const buf = new Uint8Array(16);
  buf[3] = 0x18;
  buf[4] = 0x66; // 'f'
  buf[5] = 0x74; // 't'
  buf[6] = 0x79; // 'y'
  buf[7] = 0x70; // 'p'
  for (let i = 0; i < 4; i++) {
    buf[8 + i] = brand.charCodeAt(i);
  }
  return new File([buf], 'photo.dat', { type: mime });
}

test('P0-1 parseFtypBrand and isHeifLike detect HEIC, HEIF, mif1, and AVIF regardless of empty/octet MIME', async () => {
  for (const brand of ['heic', 'heix', 'mif1', 'msf1', 'hevc', 'avif', 'avis']) {
    const file = makeFtypBlob(brand, '');
    assert.equal(await isHeifLike(file), true, `Expected ${brand} to match`);
  }

  const avifFile = makeFtypBlob('avif', 'application/octet-stream');
  const heicFile = makeFtypBlob('heic', 'application/octet-stream');
  assert.equal(
    detectImageMagicKind(new Uint8Array(await avifFile.arrayBuffer())),
    'avif'
  );
  assert.equal(
    detectImageMagicKind(new Uint8Array(await heicFile.arrayBuffer())),
    'heic'
  );
});

test('P0-1 isHeifLike rejects JPEG, PNG, MP4 video, and truncated blobs cleanly', async () => {
  const jpg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])], 'a.jpg');
  const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])], 'a.png');
  const mp4 = makeFtypBlob('mp42', 'video/mp4');
  const tiny = new File([new Uint8Array([1, 2, 3])], 'corrupt.heic');

  assert.equal(await isHeifLike(jpg), false);
  assert.equal(await isHeifLike(png), false);
  assert.equal(await isHeifLike(mp4), false);
  assert.equal(await isHeifLike(tiny), false);
  assert.equal(parseFtypBrand(new Uint8Array([1, 2, 3])), null);
});
