import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMemoryAwarePoolSize,
  fitDimensionsToCanvasArea,
} from './canvas-limits';

test('P0-5 fitDimensionsToCanvasArea downscales oversized dimensions strictly within ceiling', () => {
  // 8000x6000 = 48M px -> exceeds iOS 16.77M ceiling
  const fitted = fitDimensionsToCanvasArea(8000, 6000, 16_777_216);
  assert.equal(fitted.scaled, true);
  assert.ok(fitted.width * fitted.height <= 16_777_216);
  assert.ok(fitted.width > 4000);
  // Preserves aspect ratio ~ 4:3
  const origRatio = 8000 / 6000;
  const fittedRatio = fitted.width / fitted.height;
  assert.ok(Math.abs(origRatio - fittedRatio) < 0.01);
});

test('P0-5 fitDimensionsToCanvasArea leaves safe dimensions untouched', () => {
  const untouched = fitDimensionsToCanvasArea(1920, 1080, 16_777_216);
  assert.equal(untouched.scaled, false);
  assert.equal(untouched.width, 1920);
  assert.equal(untouched.height, 1080);
});

test('P0-5 computeMemoryAwarePoolSize caps 8-core 3GB budget Android to <= 2 workers', () => {
  const budgetAndroid = computeMemoryAwarePoolSize({
    hardwareConcurrency: 8,
    deviceMemoryGb: 3,
    isMobile: true,
  });
  assert.equal(budgetAndroid, 2);

  const ultraLowRam = computeMemoryAwarePoolSize({
    hardwareConcurrency: 8,
    deviceMemoryGb: 2,
    isMobile: true,
  });
  assert.equal(ultraLowRam, 1);

  const workstation = computeMemoryAwarePoolSize({
    hardwareConcurrency: 16,
    deviceMemoryGb: 16,
    isMobile: false,
  });
  assert.equal(workstation, 4);
});
