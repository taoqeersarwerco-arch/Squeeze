import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import {
  extractPdfPages,
  getPdfPageCount,
  mergeInputsToPdf,
  rebuildPdfWithPageOps,
  splitPdfIntoGroups,
  structurallyOptimizePdf,
} from './pdf-core';

async function makeSamplePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Page ${i + 1}`);
  }
  return doc.save();
}

test('extractPdfPages pulls exact page subset', async () => {
  const src = await makeSamplePdf(5);
  const extracted = await extractPdfPages(src, [2, 4, 5]);
  assert.equal(await getPdfPageCount(extracted), 3);
});

test('splitPdfIntoGroups produces independent PDFs matching chunk counts', async () => {
  const src = await makeSamplePdf(5);
  const chunks = await splitPdfIntoGroups(src, [
    [1, 2],
    [3, 4],
    [5],
  ]);
  assert.equal(chunks.length, 3);
  assert.equal(await getPdfPageCount(chunks[0]), 2);
  assert.equal(await getPdfPageCount(chunks[2]), 1);
});

test('rebuildPdfWithPageOps rotates, duplicates, inserts blank, and removes pages', async () => {
  const src = await makeSamplePdf(3);
  const rebuilt = await rebuildPdfWithPageOps(src, [
    { type: 'page', sourceIndex: 2, rotationDelta: 90 },
    { type: 'blank', width: 400, height: 600 },
    { type: 'page', sourceIndex: 0, rotationDelta: 180 },
  ]);
  const outDoc = await PDFDocument.load(rebuilt);
  assert.equal(outDoc.getPageCount(), 3);
  assert.equal(outDoc.getPage(0).getRotation().angle, 90);
  assert.equal(outDoc.getPage(2).getRotation().angle, 180);
});

test('mergeInputsToPdf combines multiple PDFs cleanly', async () => {
  const pdfA = await makeSamplePdf(2);
  const pdfB = await makeSamplePdf(3);
  const merged = await mergeInputsToPdf([
    { kind: 'pdf', name: 'a.pdf', bytes: pdfA },
    { kind: 'pdf', name: 'b.pdf', bytes: pdfB },
  ]);
  assert.equal(await getPdfPageCount(merged), 5);
});

test('structurallyOptimizePdf clears private metadata when requested', async () => {
  const doc = await PDFDocument.create();
  doc.addPage([300, 300]);
  doc.setAuthor('Private Student Name');
  doc.setTitle('Secret Draft');
  const raw = await doc.save();

  const cleaned = await structurallyOptimizePdf(raw, true);
  const loaded = await PDFDocument.load(cleaned, { updateMetadata: false });
  assert.equal(loaded.getAuthor() ?? '', '');
  assert.equal(loaded.getTitle() ?? '', '');
  assert.equal(loaded.getCreator(), 'Squeeze');
  assert.equal(loaded.getProducer(), 'Squeeze');
});
