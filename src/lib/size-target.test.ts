import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DPI_LADDER,
  MAX_ITERATIONS,
  MIN_QUALITY,
  boundedSizeTargetSearch,
} from './size-target';

test('P0-4 terminates on trivially reachable target quickly (<= MAX_ITERATIONS * DPI_LADDER.length)', async () => {
  let evals = 0;
  const start = Date.now();
  const res = await boundedSizeTargetSearch<string>({
    targetBytes: 50_000,
    encode: async (dpi, quality) => {
      evals++;
      // Even at 200 DPI + max quality -> 18 KB
      const bytes = Math.round((dpi / 200) * quality * 18_000);
      return { payload: `${dpi}@${quality.toFixed(2)}`, bytes };
    },
  });

  assert.equal(res.status, 'hit');
  assert.ok(evals <= MAX_ITERATIONS * DPI_LADDER.length);
  assert.ok(evals <= 3, `expected early hit on trivially reachable target, got ${evals}`);
  assert.ok(Date.now() - start < 5000);
});

test('P0-4 converges via bisection on borderline target within strict iteration bounds', async () => {
  let evals = 0;
  const start = Date.now();
  const targetBytes = 40_000;

  const res = await boundedSizeTargetSearch<number>({
    targetBytes,
    encode: async (dpi, quality) => {
      evals++;
      const bytes = Math.round((dpi / 200) * quality * 90_000);
      return { payload: bytes, bytes };
    },
  });

  assert.equal(res.status, 'hit');
  if (res.status === 'hit') {
    assert.ok(res.bytes <= targetBytes);
    assert.ok(res.iterations <= MAX_ITERATIONS * DPI_LADDER.length);
  }
  assert.ok(evals <= MAX_ITERATIONS * DPI_LADDER.length);
  assert.ok(Date.now() - start < 5000);
});

test('P0-4 handles impossible target cleanly without infinite loop and emits actionable suggestion', async () => {
  let evals = 0;
  const start = Date.now();

  const res = await boundedSizeTargetSearch<string>({
    targetBytes: 20_480, // 20 KB
    impossibleSuggestion:
      "20 KB can't be reached at this size. Crop tighter, or switch the signature to black-and-white — that usually gets there.",
    encode: async (dpi, quality) => {
      evals++;
      // Even at MIN_QUALITY and lowest DPI -> ~65 KB
      const bytes = Math.round(55_000 + (dpi / 200) * quality * 90_000);
      assert.ok(quality >= MIN_QUALITY - 1e-6);
      return { payload: `${dpi}:${quality}`, bytes };
    },
  });

  assert.equal(res.status, 'impossible');
  if (res.status === 'impossible') {
    assert.ok(res.smallestAchievable > 20_480);
    assert.match(res.suggestion, /Crop tighter|black-and-white/i);
  }
  // Because minQ fails fast on each DPI step, an impossible target terminates in <= DPI_LADDER.length!
  assert.ok(evals <= MAX_ITERATIONS * DPI_LADDER.length);
  assert.ok(Date.now() - start < 5000);
});

test('P0-4 returns best-effort when smallest achievable is slightly above target', async () => {
  const targetBytes = 50_000;
  const res = await boundedSizeTargetSearch<string>({
    targetBytes,
    encode: async () => ({ payload: 'close', bytes: 54_000 }),
  });

  assert.equal(res.status, 'best-effort');
  if (res.status === 'best-effort') {
    assert.equal(res.shortfallBytes, 4_000);
    assert.equal(res.bytes, 54_000);
  }
});

test('P0-4 respects AbortSignal immediately to allow user cancellation', async () => {
  const controller = new AbortController();
  let calls = 0;

  await assert.rejects(
    () =>
      boundedSizeTargetSearch<string>({
        targetBytes: 10_000,
        signal: controller.signal,
        encode: async () => {
          calls++;
          controller.abort();
          return { payload: 'x', bytes: 80_000 };
        },
      }),
    (err: unknown) => err instanceof DOMException && err.name === 'AbortError'
  );
  assert.equal(calls, 1);
});
