'use client';

import React, { useMemo } from 'react';
import { CheckCircle2, Cpu, Download, Wifi } from 'lucide-react';
import { formatBytes } from '@/lib/engine';
import { trackToolEvent } from '@/lib/analytics';
import {
  isMeteredConnection,
  LOCAL_MODEL_SPECS,
  type LocalModelId,
} from '@/lib/model-cache';

interface ModelConsentCardProps {
  modelId: LocalModelId;
  state: 'needs-consent' | 'downloading' | 'ready' | 'declined';
  loadedBytes?: number;
  totalBytes?: number;
  percent?: number;
  onAccept: () => void;
  onDecline?: () => void;
}

export function ModelConsentCard({
  modelId,
  state,
  loadedBytes,
  totalBytes,
  percent,
  onAccept,
  onDecline,
}: ModelConsentCardProps) {
  const spec = LOCAL_MODEL_SPECS[modelId];
  const metered = useMemo(() => isMeteredConnection(), []);

  if (state === 'ready') {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-soft border border-accent-border text-[11px] font-semibold text-accent">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Model ready — works offline</span>
      </div>
    );
  }

  if (state === 'downloading') {
    const pct =
      typeof percent === 'number'
        ? Math.max(2, Math.min(100, percent))
        : loadedBytes && totalBytes && totalBytes > 0
          ? Math.max(2, Math.min(100, Math.round((loadedBytes / totalBytes) * 100)))
          : null;

    return (
      <div
        role="status"
        aria-live="polite"
        className="studio-tile p-4 space-y-2.5 border-primary/40 bg-primary-soft/20"
      >
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="font-semibold text-ink">
            Downloading on-device model ({spec.approxSizeLabel} once)
          </span>
          <span className="font-mono text-[11px] text-ink-muted shrink-0">
            {loadedBytes && totalBytes && totalBytes > 0
              ? `${formatBytes(loadedBytes)} / ${formatBytes(totalBytes)}`
              : pct !== null
                ? `${pct}%`
                : 'Connecting...'}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-surface-strong overflow-hidden border border-edge">
          <div
            className="h-full bg-primary transition-[width] duration-200"
            style={{ width: `${pct ?? 18}%` }}
          />
        </div>
        <p className="text-[11px] text-ink-subtle">
          Fetched from <span className="font-mono">{spec.cdnHost}</span> into browser storage. Next visits run offline with zero download.
        </p>
      </div>
    );
  }

  if (state === 'declined') {
    return (
      <div className="studio-tile p-3.5 flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <span className="text-ink-muted">
          On-device AI download skipped ({spec.approxSizeLabel}). You can download it anytime when on Wi-Fi.
        </span>
        <button
          type="button"
          onClick={onAccept}
          className="px-3 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[11px] font-semibold"
        >
          Download and continue
        </button>
      </div>
    );
  }

  return (
    <div className="studio-tile p-4 sm:p-5 space-y-3 border-primary-border/60 bg-surface-strong">
      <div className="flex items-start gap-3">
        <span className="w-8 h-8 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary shrink-0">
          <Cpu className="w-4 h-4" />
        </span>
        <div className="space-y-1 min-w-0">
          <h3 className="text-[13px] font-bold text-ink">One-time setup</h3>
          <p className="text-[12px] text-ink-muted leading-relaxed">
            This tool runs an AI model directly on your device, so your image never leaves it. The model file ({spec.approxSizeLabel}) downloads once from{' '}
            <span className="font-mono text-ink">{spec.cdnHost}</span>, then works offline forever.
          </p>
        </div>
      </div>

      {metered && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border text-[11px] font-medium text-ink">
          <Wifi className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>You&apos;re on a metered connection — you may want Wi-Fi.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            trackToolEvent({ event: 'model_download_started', tool: modelId });
            onAccept();
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[12px] font-semibold shadow-sm active:scale-[0.98]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download and continue</span>
        </button>
        {onDecline && (
          <button
            type="button"
            onClick={() => {
              trackToolEvent({ event: 'model_download_abandoned', tool: modelId });
              onDecline();
            }}
            className="px-3.5 py-2 rounded-full bg-surface border border-edge text-[12px] font-medium text-ink-muted hover:text-ink"
          >
            Not now
          </button>
        )}
      </div>
    </div>
  );
}
