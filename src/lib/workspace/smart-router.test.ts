import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyDroppedBatch } from './smart-router';

test('classifyDroppedBatch routes images, single PDF, mixed PDFs, and ZIPs cleanly', () => {
  const imgs = classifyDroppedBatch([
    { name: 'photo.jpg', type: 'image/jpeg', size: 100 },
    { name: 'logo.png', type: 'image/png', size: 120 },
  ]);
  assert.equal(imgs.route, 'images');

  const singlePdf = classifyDroppedBatch([
    { name: 'report.pdf', type: 'application/pdf', size: 500 },
  ]);
  assert.equal(singlePdf.route, 'single-pdf');

  const mixed = classifyDroppedBatch([
    { name: 'cover.pdf', type: 'application/pdf', size: 200 },
    { name: 'diagram.png', type: 'image/png', size: 150 },
  ]);
  assert.equal(mixed.route, 'merge-pdfs');

  const twoPdfs = classifyDroppedBatch([
    { name: 'a.pdf', type: '', size: 100 },
    { name: 'b.pdf', type: 'application/pdf', size: 100 },
  ]);
  assert.equal(twoPdfs.route, 'merge-pdfs');

  const zip = classifyDroppedBatch([
    { name: 'submission.zip', type: 'application/zip', size: 400 },
  ]);
  assert.equal(zip.route, 'zip');
});
