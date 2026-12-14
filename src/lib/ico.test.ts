import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIcoFile } from './ico';

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function makeFakePngChunk(size: number, payloadLen: number): Uint8Array {
  const bytes = new Uint8Array(payloadLen);
  bytes.set(PNG_SIG, 0);
  // Encode recognizable size marker in payload
  bytes[8] = size & 0xff;
  bytes[payloadLen - 1] = size & 0xff;
  return bytes;
}

test('P1-5 buildIcoFile encodes byte-exact ICO header, offsets, 256->0 convention, and embedded frames', () => {
  const sizes = [16, 32, 48, 64, 128, 256];
  const frames = sizes.map((sz, idx) => ({
    width: sz,
    height: sz,
    pngData: makeFakePngChunk(sz, 32 + idx * 17),
  }));

  const ico = buildIcoFile(frames);
  const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);

  // 6-byte ICO header
  assert.equal(view.getUint16(0, true), 0); // reserved
  assert.equal(view.getUint16(2, true), 1); // type 1 = ICO icon resource
  assert.equal(view.getUint16(4, true), 6); // 6 images

  let expectedOffset = 6 + 6 * 16;
  for (let i = 0; i < sizes.length; i++) {
    const entry = 6 + i * 16;
    const expectedDimByte = sizes[i] >= 256 ? 0 : sizes[i];
    assert.equal(view.getUint8(entry + 0), expectedDimByte);
    assert.equal(view.getUint8(entry + 1), expectedDimByte);
    assert.equal(view.getUint8(entry + 2), 0); // truecolor
    assert.equal(view.getUint8(entry + 3), 0); // reserved
    assert.equal(view.getUint16(entry + 4, true), 1); // planes
    assert.equal(view.getUint16(entry + 6, true), 32); // 32 bpp
    assert.equal(view.getUint32(entry + 8, true), frames[i].pngData.length);
    assert.equal(view.getUint32(entry + 12, true), expectedOffset);

    // Embedded frame slice starts cleanly with PNG signature + marker
    const slice = ico.subarray(expectedOffset, expectedOffset + frames[i].pngData.length);
    assert.deepEqual(Array.from(slice.subarray(0, 8)), PNG_SIG);
    assert.equal(slice[8], sizes[i] & 0xff);
    expectedOffset += frames[i].pngData.length;
  }

  assert.equal(ico.byteLength, expectedOffset);
});

test('P1-5 buildIcoFile rejects empty frame arrays cleanly', () => {
  assert.throws(() => buildIcoFile([]), /At least one frame/);
});
