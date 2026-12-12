'use client';

import React from 'react';
import { ImageItem, SupportedFormat } from '@/lib/types';
import { FORMATS } from '@/lib/constants';
import { formatBytes, formatFileName } from '@/lib/engine';
import { Download, Trash2, Loader2, AlertCircle, ChevronDown } from 'lucide-react';

interface ConversionQueueProps {
  items: ImageItem[];
  onRemoveItem: (id: string) => void;
  onUpdateTargetFormat: (id: string, format: SupportedFormat) => void;
  slugifyNames: boolean;
}

export function ConversionQueue({
  items,
  onRemoveItem,
  onUpdateTargetFormat,
  slugifyNames,
}: ConversionQueueProps) {
  if (items.length === 0) return null;

  return (
    <div className="w-full space-y-3">
      {/* Queue Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink-muted">Results</span>
          <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted border border-edge">
            {items.length} file{items.length > 1 ? 's' : ''}
          </span>
        </div>
        <span className="text-[11px] text-ink-subtle hidden sm:inline">
          Processed locally in your browser
        </span>
      </div>

      {/* Queue Cards */}
      <div className="space-y-2">
        {items.map((item) => {
          const isDone = item.status === 'done' && item.outBlob;
          const isProcessing = item.status === 'processing';
          const isError = item.status === 'error';
          const origSize = item.file.size;
          const outSize = item.outSize;
          const isSmaller = isDone && outSize < origSize;
          const isLarger = isDone && outSize > origSize;
          const diffBytes = Math.abs(origSize - outSize);
          const deltaPercent = origSize > 0 ? Math.round((diffBytes / origSize) * 100) : 0;
          const outFileName = formatFileName(item.file.name, item.targetFormat, slugifyNames);

          return (
            <div
              key={item.id}
              className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-3.5 rounded-xl border border-edge bg-[var(--glass-surface)] backdrop-blur-xl hover:border-edge-strong transition-all duration-150"
              style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
            >
              {/* Left Section: Thumbnail & Metadata */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-edge bg-surface-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.origUrl}
                    alt={item.file.name}
                    className="h-full w-full object-cover"
                  />
                  {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[var(--backdrop-scrim)] backdrop-blur-sm">
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-ink" title={item.file.name}>
                      {item.file.name}
                    </p>
                    <span className="rounded bg-surface-raised border border-edge px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-ink-subtle">
                      {item.sourceFormat}
                    </span>
                  </div>

                  {/* Size and stats */}
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-subtle tabular-nums">
                    <span>{formatBytes(item.file.size)}</span>

                    {isDone && (
                      <>
                        <span className="text-ink-subtle">&rarr;</span>
                        <span className="font-medium text-ink">{formatBytes(item.outSize)}</span>

                        {isSmaller ? (
                          <span className="inline-flex items-center rounded-md bg-secondary-soft border border-secondary-border px-1.5 py-0.5 text-[11px] font-medium text-secondary">
                            &darr; {deltaPercent}% smaller
                          </span>
                        ) : isLarger ? (
                          <span
                            className="inline-flex items-center rounded-md bg-warning-soft border border-warning-border px-1.5 py-0.5 text-[11px] font-medium text-warning"
                            title="Format re-encode resulted in a larger file (typical when converting to uncompressed PNG)"
                          >
                            &uarr; +{deltaPercent}% larger
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-surface-raised border border-edge px-1.5 py-0.5 text-[10px] text-ink-muted font-medium">
                            Original size
                          </span>
                        )}

                        {item.ssim !== null && item.ssim !== undefined && (
                          <span className="hidden sm:inline text-[11px] text-ink-muted">
                            SSIM: {(item.ssim * 100).toFixed(1)}%
                          </span>
                        )}
                      </>
                    )}

                    {isProcessing && (
                      <span className="text-ink-muted flex items-center gap-1.5 font-medium">
                        <Loader2 className="h-3 w-3 animate-spin" /> Converting...
                      </span>
                    )}

                    {isError && (
                      <span className="text-danger flex items-center gap-1 font-medium">
                        <AlertCircle className="h-3 w-3" /> This file could not be processed. Try a different format.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Section: Target Format & Actions */}
              <div className="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-edge">
                {/* Target Format Selector */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-ink-subtle hidden sm:inline">Save as:</span>
                  <div className="relative">
                    <select
                      value={item.targetFormat}
                      onChange={(e) => onUpdateTargetFormat(item.id, e.target.value as SupportedFormat)}
                      disabled={isProcessing}
                      className="appearance-none rounded-lg border border-edge bg-surface-input pl-2.5 pr-7 py-1.5 text-xs font-medium uppercase text-ink hover:border-edge-strong focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer transition"
                    >
                      {Object.values(FORMATS).map((fmt) => (
                        <option key={fmt.id} value={fmt.id} className="bg-surface text-ink">
                          {fmt.id.toUpperCase()}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-ink-subtle" />
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Download Button */}
                  {isDone && item.outUrl && (
                    <a
                      href={item.outUrl}
                      download={outFileName}
                      title={`Download ${outFileName}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-primary-foreground px-3 py-1.5 text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                  )}

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    title="Remove"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-subtle text-ink-subtle hover:bg-danger-soft hover:border-danger-border hover:text-danger transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
