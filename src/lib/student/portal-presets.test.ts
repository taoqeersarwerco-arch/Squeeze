import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PORTAL_PRESETS,
  PORTAL_VERIFICATION_NOTICE,
  findPortalPreset,
} from './portal-presets';

test('P2-1 every portal preset cites an https sourceUrl and valid verifiedOn ISO date', () => {
  assert.ok(PORTAL_PRESETS.length >= 10);
  for (const preset of PORTAL_PRESETS) {
    assert.ok(preset.sourceUrl.startsWith('https://'), `Missing sourceUrl on ${preset.id}`);
    assert.match(preset.verifiedOn, /^\d{4}-\d{2}-\d{2}$/, `Invalid verifiedOn on ${preset.id}`);
    assert.ok(preset.maxBytes >= 20 * 1024 && preset.maxBytes <= 1024 * 1024);
  }
  assert.ok(PORTAL_VERIFICATION_NOTICE.includes('always check the current notification'));
});

test('P2-1 findPortalPreset resolves exact exam routes', () => {
  const sscSig = findPortalPreset('ssc', 'signature-20kb');
  assert.ok(sscSig);
  assert.equal(sscSig.maxBytes, 20 * 1024);

  const ibpsPhoto = findPortalPreset('ibps', 'passport-photo-50kb');
  assert.ok(ibpsPhoto);
  assert.equal(ibpsPhoto.dimensions?.w, 200);
  assert.equal(ibpsPhoto.dimensions?.h, 230);
});
