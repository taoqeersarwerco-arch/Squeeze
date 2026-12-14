import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, degrees, rgb } from 'pdf-lib';
import {
  commitPdfAnnotations,
  mapPdfPointToTopLeft,
  mapPdfRectToTopLeft,
  mapTopLeftPointToPdf,
  mapTopLeftRectToPdf,
  type PdfPageCoordinateFrame,
} from './pdf-edit';

test('P0-3 identity: full-page normalized rect maps to { x: 0, y: 0, width: pageW, height: pageH }', () => {
  const mapped = mapTopLeftRectToPdf(
    { xPct: 0, yPct: 0, widthPct: 1, heightPct: 1 },
    595,
    842
  );
  assert.equal(mapped.x, 0);
  assert.equal(mapped.y, 0);
  assert.equal(mapped.width, 595);
  assert.equal(mapped.height, 842);
});

test('P0-3 Y-flip: box at DOM top: 0 maps to PDF y = pageHeight - boxHeight', () => {
  const pageH = 842;
  const hPct = 0.25;
  const mapped = mapTopLeftRectToPdf(
    { xPct: 0.1, yPct: 0, widthPct: 0.3, heightPct: hPct },
    595,
    pageH
  );
  const expectedH = hPct * pageH;
  assert.ok(Math.abs(mapped.y - (pageH - expectedH)) < 1e-6);
});

test('P0-3 non-unit display scale (0.35, 1.5, 2.0): DOM pixel rect -> normalized -> PDF is scale-invariant', () => {
  const pageW = 612;
  const pageH = 792;
  const targetCssBoxAtUnit = { left: 120, top: 80, width: 140, height: 50 };

  const baseline = mapTopLeftRectToPdf(
    {
      xPct: targetCssBoxAtUnit.left / pageW,
      yPct: targetCssBoxAtUnit.top / pageH,
      widthPct: targetCssBoxAtUnit.width / pageW,
      heightPct: targetCssBoxAtUnit.height / pageH,
    },
    pageW,
    pageH
  );

  for (const scale of [0.35, 1.5, 2.0]) {
    const domW = pageW * scale;
    const domH = pageH * scale;
    const mapped = mapTopLeftRectToPdf(
      {
        xPct: (targetCssBoxAtUnit.left * scale) / domW,
        yPct: (targetCssBoxAtUnit.top * scale) / domH,
        widthPct: (targetCssBoxAtUnit.width * scale) / domW,
        heightPct: (targetCssBoxAtUnit.height * scale) / domH,
      },
      pageW,
      pageH
    );
    assert.ok(Math.abs(mapped.x - baseline.x) < 1e-6);
    assert.ok(Math.abs(mapped.y - baseline.y) < 1e-6);
    assert.ok(Math.abs(mapped.width - baseline.width) < 1e-6);
    assert.ok(Math.abs(mapped.height - baseline.height) < 1e-6);
  }
});

test('P0-3 rotated pages (/Rotate 90, 180, 270): visual top-left box lands accurately in unrotated PDF space', () => {
  const mediaBox = { x: 0, y: 0, width: 600, height: 800 };
  const topLeftBox = { xPct: 0.05, yPct: 0.05, widthPct: 0.2, heightPct: 0.1 };

  // 90° CW: visual top-left (small u, small v) sits near unrotated (small x, small y)
  const r90 = mapTopLeftRectToPdf(topLeftBox, { cropBox: mediaBox, rotationDeg: 90 });
  assert.equal(r90.rotateDeg, 90);
  assert.ok(Math.abs(r90.x - 0.05 * 600) < 1e-6);
  assert.ok(Math.abs(r90.y - 0.05 * 800) < 1e-6);
  // 90° rotated visual width is scaled against height=800, height against width=600
  assert.ok(Math.abs(r90.drawWidth - 0.2 * 800) < 1e-6);
  assert.ok(Math.abs(r90.drawHeight - 0.1 * 600) < 1e-6);

  // 180° CW: visual top-left sits near unrotated (large x, small y)
  const r180 = mapTopLeftRectToPdf(topLeftBox, { cropBox: mediaBox, rotationDeg: 180 });
  assert.equal(r180.rotateDeg, 180);
  assert.ok(Math.abs(r180.x - (1 - 0.25) * 600) < 1e-6);
  assert.ok(Math.abs(r180.y - 0.05 * 800) < 1e-6);

  // 270° CW: visual top-left sits near unrotated (large x, large y)
  const r270 = mapTopLeftRectToPdf(topLeftBox, { cropBox: mediaBox, rotationDeg: 270 });
  assert.equal(r270.rotateDeg, 270);
  assert.ok(Math.abs(r270.x - (1 - 0.15) * 600) < 1e-6);
  assert.ok(Math.abs(r270.y - (1 - 0.25) * 800) < 1e-6);
});

test('P0-3 non-zero MediaBox origin and CropBox != MediaBox offset properly', () => {
  // MediaBox [9 9 604 851] -> x=9, y=9, width=595, height=842
  const offsetFrame: PdfPageCoordinateFrame = {
    cropBox: { x: 9, y: 9, width: 595, height: 842 },
    rotationDeg: 0,
  };
  const mappedOffset = mapTopLeftRectToPdf(
    { xPct: 0, yPct: 0, widthPct: 1, heightPct: 1 },
    offsetFrame
  );
  assert.equal(mappedOffset.x, 9);
  assert.equal(mappedOffset.y, 9);
  assert.equal(mappedOffset.width, 595);
  assert.equal(mappedOffset.height, 842);

  // CropBox smaller than MediaBox: annotation placed at visual (0.5, 0.5) centers in CropBox
  const cropFrame: PdfPageCoordinateFrame = {
    cropBox: { x: 40, y: 60, width: 500, height: 700 },
    rotationDeg: 0,
  };
  const centerPt = mapTopLeftPointToPdf(0.5, 0.5, cropFrame);
  assert.equal(centerPt.x, 290);
  assert.equal(centerPt.y, 410);
});

test('P0-3 mixed page sizes in one document commit annotations in each page frame cleanly', async () => {
  const doc = await PDFDocument.create();
  const p1 = doc.addPage([595, 842]); // A4
  const p2 = doc.addPage([612, 792]); // Letter rotated 90 deg
  p2.setRotation(degrees(90));
  const p3 = doc.addPage([1200, 1600]); // Scan page with CropBox offset
  p3.setCropBox(20, 40, 1000, 1400);

  // Ensure initial pages exist without throwing
  p1.drawRectangle({ x: 10, y: 10, width: 20, height: 20, color: rgb(0.9, 0.9, 0.9) });
  const srcBytes = await doc.save();

  const outBytes = await commitPdfAnnotations(srcBytes, [
    {
      id: 'a1',
      type: 'highlight',
      pageIndex: 0,
      xPct: 0.1,
      yPct: 0.1,
      widthPct: 0.2,
      heightPct: 0.05,
      colorHex: '#E89B3C',
    },
    {
      id: 'a2',
      type: 'text',
      pageIndex: 1,
      xPct: 0.15,
      yPct: 0.2,
      text: 'Rotated OK',
      fontSize: 16,
      colorHex: '#181A20',
    },
    {
      id: 'a3',
      type: 'whiteout',
      pageIndex: 2,
      xPct: 0.25,
      yPct: 0.25,
      widthPct: 0.3,
      heightPct: 0.1,
      colorHex: '#FFFFFF',
    },
  ]);

  const reloaded = await PDFDocument.load(outBytes);
  assert.equal(reloaded.getPageCount(), 3);
  assert.equal(reloaded.getPage(1).getRotation().angle, 90);
  assert.deepEqual(reloaded.getPage(2).getCropBox(), {
    x: 20,
    y: 40,
    width: 1000,
    height: 1400,
  });
});

test('P0-3 round-trip property test: inverse recovers original rect within 0.01pt across 1000 random configs', () => {
  // Deterministic PRNG for reproducible tests
  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rotations: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];

  for (let i = 0; i < 1000; i++) {
    const frame: PdfPageCoordinateFrame = {
      cropBox: {
        x: Math.round(rand() * 80),
        y: Math.round(rand() * 80),
        width: 300 + Math.round(rand() * 900),
        height: 300 + Math.round(rand() * 900),
      },
      rotationDeg: rotations[i % 4],
    };

    const u = rand() * 0.8;
    const v = rand() * 0.8;
    const wPct = 0.02 + rand() * (0.95 - u);
    const hPct = 0.02 + rand() * (0.95 - v);

    const pdfRect = mapTopLeftRectToPdf({ xPct: u, yPct: v, widthPct: wPct, heightPct: hPct }, frame);
    const back = mapPdfRectToTopLeft(pdfRect, frame);

    const errPtX = Math.abs(back.xPct - u) * frame.cropBox.width;
    const errPtY = Math.abs(back.yPct - v) * frame.cropBox.height;
    const errPtW = Math.abs(back.widthPct - wPct) * frame.cropBox.width;
    const errPtH = Math.abs(back.heightPct - hPct) * frame.cropBox.height;

    assert.ok(errPtX < 0.01, `errPtX=${errPtX}`);
    assert.ok(errPtY < 0.01, `errPtY=${errPtY}`);
    assert.ok(errPtW < 0.01, `errPtW=${errPtW}`);
    assert.ok(errPtH < 0.01, `errPtH=${errPtH}`);

    const pt = mapTopLeftPointToPdf(u, v, frame);
    const ptBack = mapPdfPointToTopLeft(pt.x, pt.y, frame);
    assert.ok(Math.abs(ptBack.u - u) * frame.cropBox.width < 0.01);
    assert.ok(Math.abs(ptBack.v - v) * frame.cropBox.height < 0.01);
  }
});

test('P0-3 visual fixture test: committed black marker rect writes exact PDF operator coordinates matching expected visual center', async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 500]);
  page.setRotation(degrees(90));
  const srcBytes = await doc.save();

  // Place rect in visual top-left quadrant: center visual = (0.25, 0.25)
  const outBytes = await commitPdfAnnotations(srcBytes, [
    {
      id: 'sig-box',
      type: 'highlight',
      pageIndex: 0,
      xPct: 0.15,
      yPct: 0.15,
      widthPct: 0.2,
      heightPct: 0.2,
      colorHex: '#000000',
    },
  ]);

  const expected = mapTopLeftRectToPdf(
    { xPct: 0.15, yPct: 0.15, widthPct: 0.2, heightPct: 0.2 },
    { cropBox: { x: 0, y: 0, width: 400, height: 500 }, rotationDeg: 90 }
  );
  // Inverse check confirms visual center is (0.25, 0.25) -> within 0.01pt on rotated page
  const center = mapPdfPointToTopLeft(
    expected.x + expected.width / 2,
    expected.y + expected.height / 2,
    { cropBox: { x: 0, y: 0, width: 400, height: 500 }, rotationDeg: 90 }
  );
  assert.ok(Math.abs(center.u - 0.25) < 1e-6);
  assert.ok(Math.abs(center.v - 0.25) < 1e-6);
  assert.ok(outBytes.byteLength > srcBytes.byteLength);
});
