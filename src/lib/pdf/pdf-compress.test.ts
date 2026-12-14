import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { compressPdf } from './pdf-compress';

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const legacySpec = ['pdfjs-dist', 'legacy', 'build', 'pdf.mjs'].join('/');
  const pdfjs = await import(legacySpec);
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
  const doc = await task.promise;
  const parts: string[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const pageText = (tc.items as { str?: string }[])
        .map((it) => it.str || '')
        .join(' ')
        .trim();
      parts.push(pageText);
      page.cleanup();
    }
  } finally {
    await doc.cleanup(false);
    await task.destroy();
  }
  return parts.join('\n');
}

test('P1-5 compressPdf balanced mode preserves extractable text and strips author metadata', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.setTitle('Confidential Exam Form');
  doc.setAuthor('Student Author');
  doc.setSubject('Private Metadata');

  const p1 = doc.addPage([595, 842]);
  p1.drawText('UNIQUE_EXAM_TOKEN_42', { x: 72, y: 720, size: 16, font });
  const p2 = doc.addPage([595, 842]);
  p2.drawText('PAGE_TWO_TEXT_VERIFY', { x: 72, y: 720, size: 16, font });

  const srcBytes = await doc.save({ useObjectStreams: false });
  const beforeText = await extractPdfText(srcBytes);

  const compressed = await compressPdf(srcBytes, {
    mode: 'balanced',
    stripMetadata: true,
  });

  assert.equal(compressed.usedRasterCompression, false);
  assert.equal(compressed.hitTarget, true);

  const reloaded = await PDFDocument.load(compressed.bytes);
  assert.equal(reloaded.getPageCount(), 2);
  assert.ok(!reloaded.getTitle());
  assert.ok(!reloaded.getAuthor());

  const afterText = await extractPdfText(compressed.bytes);
  assert.equal(afterText, beforeText);
  assert.match(afterText, /UNIQUE_EXAM_TOKEN_42/);
  assert.match(afterText, /PAGE_TWO_TEXT_VERIFY/);
});

test('P1-5 compressPdf portal mode hits target without rasterizing when structural optimization already fits under KB limit', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.addPage([595, 842]).drawText('Small form page', { x: 72, y: 720, size: 14, font });
  const srcBytes = await doc.save();

  const res = await compressPdf(srcBytes, {
    mode: 'portal',
    targetKb: 200,
    stripMetadata: true,
  });

  assert.equal(res.hitTarget, true);
  assert.equal(res.usedRasterCompression, false);
  assert.ok(res.compressedBytes <= 200 * 1024);
});
