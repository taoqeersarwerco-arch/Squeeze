'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  FilePlus2,
  GripVertical,
  Loader2,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
} from 'lucide-react';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import {
  rebuildPdfWithPageOps,
  type OrganizedPageOp,
} from '@/lib/pdf/pdf-core';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import { renderPdfThumbnails } from '@/lib/pdf/pdf-render';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

interface EditablePageCard {
  id: string;
  kind: 'page' | 'blank';
  sourceIndex: number; // 0-based original page index (-1 for blank)
  originalPageNumber: number;
  rotationDelta: number; // 0, 90, 180, 270
  width: number;
  height: number;
  dataUrl?: string;
}

let nextOrgSeq = 0;

export function OrganizePdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [cards, setCards] = useState<EditablePageCard[]>([]);
  const [notices, setNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdf, setLockedPdf] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);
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

  const loadOrganizePdf = async (
    targetFile: File,
    prepNotices: PdfPreflightNoticesState
  ) => {
    setFile(targetFile);
    setNotices(prepNotices);
    setLoadingThumbs(true);
    try {
      const bytes = new Uint8Array(await targetFile.arrayBuffer());
      const thumbs = await renderPdfThumbnails(bytes, { scale: 0.34 });
      setCards(
        thumbs.map((t) => ({
          id: `p-${t.pageNumber}-${++nextOrgSeq}`,
          kind: 'page',
          sourceIndex: t.pageNumber - 1,
          originalPageNumber: t.pageNumber,
          rotationDelta: 0,
          width: t.width,
          height: t.height,
          dataUrl: t.dataUrl,
        }))
      );
    } finally {
      setLoadingThumbs(false);
    }
  };

  const handleSelectFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    clearResult();
    setError('');
    setCards([]);
    setLockedPdf(null);
    setNotices({});

    try {
      const outcome = await inspectAndPreparePdf(picked);
      if (outcome.status === 'corrupt') {
        setError(outcome.reason);
        setFile(null);
        return;
      }
      if (outcome.status === 'needs-password') {
        setFile(null);
        setLockedPdf({
          fileName: outcome.fileName,
          bytes: outcome.encryptedBytes,
          hasDigitalSignatures: outcome.hasDigitalSignatures,
        });
        return;
      }
      await loadOrganizePdf(outcome.file, outcome.notices);
    } catch {
      setError("Could not open that PDF — it may be damaged.");
      setFile(null);
      setLoadingThumbs(false);
    }
  };

  const rotateCard = (id: string, delta: 90 | -90) => {
    clearResult();
    setCards((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, rotationDelta: (((c.rotationDelta + delta) % 360) + 360) % 360 }
          : c
      )
    );
  };

  const moveCard = (index: number, delta: -1 | 1) => {
    clearResult();
    setCards((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const duplicateCard = (index: number) => {
    clearResult();
    setCards((prev) => {
      const source = prev[index];
      const clone: EditablePageCard = {
        ...source,
        id: `dup-${++nextOrgSeq}`,
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, clone);
      return copy;
    });
  };

  const insertBlankAfter = (index: number) => {
    clearResult();
    setCards((prev) => {
      const refCard = prev[index];
      const blank: EditablePageCard = {
        id: `blank-${++nextOrgSeq}`,
        kind: 'blank',
        sourceIndex: -1,
        originalPageNumber: 0,
        rotationDelta: 0,
        width: refCard?.width || 595,
        height: refCard?.height || 842,
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, blank);
      return copy;
    });
  };

  const removeCard = (id: string) => {
    clearResult();
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSave = async () => {
    if (!file || cards.length === 0 || busy) return;
    clearResult();
    setError('');
    setBusy(true);

    try {
      const srcBytes = new Uint8Array(await file.arrayBuffer());
      const ops: OrganizedPageOp[] = cards.map((c) =>
        c.kind === 'blank'
          ? { type: 'blank', width: c.width, height: c.height }
          : { type: 'page', sourceIndex: c.sourceIndex, rotationDelta: c.rotationDelta }
      );

      const rebuilt = await rebuildPdfWithPageOps(srcBytes, ops);
      const blob = new Blob([new Uint8Array(rebuilt)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      activeUrlRef.current = url;

      const base = file.name.replace(/\.pdf$/i, '') || 'document';
      setResult({
        url,
        name: `${base}-organized.pdf`,
        bytes: rebuilt.byteLength,
        pageCount: cards.length,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save updated pages.'
      );
    } finally {
      setBusy(false);
    }
  };

  useWorkspaceHandoff('pdf', (files) => handleSelectFile(files));

  return (
    <PdfWorkspaceLayout
      currentPath="/pdf/organize"
      title="Reorder & Rotate PDF Pages"
      subtitle="Fix sideways scans, delete blank sheets, rearrange pages, or insert clean separator pages before turning in your work."
      quickSummaryTitle="Fix upside-down or out-of-order scans quickly"
      quickSummaryBody="Rotate any crooked page by 90°, swap page positions left or right, remove extra pages, and download the repaired PDF without touching external servers."
      specsHeading="Page Organizer at a glance"
      specs={[
        { label: 'Quick edits', value: 'Rotate 90°, reorder left/right, delete, duplicate, add blank page' },
        { label: 'Preview', value: 'Live rotated thumbnails rendered directly on your device' },
        { label: 'Where it runs', value: '100% inside your browser · Zero uploads', highlight: true },
      ]}
      faqs={[
        {
          question: 'Can I rotate only one sideways page instead of the whole PDF?',
          answer: 'Yes. Each page card has its own Rotate Left and Rotate Right buttons.',
        },
        {
          question: 'What if I deleted a page by mistake?',
          answer: 'Click Choose different PDF to reload the original file cleanly anytime—your original file on disk is never modified.',
        },
      ]}
    >
      <div className="space-y-5">
        {lockedPdf ? (
          <PdfPasswordPrompt
            fileName={lockedPdf.fileName}
            encryptedBytes={lockedPdf.bytes}
            hasDigitalSignatures={lockedPdf.hasDigitalSignatures}
            onUnlocked={async (unlockedFile, unlockNotices) => {
              setLockedPdf(null);
              const prep = await inspectAndPreparePdf(unlockedFile);
              if (prep.status === 'ready') {
                await loadOrganizePdf(prep.file, {
                  ...unlockNotices,
                  largeBatchWarning: prep.notices.largeBatchWarning,
                });
              }
            }}
            onCancel={() => {
              setLockedPdf(null);
              setError('');
            }}
          />
        ) : !file ? (
          <PdfDropZone
            onFilesSelected={handleSelectFile}
            title="Drop your PDF here to rotate or reorder pages"
            subtitle="Great for fixing sideways phone scans or deleting blank pages."
          />
        ) : (
          <div className="studio-tray">
            <div className="studio-card p-6 space-y-5">
              <PdfPreflightNotices notices={notices} />
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-edge">
                <div>
                  <p className="text-[14px] font-bold text-ink truncate max-w-md">
                    {file.name}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {cards.length} {cards.length === 1 ? 'page' : 'pages'} in final order
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      clearResult();
                      setFile(null);
                      setCards([]);
                    }}
                    className="text-[12px] font-semibold text-ink-muted hover:text-ink underline underline-offset-4"
                  >
                    Choose different PDF
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={busy || cards.length === 0 || loadingThumbs}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-md disabled:opacity-50"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving PDF...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save Updated PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {loadingThumbs ? (
                <div className="studio-tile p-10 text-center text-[13px] text-ink-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Loading page thumbnails...</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {cards.map((card, idx) => (
                    <div
                      key={card.id}
                      draggable
                      tabIndex={0}
                      aria-label={`Page ${idx + 1}. Drag or press Alt+ArrowLeft / Alt+ArrowUp and Alt+ArrowRight / Alt+ArrowDown to reorder.`}
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dropTargetIdx !== idx) setDropTargetIdx(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIdx !== null && dragIdx !== idx) {
                          clearResult();
                          setCards((prev) => {
                            const next = [...prev];
                            const [picked] = next.splice(dragIdx, 1);
                            next.splice(idx, 0, picked);
                            return next;
                          });
                        }
                        setDragIdx(null);
                        setDropTargetIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragIdx(null);
                        setDropTargetIdx(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
                          e.preventDefault();
                          moveCard(idx, -1);
                        } else if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) {
                          e.preventDefault();
                          moveCard(idx, 1);
                        }
                      }}
                      className={`studio-tile p-3 flex flex-col justify-between gap-2.5 cursor-grab active:cursor-grabbing transition-shadow ${
                        dropTargetIdx === idx && dragIdx !== idx ? 'ring-2 ring-primary' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 text-ink">
                          <GripVertical className="w-3 h-3 text-ink-subtle shrink-0" />
                          <span>
                            #{idx + 1}{' '}
                            <span className="text-ink-subtle font-normal">
                              {card.kind === 'blank'
                                ? '(Blank)'
                                : `(Orig ${card.originalPageNumber})`}
                            </span>
                          </span>
                        </span>
                        {card.rotationDelta !== 0 && (
                          <span className="text-primary font-mono">{card.rotationDelta}°</span>
                        )}
                      </div>

                      <div className="rounded-lg bg-white aspect-[3/4] overflow-hidden flex items-center justify-center p-1 border border-black/10">
                        {card.kind === 'blank' ? (
                          <span className="text-[11px] font-medium text-[#545966]">
                            Blank Sheet
                          </span>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={card.dataUrl}
                            alt={`Page ${idx + 1}`}
                            style={{ transform: `rotate(${card.rotationDelta}deg)` }}
                            className="max-w-full max-h-full object-contain transition-transform duration-200"
                          />
                        )}
                      </div>

                      {/* Page Action Toolbar */}
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          onClick={() => rotateCard(card.id, -90)}
                          disabled={card.kind === 'blank'}
                          title="Rotate left 90°"
                          aria-label={`Rotate page ${idx + 1} left`}
                          className="h-7 rounded-md bg-surface-strong hover:bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => rotateCard(card.id, 90)}
                          disabled={card.kind === 'blank'}
                          title="Rotate right 90°"
                          aria-label={`Rotate page ${idx + 1} right`}
                          className="h-7 rounded-md bg-surface-strong hover:bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCard(card.id)}
                          disabled={cards.length <= 1}
                          title="Delete page"
                          aria-label={`Delete page ${idx + 1}`}
                          className="h-7 rounded-md bg-surface-strong hover:bg-[var(--danger-soft)] border border-edge flex items-center justify-center text-ink-muted hover:text-[var(--danger)] disabled:opacity-35"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => moveCard(idx, -1)}
                          disabled={idx === 0}
                          title="Move earlier"
                          aria-label={`Move page ${idx + 1} left`}
                          className="h-7 rounded-md bg-surface-strong hover:bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateCard(idx)}
                          title="Duplicate page"
                          aria-label={`Duplicate page ${idx + 1}`}
                          className="h-7 rounded-md bg-surface-strong hover:bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCard(idx, 1)}
                          disabled={idx === cards.length - 1}
                          title="Move later"
                          aria-label={`Move page ${idx + 1} right`}
                          className="h-7 rounded-md bg-surface-strong hover:bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => insertBlankAfter(idx)}
                        className="w-full py-1 rounded-md bg-surface border border-edge hover:border-edge-strong text-[11px] font-medium text-ink-muted hover:text-ink flex items-center justify-center gap-1"
                      >
                        <FilePlus2 className="w-3 h-3" />
                        <span>Insert blank after</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
              setFile(null);
              setCards([]);
            }}
          />
        )}
      </div>
    </PdfWorkspaceLayout>
  );
}
