import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { computeNUpSheetSpec, createSlideHandoutPdf } from './pdf-impose';
import {
  commitPdfAnnotations,
  hexToRgbNormalized,
  mapTopLeftRectToPdf,
} from './pdf-edit';

async function makeSlidesPdf(count: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < count; i++) {
    const page = doc.addPage([960, 540]); // 16:9 slide
    page.drawText(`Slide ${i + 1}`);
  }
  return doc.save();
}

test('computeNUpSheetSpec produces accurate grid slots and note areas', () => {
  const twoUp = computeNUpSheetSpec('2-up', true);
  assert.equal(twoUp.slots.length, 2);
  assert.ok(twoUp.slots[0].noteArea && twoUp.slots[0].noteArea.width > 150);

  const fourUp = computeNUpSheetSpec('4-up', false);
  assert.equal(fourUp.slots.length, 4);
  assert.ok(fourUp.sheetWidth > fourUp.sheetHeight);

  const sixUp = computeNUpSheetSpec('6-up', false);
  assert.equal(sixUp.slots.length, 6);
});

test('createSlideHandoutPdf imposes 6 slides into 2 sheets at 4-up', async () => {
  const slides = await makeSlidesPdf(6);
  const res = await createSlideHandoutPdf(slides, {
    preset: '4-up',
    includeBorders: true,
  });
  assert.equal(res.sourcePages, 6);
  assert.equal(res.handoutPages, 2);
});

test('mapTopLeftRectToPdf flips Y coordinate cleanly for pdf-lib bottom-up origin', () => {
  const box = mapTopLeftRectToPdf(
    { xPct: 0.1, yPct: 0.1, widthPct: 0.2, heightPct: 0.1 },
    1000,
    500
  );
  assert.equal(box.x, 100);
  assert.equal(box.width, 200);
  assert.equal(box.height, 50);
  assert.equal(box.y, 400); // 500 - 50 - 50
});

test('hexToRgbNormalized parses short and full hex cleanly', () => {
  const white = hexToRgbNormalized('#fff');
  assert.deepEqual(white, { r: 1, g: 1, b: 1 });
  const amber = hexToRgbNormalized('#E89B3C');
  assert.ok(amber.r > 0.9 && amber.g > 0.5 && amber.b < 0.3);
});

test('commitPdfAnnotations commits text, highlight, whiteout, and ink strokes cleanly', async () => {
  const base = await makeSlidesPdf(1);
  const out = await commitPdfAnnotations(base, [
    {
      id: '1',
      type: 'text',
      pageIndex: 0,
      xPct: 0.1,
      yPct: 0.1,
      text: 'Answer: 42',
      fontSize: 16,
      colorHex: '#181A20',
    },
    {
      id: '2',
      type: 'highlight',
      pageIndex: 0,
      xPct: 0.2,
      yPct: 0.2,
      widthPct: 0.3,
      heightPct: 0.05,
      colorHex: '#FACC15',
    },
    {
      id: '3',
      type: 'whiteout',
      pageIndex: 0,
      xPct: 0.5,
      yPct: 0.5,
      widthPct: 0.2,
      heightPct: 0.05,
      colorHex: '#FFFFFF',
    },
    {
      id: '4',
      type: 'ink',
      pageIndex: 0,
      points: [
        { xPct: 0.1, yPct: 0.8 },
        { xPct: 0.4, yPct: 0.85 },
      ],
      colorHex: '#1D4ED8',
      strokeWidth: 2,
    },
  ]);

  const reloaded = await PDFDocument.load(out);
  assert.equal(reloaded.getPageCount(), 1);
  assert.ok(out.byteLength > 200);
});
