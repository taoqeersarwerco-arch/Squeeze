import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  computeNUpSheetSpec,
  createSlideHandoutPdf,
  type NUpSlotRect,
} from './pdf-impose';

function rectsOverlap(a: NUpSlotRect, b: NUpSlotRect): boolean {
  const eps = 0.01;
  if (a.x + a.width <= b.x + eps || b.x + b.width <= a.x + eps) return false;
  if (a.y + a.height <= b.y + eps || b.y + b.height <= a.y + eps) return false;
  return true;
}

test('P1-5 computeNUpSheetSpec guarantees non-overlapping slots within margins across 2/4/6-up', () => {
  for (const preset of ['2-up', '4-up', '6-up'] as const) {
    const spec = computeNUpSheetSpec(preset, preset === '2-up');
    const margin = 28;

    for (let i = 0; i < spec.slots.length; i++) {
      const s = spec.slots[i];
      assert.ok(s.x >= margin - 0.01);
      assert.ok(s.y >= margin - 0.01);
      assert.ok(s.x + s.width <= spec.sheetWidth - margin + 0.01);
      assert.ok(s.y + s.height <= spec.sheetHeight - margin + 0.01);

      for (let j = i + 1; j < spec.slots.length; j++) {
        assert.equal(
          rectsOverlap(s, spec.slots[j]),
          false,
          `${preset} slots ${i} and ${j} overlap`
        );
      }

      if (s.noteArea) {
        assert.equal(rectsOverlap(s, s.noteArea), false, 'slide and note area overlap');
        assert.ok(s.noteArea.x + s.noteArea.width <= spec.sheetWidth - margin + 0.01);
      }
    }
  }

  // Row-major top-to-bottom, left-to-right ordering on 4-up
  const fourUp = computeNUpSheetSpec('4-up', false);
  assert.equal(fourUp.slots.length, 4);
  assert.ok(fourUp.slots[0].x < fourUp.slots[1].x);
  assert.ok(fourUp.slots[0].y > fourUp.slots[2].y);
});

test('P1-5 createSlideHandoutPdf enforces exact handout page counts for 7 slides', async () => {
  const src = await PDFDocument.create();
  const font = await src.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= 7; i++) {
    const page = src.addPage([720, 405]);
    page.drawText(`Slide ${i}`, { x: 40, y: 200, size: 28, font });
  }
  const srcBytes = await src.save();

  const res2 = await createSlideHandoutPdf(srcBytes, { preset: '2-up', includeNoteLines: true });
  assert.equal(res2.sourcePages, 7);
  assert.equal(res2.handoutPages, 4);

  const res4 = await createSlideHandoutPdf(srcBytes, { preset: '4-up', includeBorders: true });
  assert.equal(res4.handoutPages, 2);

  const res6 = await createSlideHandoutPdf(srcBytes, { preset: '6-up', includeBorders: false });
  assert.equal(res6.handoutPages, 2);

  const reloaded = await PDFDocument.load(res4.bytes);
  assert.equal(reloaded.getPageCount(), 2);
});
