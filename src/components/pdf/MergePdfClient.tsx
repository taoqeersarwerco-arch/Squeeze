'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Trash2,
} from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { formatBytes } from '@/lib/engine';
import type { PagePaperPreset } from '@/lib/pdf/page-ranges';
import {
  getPdfPageCount,
  mergeInputsToPdf,
  normalizeImageFileForPdf,
  type MergeSourceItem,
} from '@/lib/pdf/pdf-core';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import { isPdfLike } from '@/lib/workspace/smart-router';
import { normalizeImageInputFile } from '@/lib/image/heic-decode';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

interface QueuedMergeItem {
  id: string;
  file: File;
  kind: 'pdf' | 'image';
  pages: number;
}

let nextMergeSeq = 0;

export function MergePdfClient() {
  const [queue, setQueue] = useState<QueuedMergeItem[]>([]);
  const [notices, setNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdfQueue, setLockedPdfQueue] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [paperPreset, setPaperPreset] = useState<PagePaperPreset>('a4');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    name: string;
    bytes: number;
    pageCount: number;
  } | null>(null);

  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    };
  }, []);

  const clearResult = () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setResult(null);
  };

  const handleAddFiles = async (files: File[]) => {
    clearResult();
    setError('');
    const added: QueuedMergeItem[] = [];

    for (const file of files) {
      const isPdf = isPdfLike(file.name, file.type);
      try {
        if (isPdf) {
          const outcome = await inspectAndPreparePdf(file);
          if (outcome.status === 'corrupt') {
            setError(`"${file.name}": ${outcome.reason}`);
            continue;
          }
          if (outcome.status === 'needs-password') {
            setLockedPdfQueue({
              fileName: outcome.fileName,
              bytes: outcome.encryptedBytes,
              hasDigitalSignatures: outcome.hasDigitalSignatures,
            });
            continue;
          }
          setNotices((prev) => ({
            ownerRestrictionNote: prev.ownerRestrictionNote ?? outcome.notices.ownerRestrictionNote,
            signedWarning: prev.signedWarning ?? outcome.notices.signedWarning,
            largeBatchWarning: prev.largeBatchWarning ?? outcome.notices.largeBatchWarning,
          }));
          added.push({
            id: `merge-${++nextMergeSeq}`,
            file: outcome.file,
            kind: 'pdf',
            pages: outcome.pageCount,
          });
        } else {
          const norm = await normalizeImageInputFile(file);
          added.push({
            id: `merge-${++nextMergeSeq}`,
            file: norm.file,
            kind: 'image',
            pages: 1,
          });
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : `Could not read "${file.name}". It may be damaged.`
        );
      }
    }

    if (added.length > 0) {
      setQueue((prev) => [...prev, ...added]);
    }
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    clearResult();
    setQueue((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeItem = (id: string) => {
    clearResult();
    setQueue((prev) => prev.filter((it) => it.id !== id));
  };

  const handleMerge = async () => {
    if (queue.length === 0 || busy) return;
    clearResult();
    setError('');
    setBusy(true);

    try {
      const inputs: MergeSourceItem[] = [];
      for (const entry of queue) {
        if (entry.kind === 'pdf') {
          inputs.push({
            kind: 'pdf',
            name: entry.file.name,
            bytes: new Uint8Array(await entry.file.arrayBuffer()),
          });
        } else {
          const norm = await normalizeImageFileForPdf(entry.file);
          inputs.push({
            kind: 'image',
            name: entry.file.name,
            ...norm,
          });
        }
      }

      const mergedBytes = await mergeInputsToPdf(inputs, paperPreset);
      const totalPages = await getPdfPageCount(mergedBytes);
      const blob = new Blob([new Uint8Array(mergedBytes)], {
        type: 'application/pdf',
      });
      const url = URL.createObjectURL(blob);
      activeUrlRef.current = url;

      setResult({
        url,
        name: 'combined-document.pdf',
        bytes: mergedBytes.byteLength,
        pageCount: totalPages,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not combine these files cleanly.'
      );
    } finally {
      setBusy(false);
    }
  };

  const totalPagesEstimate = queue.reduce((sum, q) => sum + q.pages, 0);
  const totalBytesEstimate = queue.reduce((sum, q) => sum + q.file.size, 0);

  useWorkspaceHandoff('merge', (files) => handleAddFiles(files));

  return (
    <PdfWorkspaceLayout
      currentPath="/pdf/merge"
      title="Merge PDFs & Photos"
      subtitle="Combine multiple PDFs and camera photos (JPG, PNG, WebP) into one organized document—in the exact order you want."
      quickSummaryTitle="Join essays, cover pages & photos in one click"
      quickSummaryBody="Drop PDFs and images together, arrange their order using the up/down arrows, and save a single unified PDF directly from your browser."
      specsHeading="Merge PDFs at a glance"
      specs={[
        { label: 'Accepted files', value: 'PDF documents plus JPG, PNG, and WebP photos' },
        { label: 'Page sizing for photos', value: 'A4, US Letter, or exact photo dimensions' },
        { label: 'Where it runs', value: '100% on your device · Never uploaded', highlight: true },
      ]}
      faqs={[
        {
          question: 'Can I mix PDF files and phone photos together?',
          answer: 'Yes! You can combine a PDF cover sheet, typed report PDF, and JPG lab sketches in one ordered file.',
        },
        {
          question: 'How do I change the order of files?',
          answer: 'Use the up and down arrow buttons on any item in the list before clicking Combine into One PDF.',
        },
      ]}
    >
      <div className="space-y-5">
        {lockedPdfQueue && (
          <PdfPasswordPrompt
            fileName={lockedPdfQueue.fileName}
            encryptedBytes={lockedPdfQueue.bytes}
            hasDigitalSignatures={lockedPdfQueue.hasDigitalSignatures}
            onUnlocked={async (unlockedFile, unlockNotices) => {
              setLockedPdfQueue(null);
              const prep = await inspectAndPreparePdf(unlockedFile);
              if (prep.status === 'ready') {
                setNotices((prev) => ({
                  ownerRestrictionNote: prev.ownerRestrictionNote ?? unlockNotices.ownerRestrictionNote,
                  signedWarning: prev.signedWarning ?? unlockNotices.signedWarning,
                  largeBatchWarning: prev.largeBatchWarning ?? prep.notices.largeBatchWarning,
                }));
                setQueue((prev) => [
                  ...prev,
                  {
                    id: `merge-${++nextMergeSeq}`,
                    file: prep.file,
                    kind: 'pdf',
                    pages: prep.pageCount,
                  },
                ]);
              }
            }}
            onCancel={() => setLockedPdfQueue(null)}
          />
        )}

        <PdfDropZone
          onFilesSelected={handleAddFiles}
          multiple={true}
          acceptImages={true}
          compact={queue.length > 0}
          title={queue.length > 0 ? 'Add more PDFs or photos' : 'Drop PDFs or photos here to combine'}
          subtitle="Mix PDFs with JPG, PNG, WebP, or iPhone HEIC photos in one queue."
        />

        {queue.length > 0 && (
          <div className="studio-tray">
            <div className="studio-card p-5 sm:p-6 space-y-5">
              <PdfPreflightNotices notices={notices} />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-edge">
                <div>
                  <h2 className="text-[15px] font-bold text-ink">
                    File Order ({queue.length} {queue.length === 1 ? 'item' : 'items'} · {totalPagesEstimate}{' '}
                    {totalPagesEstimate === 1 ? 'page' : 'pages'} · ~{formatBytes(totalBytesEstimate)})
                  </h2>
                  <p className="text-[12px] text-ink-muted">
                    Files are joined from top to bottom.
                  </p>
                </div>

                <AnimatedTabs
                  ariaLabel="Paper size for images"
                  value={paperPreset}
                  size="sm"
                  onChange={(id) => {
                    clearResult();
                    setPaperPreset(id as PagePaperPreset);
                  }}
                  items={[
                    { id: 'a4', label: 'A4 Page' },
                    { id: 'letter', label: 'US Letter' },
                    { id: 'fit', label: 'Match Photo' },
                  ]}
                />
              </div>

              <div className="space-y-2">
                {queue.map((item, idx) => (
                  <div
                    key={item.id}
                    className="studio-tile px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-ink-subtle w-5 text-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="w-8 h-8 rounded-lg bg-surface-strong border border-edge flex items-center justify-center text-primary shrink-0">
                        {item.kind === 'pdf' ? (
                          <FileText className="w-4 h-4" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-accent" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink truncate">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-ink-muted font-mono">
                          {formatBytes(item.file.size)} · {item.pages}{' '}
                          {item.pages === 1 ? 'page' : 'pages'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${item.file.name} up`}
                        className="w-8 h-8 rounded-full bg-surface hover:bg-surface-strong border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === queue.length - 1}
                        aria-label={`Move ${item.file.name} down`}
                        className="w-8 h-8 rounded-full bg-surface hover:bg-surface-strong border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.file.name}`}
                        className="w-8 h-8 rounded-full bg-surface hover:bg-[var(--danger-soft)] border border-edge flex items-center justify-center text-ink-muted hover:text-[var(--danger)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearResult();
                    setQueue([]);
                  }}
                  className="text-[12px] font-semibold text-ink-muted hover:text-ink"
                >
                  Clear list
                </button>

                <button
                  type="button"
                  onClick={handleMerge}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold active:scale-[0.98] transition-colors shadow-md disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Combining files...</span>
                    </>
                  ) : (
                    <>
                      <Layers className="w-4 h-4" />
                      <span>Combine into One PDF</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="studio-card p-4 border-[var(--danger-border)] bg-[var(--danger-soft)] text-[13px] text-ink">
            {error}
          </div>
        )}

        {result && (
          <PdfResultBanner
            fileName={result.name}
            downloadUrl={result.url}
            outputBytes={result.bytes}
            pageCount={result.pageCount}
            onReset={() => {
              clearResult();
              setQueue([]);
            }}
          />
        )}
      </div>
    </PdfWorkspaceLayout>
  );
}
