import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeTelemetryPayload } from './analytics';

test('Section 5 telemetry sanitizer allows valid tool events without PII', () => {
  const res = sanitizeTelemetryPayload({
    event: 'tool_started',
    tool: '/student/portal-squeezer',
  });
  assert.ok(res);
  assert.equal(res.event, 'tool_started');
  assert.equal(res.tool, '/student/portal-squeezer');
});

test('Section 5 telemetry sanitizer rejects invalid events and strips unexpected note on non-feedback events', () => {
  const invalid = sanitizeTelemetryPayload({
    event: 'arbitrary_event' as never,
    tool: '/pdf/merge',
  });
  assert.equal(invalid, null);

  const nonFeedbackWithNote = sanitizeTelemetryPayload({
    event: 'tool_completed',
    tool: '/pdf/merge',
    note: 'should-be-stripped',
  });
  assert.ok(nonFeedbackWithNote);
  assert.equal(nonFeedbackWithNote.note, undefined);
});
