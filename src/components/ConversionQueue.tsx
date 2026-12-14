'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageItem, SupportedFormat } from '@/lib/types';
import { FORMATS } from '@/lib/constants';
import { formatBytes, formatFileName } from '@/lib/engine';
import { savePromptHandoff } from '@/lib/prompt/prompt-handoff';
import { Download, Trash2, Loader2, AlertCircle, ChevronDown, Sparkles } from 'lucide-react';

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
  const router = useRouter();
  const [handingOffId, setHandingOffId] = useState<string | null>(null);

  if (items.length === 0) return null;

  const formatOptions: SupportedFormat[] = ['jpg', 'png', 'webp', 'ico', 'svg'];

  const handleOpenPrompt = async (item: ImageItem) => {
    setHandingOffId(item.id);
    try {
      await savePromptHandoff(item.outBlob ?? item.file, item.file.name);
      router.push('/tools/image-to-prompt');
    } finally {
      setHandingOffId(null);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto mt-5 space-y-3">
      {items.map((item) => {
        const isDone = item.status === 'done';
        const isError = item.status === 'error';
        const isWorking = item.status === 'pending' || item.status === 'processing';
        const savedBytes = item.file.size - item.outSize;
        const savedPct =
          item.file.size > 0 ? Math.round((savedBytes / item.file.size) * 100) : 0;
        const outputName = formatFileName(item.file.name, item.targetFormat, slugifyNames);

        return (
          <div
            key={item.id}
            className="studio-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 tab-panel-enter"
          >
            {/* Left File Info + Thumbnail */}
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-12 h-12 rounded-[var(--radius-inner)] bg-surface border border-edge overflow-hidden flex items-center justify-center shrink-0">
                {item.outUrl || item.origUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.outUrl ?? item.origUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                    {item.sourceFormat}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="text-[14px] font-bold text-ink truncate" title={outputName}>
                    {outputName}
                  </p>
                  <span className="shrink-0 font-mono text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-surface border border-edge text-ink-muted">
                    {item.sourceFormat} → {item.targetFormat}
                  </span>
                </div>

                {isWorking && (
                  <div className="flex items-center gap-2 text-[12px] text-ink-muted">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    <span>
                      {item.scaledNotice
                        ? item.scaledNotice
                        : item.status === 'pending'
                        ? 'Waiting in line...'
                        : 'Shrinking and saving on your device...'}
                    </span>
                  </div>
                )}

                {isError && (
                  <div className="flex items-center gap-1.5 text-[12px] text-[var(--danger)]">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {item.error || 'Could not convert this file. Try another format.'}
                    </span>
                  </div>
                )}

                {isDone && (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
                    <span className="font-mono text-ink-muted">
                      {formatBytes(item.file.size)} →{' '}
                      <strong className="text-ink">{formatBytes(item.outSize)}</strong>
                    </span>

                    {savedPct > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-accent-soft text-accent">
                        {savedPct}% smaller
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface text-ink-muted">
                        Ready
                      </span>
                    )}

                    {item.scaledNotice && (
                      <span className="text-[11px] text-ink-subtle">
                        · {item.scaledNotice}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <div className="relative">
                <select
                  aria-label={`Output format for ${item.file.name}`}
                  value={item.targetFormat}
                  onChange={(e) =>
                    onUpdateTargetFormat(item.id, e.target.value as SupportedFormat)
                  }
                  className="appearance-none h-9 pl-3 pr-7 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink cursor-pointer focus:outline-none focus:border-primary/60"
                >
                  {formatOptions.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {FORMATS[fmt].name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-ink-subtle pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>

              {isDone && item.outUrl && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenPrompt(item)}
                    disabled={handingOffId === item.id}
                    title="Build a ChatGPT or Midjourney prompt from this image"
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-primary/50 text-[12px] font-semibold text-ink-muted hover:text-primary active:scale-[0.98] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    <span className="hidden sm:inline">Get Prompt</span>
                  </button>

                  <a
                    href={item.outUrl}
                    download={outputName}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[12px] font-semibold active:scale-[0.98] transition-colors shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </a>
                </>
              )}

              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="w-9 h-9 rounded-full bg-surface hover:bg-[var(--danger-soft)] border border-edge hover:border-[var(--danger-border)] flex items-center justify-center text-ink-muted hover:text-[var(--danger)] active:scale-[0.97] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
