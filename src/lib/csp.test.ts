import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCspHeader, PERMISSIONS_POLICY_VALUE } from './csp';

test('CSP blocks form submissions and framing', () => {
  const prod = buildCspHeader(false);
  assert.ok(prod.includes("form-action 'none'"));
  assert.ok(prod.includes("frame-ancestors 'none'"));
  assert.ok(prod.includes("object-src 'none'"));
  assert.ok(prod.includes("'wasm-unsafe-eval'"));
  assert.ok(!prod.includes("'unsafe-eval'"));
  assert.ok(!prod.includes('googlesyndication'));
});

test('CSP scopes connect-src strictly to self and documented model CDNs', () => {
  const prod = buildCspHeader(false);
  assert.ok(prod.includes('https://huggingface.co'));
  assert.ok(prod.includes('https://cdn-lfs.huggingface.co'));
  assert.ok(prod.includes('https://cdn.jsdelivr.net'));
  assert.ok(!prod.includes('connect-src *'));
});

test('Permissions-Policy disables camera, mic, geolocation, and FLoC', () => {
  assert.ok(PERMISSIONS_POLICY_VALUE.includes('camera=()'));
  assert.ok(PERMISSIONS_POLICY_VALUE.includes('microphone=()'));
  assert.ok(PERMISSIONS_POLICY_VALUE.includes('geolocation=()'));
  assert.ok(PERMISSIONS_POLICY_VALUE.includes('interest-cohort=()'));
});
