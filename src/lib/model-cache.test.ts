import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isMeteredConnection,
  LOCAL_MODEL_SPECS,
  urlMatchesModel,
} from './model-cache';

test('model specs list CDN origins and realistic sizes', () => {
  assert.equal(LOCAL_MODEL_SPECS.florence2.cdnHost, 'huggingface.co');
  assert.equal(LOCAL_MODEL_SPECS['tesseract-eng'].cdnHost, 'cdn.jsdelivr.net');
  assert.ok(LOCAL_MODEL_SPECS.florence2.approxBytes > 100 * 1024 * 1024);
});

test('isMeteredConnection detects saveData and slow cellular types', () => {
  assert.equal(isMeteredConnection({ saveData: true, effectiveType: '4g' }), true);
  assert.equal(isMeteredConnection({ saveData: false, effectiveType: '3g' }), true);
  assert.equal(isMeteredConnection({ saveData: false, effectiveType: '2g' }), true);
  assert.equal(isMeteredConnection({ saveData: false, effectiveType: 'slow-2g' }), true);
  assert.equal(isMeteredConnection({ saveData: false, effectiveType: '4g' }), false);
  assert.equal(isMeteredConnection(null), false);
});

test('urlMatchesModel isolates Florence-2 weights from Tesseract traineddata', () => {
  const hfUrl =
    'https://huggingface.co/onnx-community/Florence-2-base-ft/resolve/main/onnx/encoder_model_q4.onnx';
  const tessUrl =
    'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz';

  assert.equal(urlMatchesModel(hfUrl, 'florence2'), true);
  assert.equal(urlMatchesModel(hfUrl, 'tesseract-eng'), false);
  assert.equal(urlMatchesModel(tessUrl, 'tesseract-eng'), true);
  assert.equal(urlMatchesModel(tessUrl, 'florence2'), false);
});
