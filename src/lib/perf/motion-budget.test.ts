import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beginWorkerJob,
  computeMedianFps,
  getActiveWorkerJobCount,
  MIN_ACCEPTABLE_SHADER_FPS,
  shouldEnableShader,
  subscribeWorkerJobs,
} from './motion-budget';

test('P1-4 computeMedianFps computes accurate FPS and identifies sub-40 devices', () => {
  const smooth60 = Array.from({ length: 30 }, () => 16.67);
  assert.ok(computeMedianFps(smooth60) >= 59);

  // 35ms median frame duration ~= 28.6 fps (< 40 threshold)
  const slowDevice = [33, 35, 36, 40, 34, 35, 38];
  const fps = computeMedianFps(slowDevice);
  assert.ok(fps < MIN_ACCEPTABLE_SHADER_FPS);
});

test('P1-4 worker job refcounter pauses shader idempotently', () => {
  const seenCounts: number[] = [];
  const unsub = subscribeWorkerJobs((n) => seenCounts.push(n));

  const end1 = beginWorkerJob();
  const end2 = beginWorkerJob();
  assert.equal(getActiveWorkerJobCount(), 2);

  // Idempotent release check
  end1();
  end1();
  assert.equal(getActiveWorkerJobCount(), 1);
  end2();
  assert.equal(getActiveWorkerJobCount(), 0);

  unsub();
  assert.deepEqual(seenCounts, [0, 1, 2, 1, 0]);
});

test('P1-4 shouldEnableShader respects saveData, reduced motion, and degraded persistence', () => {
  assert.equal(
    shouldEnableShader({
      saveData: false,
      osReducedMotion: false,
      userReducedMotion: false,
      autoDegraded: false,
    }),
    true
  );
  assert.equal(
    shouldEnableShader({
      saveData: true,
      osReducedMotion: false,
      userReducedMotion: false,
      autoDegraded: false,
    }),
    false
  );
  assert.equal(
    shouldEnableShader({
      saveData: false,
      osReducedMotion: false,
      userReducedMotion: true,
      autoDegraded: false,
    }),
    false
  );
  assert.equal(
    shouldEnableShader({
      saveData: false,
      osReducedMotion: false,
      userReducedMotion: false,
      autoDegraded: true,
    }),
    false
  );
});
