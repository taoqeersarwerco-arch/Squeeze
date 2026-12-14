export type TelemetryEventName =
  | 'tool_started'
  | 'tool_completed'
  | 'tool_errored'
  | 'model_download_started'
  | 'model_download_completed'
  | 'model_download_abandoned'
  | 'tool_feedback';

export interface TelemetryPayload {
  event: TelemetryEventName;
  tool: string;
  errorClass?: string;
  rating?: 'up' | 'down';
  note?: string;
  ts: number;
}

const ALLOWED_EVENTS = new Set<TelemetryEventName>([
  'tool_started',
  'tool_completed',
  'tool_errored',
  'model_download_started',
  'model_download_completed',
  'model_download_abandoned',
  'tool_feedback',
]);

/**
 * Strips any potential PII/paths and enforces a strict zero-file, cookieless schema.
 * Never transmits filenames, dimensions, file sizes, or file contents.
 */
export function sanitizeTelemetryPayload(input: {
  event: TelemetryEventName;
  tool: string;
  errorClass?: string;
  rating?: 'up' | 'down';
  note?: string;
}): TelemetryPayload | null {
  if (!ALLOWED_EVENTS.has(input.event)) return null;
  const cleanTool = input.tool
    .toLowerCase()
    .replace(/[^a-z0-9/_-]/g, '')
    .slice(0, 64);
  if (!cleanTool) return null;

  const payload: TelemetryPayload = {
    event: input.event,
    tool: cleanTool,
    ts: Math.floor(Date.now() / 1000) * 1000, // rounded to second
  };

  if (input.errorClass) {
    payload.errorClass = input.errorClass.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  }
  if (input.rating === 'up' || input.rating === 'down') {
    payload.rating = input.rating;
  }
  if (input.note && input.event === 'tool_feedback') {
    payload.note = input.note.trim().slice(0, 400);
  }

  return payload;
}

export function trackToolEvent(input: {
  event: TelemetryEventName;
  tool: string;
  errorClass?: string;
  rating?: 'up' | 'down';
  note?: string;
}): void {
  if (typeof window === 'undefined') return;
  const payload = sanitizeTelemetryPayload(input);
  if (!payload) return;

  const body = JSON.stringify(payload);
  try {
    if (typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/telemetry', blob);
      return;
    }
    void fetch('/api/telemetry', {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {});
  } catch {
    // Telemetry is strictly best-effort and never blocks tool usage
  }
}
