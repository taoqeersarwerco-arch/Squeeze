import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSsim, extractLuma, getSsimLabel } from './ssim';

function makePatternRgba(w: number, h: number, fn: (x: number, y: number) => [number, number, number]): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = fn(x, y);
      const idx = (y * w + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

test('P1-5 computeSsim scores identical images at 1.0 and degraded images in expected bands', () => {
  const w = 32;
  const h = 32;
  const orig = makePatternRgba(w, h, (x, y) => [
    Math.min(255, x * 8),
    Math.min(255, y * 8),
    ((x + y) * 4) % 256,
  ]);
  const lumaA = extractLuma(orig, w, h);
  assert.equal(computeSsim(lumaA, lumaA, w, h), 1);
  assert.equal(getSsimLabel(1).label, 'Visually Identical');

  // Mild noise / compression loss
  const mild = makePatternRgba(w, h, (x, y) => [
    Math.min(255, Math.max(0, x * 8 + ((x % 2) * 8 - 4))),
    Math.min(255, Math.max(0, y * 8 + ((y % 2) * 8 - 4))),
    ((x + y) * 4) % 256,
  ]);
  const lumaMild = extractLuma(mild, w, h);
  const mildScore = computeSsim(lumaA, lumaMild, w, h);
  assert.ok(mildScore > 0.9 && mildScore < 1, `Expected mild SSIM in (0.9, 1), got ${mildScore}`);

  // Severe inversion / structural distortion falls below acceptable quality gate
  const inverted = makePatternRgba(w, h, (x, y) => [
    255 - Math.min(255, x * 8),
    255 - Math.min(255, y * 8),
    255 - (((x + y) * 4) % 256),
  ]);
  const lumaInv = extractLuma(inverted, w, h);
  const invScore = computeSsim(lumaA, lumaInv, w, h);
  assert.ok(invScore < 0.5, `Expected heavy distortion SSIM < 0.5, got ${invScore}`);
  assert.equal(getSsimLabel(invScore).scoreClass, 'poor');
});
