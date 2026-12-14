import { NextResponse } from 'next/server';
import { sanitizeTelemetryPayload } from '@/lib/analytics';

/**
 * First-party, cookieless telemetry & feedback collector.
 * Validates strict allowlisted schema (no filenames, no file contents, no cookies).
 * If SQUEEZE_TELEMETRY_WEBHOOK is configured on the host, forwards the sanitized
 * aggregate event there; otherwise acknowledges cleanly with 204.
 */
export async function POST(req: Request) {
  try {
    const raw = await req.json();
    if (!raw || typeof raw !== 'object') {
      return new NextResponse(null, { status: 400 });
    }

    const sanitized = sanitizeTelemetryPayload(raw);
    if (!sanitized) {
      return new NextResponse(null, { status: 400 });
    }

    const forwardUrl = process.env.SQUEEZE_TELEMETRY_WEBHOOK;
    if (forwardUrl) {
      await fetch(forwardUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitized),
      }).catch(() => {});
    }

    return new NextResponse(null, {
      status: 204,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return new NextResponse(null, { status: 400 });
  }
}
