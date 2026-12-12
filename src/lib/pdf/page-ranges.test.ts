import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeImagePagePlacement,
  parsePageRanges,
  splitEveryN,
} from './page-ranges';

test('parsePageRanges parses single pages, ranges, and deduplicates in order', () => {
  const res = parsePageRanges('1-3, 5, 2, 7-8', 10);
  assert.equal(res.error, undefined);
  assert.deepEqual(res.pages, [1, 2, 3, 5, 7, 8]);
});

test('parsePageRanges handles reversed range cleanly', () => {
  const res = parsePageRanges('5-3', 6);
  assert.equal(res.error, undefined);
  assert.deepEqual(res.pages, [3, 4, 5]);
});

test('parsePageRanges rejects out-of-bounds or invalid syntax with clear message', () => {
  const oob = parsePageRanges('1-12', 8);
  assert.deepEqual(oob.pages, []);
  assert.match(oob.error || '', /1–8/);

  const bad = parsePageRanges('1..4', 8);
  assert.deepEqual(bad.pages, []);
  assert.match(bad.error || '', /not valid/i);
});

test('splitEveryN chunks pages evenly with remainder', () => {
  assert.deepEqual(splitEveryN(7, 3), [
    [1, 2, 3],
    [4, 5, 6],
    [7],
  ]);
});

test('computeImagePagePlacement keeps orientation aligned on A4', () => {
  const landscape = computeImagePagePlacement(1600, 900, 'a4', 24);
  assert.ok(landscape.pageWidth > landscape.pageHeight);
  assert.ok(landscape.drawWidth <= landscape.pageWidth - 48 + 0.01);

  const fit = computeImagePagePlacement(1200, 800, 'fit');
  assert.equal(fit.pageWidth, 1200);
  assert.equal(fit.pageHeight, 800);
  assert.equal(fit.drawX, 0);
});
