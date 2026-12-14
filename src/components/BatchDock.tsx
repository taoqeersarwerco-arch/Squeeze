'use client';

import React, { useState } from 'react';
import { ImageItem } from '@/lib/types';
import { formatBytes, formatFileName } from '@/lib/engine';
import { Archive, Download, Loader2, Trash2 } from 'lucide-react';

interface BatchDockProps {
  items: ImageItem[];
  onClearAll: () => void;
  slugifyNames: boolean;
}

export function BatchDock({ items, onClearAll, slugifyNames }: BatchDockProps) {
  const [zipping, setZipping] = useState(false);

  const doneItems = items.filter((item) => item.status === 'done' && item.outBlob);
  if (doneItems.length === 0) return null;

  const totalOrig = doneItems.reduce((acc, it) => acc + it.file.size, 0);
  const totalOut = doneItems.reduce((acc, it) => acc + it.outSize, 0);
  const saved = Math.max(0, totalOrig - totalOut);
  const savedPct = totalOrig > 0 ? Math.round((saved / totalOrig) * 100) : 0;

  const handleDownloadZip = async () => {
    if (doneItems.length === 0 || zipping) return;

    // If only 1 file, download directly instead of wrapping in a ZIP
    if (doneItems.length === 1 && doneItems[0].outUrl) {
      const only = doneItems[0];
      const a = document.createElement('a');
      a.href = only.outUrl!;
      a.download = formatFileName(only.file.name, only.targetFormat, slugifyNames);
      a.click();
      return;
    }

    setZipping(true);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const usedNames = new Map<string, number>();

      for (const item of doneItems) {
        if (!item.outBlob) continue;
        let name = formatFileName(item.file.name, item.targetFormat, slugifyNames);
        const count = usedNames.get(name) ?? 0;
        usedNames.set(name, count + 1);
        if (count > 0) {
          const dotIdx = name.lastIndexOf('.');
          name =
            dotIdx > 0
              ? `${name.slice(0, dotIdx)}-${count + 1}${name.slice(dotIdx)}`
              : `${name}-${count + 1}`;
        }
        zip.file(name, item.outBlob);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `squeeze-files-${doneItems.length}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none">
      <div className="max-w-2xl mx-auto pointer-events-auto studio-tray bg-surface-strong/95 backdrop-blur-xl shadow-2xl">
        <div className="studio-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[13px] font-bold text-ink">
              {doneItems.length} {doneItems.length === 1 ? 'file' : 'files'} ready
            </p>
            <p className="text-[12px] text-ink-muted">
              {saved > 0
                ? `Saved ${formatBytes(saved)} (${savedPct}% smaller total)`
                : `Total output: ${formatBytes(totalOut)}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink active:scale-[0.98] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipping}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-sm disabled:opacity-60"
            >
              {zipping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : doneItems.length > 1 ? (
                <Archive className="w-4 h-4" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {zipping
                  ? 'Packing ZIP...'
                  : doneItems.length > 1
                  ? 'Save All as ZIP'
                  : 'Save File'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
