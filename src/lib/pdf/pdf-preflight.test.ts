import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, PDFDict, PDFName, PDFNumber } from 'pdf-lib';
import { preflightPdfBytes } from './pdf-preflight';

const FIXTURES_DIR = path.join(process.cwd(), 'src', 'lib', 'pdf', '__fixtures__');

test('P0-2 preflight classifies ok.pdf cleanly', async () => {
  const bytes = new Uint8Array(fs.readFileSync(path.join(FIXTURES_DIR, 'ok.pdf')));
  const res = await preflightPdfBytes(bytes);
  assert.equal(res.kind, 'ok');
  if (res.kind === 'ok') {
    assert.equal(res.pageCount, 2);
    assert.equal(res.hadOwnerRestrictionsDropped, false);
    assert.equal(res.hasDigitalSignatures, false);
  }
});

test('P0-2 preflight classifies owner-pw.pdf (restricted but empty user password) cleanly', async () => {
  const bytes = new Uint8Array(fs.readFileSync(path.join(FIXTURES_DIR, 'owner-pw.pdf')));
  const res = await preflightPdfBytes(bytes);
  assert.equal(res.kind, 'ok');
  if (res.kind === 'ok') {
    assert.equal(res.pageCount, 2);
    assert.equal(res.hadOwnerRestrictionsDropped, true);
  }
});

test('P0-2 preflight classifies user-pw.pdf as encrypted requiring password', async () => {
  const bytes = new Uint8Array(fs.readFileSync(path.join(FIXTURES_DIR, 'user-pw.pdf')));
  const res = await preflightPdfBytes(bytes);
  assert.equal(res.kind, 'encrypted');
  if (res.kind === 'encrypted') {
    assert.equal(res.needsPassword, true);
  }
});

test('P0-2 preflight fails fast on corrupt.pdf with plain-English reason', async () => {
  const bytes = new Uint8Array(fs.readFileSync(path.join(FIXTURES_DIR, 'corrupt.pdf')));
  const res = await preflightPdfBytes(bytes);
  assert.equal(res.kind, 'corrupt');
  if (res.kind === 'corrupt') {
    assert.match(res.reason, /damaged|isn't a PDF/i);
  }
});

test('P0-2 preflight detects /AcroForm /SigFlags on signed PDFs and too-large counts', async () => {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  const acroForm = doc.context.obj({
    SigFlags: PDFNumber.of(3),
  });
  doc.catalog.set(PDFName.of('AcroForm'), acroForm as unknown as PDFDict);
  const signedBytes = await doc.save({ useObjectStreams: false });

  fs.writeFileSync(path.join(FIXTURES_DIR, 'signed.pdf'), signedBytes);

  const signedRes = await preflightPdfBytes(signedBytes);
  assert.equal(signedRes.kind, 'ok');
  if (signedRes.kind === 'ok') {
    assert.equal(signedRes.hasDigitalSignatures, true);
  }

  const bigOkBytes = new Uint8Array(fs.readFileSync(path.join(FIXTURES_DIR, 'ok.pdf')));
  const largeRes = await preflightPdfBytes(bigOkBytes, { softPageLimit: 1 });
  assert.equal(largeRes.kind, 'too-large');
  if (largeRes.kind === 'too-large') {
    assert.equal(largeRes.pageCount, 2);
  }
});
