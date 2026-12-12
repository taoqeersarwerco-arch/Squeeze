'use client';

import React from 'react';
import { CheckCircle2, Download, Info, RotateCcw } from 'lucide-react';
import { formatBytes } from '@/lib/engine';

interface PdfResultBannerProps {
  fileName: string;
  downloadUrl: string;
  outputBytes: number;
  originalBytes?: number;
  pageCount?: number;
  note?: string;
  onReset?: () => void;
}

export function PdfResultBanner({
  fileName,
  downloadUrl,
  outputBytes,
  originalBytes,
  pageCount,
  note,
  onReset,
}: PdfResultBannerProps) {
  const savedBytes =
    originalBytes && originalBytes > outputBytes ? originalBytes - outputBytes : 0;
  const savedPct =
    originalBytes && originalBytes > 0 && savedBytes > 0
      ? Math.round((savedBytes / originalBytes) * 100)
      : 0;

  return (
    <div className="studio-tray tab-panel-enter">
      <div className="studio-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-accent-soft border border-accent-border flex items-center justify-center text-accent shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </span>

            <div className="space-y-1 min-w-0">
              <p className="text-[15px] font-bold text-ink truncate" title={fileName}>
                {fileName}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                {typeof pageCount === 'number' && (
                  <span>
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'}
                  </span>
                )}
                {originalBytes ? (
                  <span className="font-mono">
                    {formatBytes(originalBytes)} →{' '}
                    <strong className="text-ink">{formatBytes(outputBytes)}</strong>
                  </span>
                ) : (
                  <span className="font-mono text-ink font-semibold">
                    {formatBytes(outputBytes)}
                  </span>
                )}
                {savedPct > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-accent-soft text-accent font-semibold text-[11px]">
                    {savedPct}% smaller
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink active:scale-[0.98] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start over</span>
              </button>
            )}

            <a
              href={downloadUrl}
              download={fileName}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </a>
          </div>
        </div>

        {note && (
          <div className="studio-tile px-4 py-2.5 flex items-start gap-2 text-[12px] text-ink-muted">
            <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
            <span>{note}</span>
          </div>
        )}
      </div>
    </div>
  );
}
