'use client';

import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Check, Download, Loader2, Scissors } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { parsePageRanges, splitEveryN } from '@/lib/pdf/page-ranges';
import {
  extractPdfPages,
  splitPdfIntoGroups,
} from '@/lib/pdf/pdf-core';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import {
  renderPdfThumbnails,
  type RenderedPageThumbnail,
} from '@/lib/pdf/pdf-render';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

type SplitMode = 'visual' | 'range' | 'chunks';

export function SplitPdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [notices, setNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdf, setLockedPdf] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [thumbs, setThumbs] = useState<RenderedPageThumbnail[]>([]);
  const [thumbProgress, setThumbProgress] = useState('');
  const [mode, setMode] = useState<SplitMode>('visual');
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [lastClickedPage, setLastClickedPage] = useState<number | null>(null);
  const [rangeText, setRangeText] = useState('1-3');
  const [chunkSize, setChunkSize] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [singleResult, setSingleResult] = useState<{
    url: string;
    name: string;
    bytes: number;
    pages: number;
  } | null>(null);
  const [zipResult, setZipResult] = useState<{
    url: string;
    name: string;
    fileCount: number;
  } | null>(null);

  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    };
  }, []);

  const clearOutputs = () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setSingleResult(null);
    setZipResult(null);
  };

  const loadPreparedPdf = async (
    targetFile: File,
    count: number,
    prepNotices: PdfPreflightNoticesState
  ) => {
    setFile(targetFile);
    setPageCount(count);
    setNotices(prepNotices);
    setSelectedPages(new Set(count >= 1 ? [1] : []));
    setRangeText(count >= 3 ? '1-3' : `1-${count}`);

    const buf = new Uint8Array(await targetFile.arrayBuffer());
    setThumbProgress(`Loading previews (0/${count})...`);
    const previewPages = await renderPdfThumbnails(buf, {
      scale: 0.32,
      onProgress: (done, total) => setThumbProgress(`Loading previews (${done}/${total})...`),
    });
    setThumbs(previewPages);
    setThumbProgress('');
  };

  const handleFileSelect = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    clearOutputs();
    setError('');
    setThumbs([]);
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
      await loadPreparedPdf(outcome.file, outcome.pageCount, outcome.notices);
    } catch {
      setError("Could not read that PDF — it may be damaged.");
      setFile(null);
      setThumbProgress('');
    }
  };

  const togglePage = (p: number, shiftKey = false) => {
    clearOutputs();
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastClickedPage !== null) {
        const lo = Math.min(lastClickedPage, p);
        const hi = Math.max(lastClickedPage, p);
        for (let page = lo; page <= hi; page += 1) {
          next.add(page);
        }
      } else {
        if (next.has(p)) next.delete(p);
        else next.add(p);
      }
      return next;
    });
    setLastClickedPage(p);
  };

  const handleRunSplit = async () => {
    if (!file || busy) return;
    clearOutputs();
    setError('');
    setBusy(true);

    try {
      const srcBytes = new Uint8Array(await file.arrayBuffer());
      const base = file.name.replace(/\.pdf$/i, '') || 'document';

      if (mode === 'chunks') {
        const groups = splitEveryN(pageCount, chunkSize);
        const parts = await splitPdfIntoGroups(srcBytes, groups);
        const zip = new JSZip();
        parts.forEach((bytes, idx) => {
          zip.file(`${base}-part-${idx + 1}.pdf`, bytes);
        });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        activeUrlRef.current = url;
        setZipResult({
          url,
          name: `${base}-split-${parts.length}-parts.zip`,
          fileCount: parts.length,
        });
        return;
      }

      let pagesToExtract: number[] = [];
      if (mode === 'visual') {
        pagesToExtract = Array.from(selectedPages).sort((a, b) => a - b);
        if (pagesToExtract.length === 0) {
          setError('Click at least one page to keep.');
          return;
        }
      } else {
        const parsed = parsePageRanges(rangeText, pageCount);
        if (parsed.error) {
          setError(parsed.error);
          return;
        }
        pagesToExtract = parsed.pages;
      }

      const outBytes = await extractPdfPages(srcBytes, pagesToExtract);
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      activeUrlRef.current = url;

      setSingleResult({
        url,
        name: `${base}-pages.pdf`,
        bytes: outBytes.byteLength,
        pages: pagesToExtract.length,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not split this PDF cleanly.'
      );
    } finally {
      setBusy(false);
    }
  };

  useWorkspaceHandoff('pdf', (files) => handleFileSelect(files));

  return (
    <PdfWorkspaceLayout
      currentPath="/pdf/split"
      title="Split PDF & Extract Pages"
      subtitle="Pull out just the pages or chapter you need from a long reading—or split every N pages into separate files."
      quickSummaryTitle="Only save the pages you actually need"
      quickSummaryBody="Click thumbnails visually, type page ranges like 1-3, 5, or divide a textbook automatically every 10 pages into a tidy ZIP folder."
      specsHeading="Split PDF at a glance"
      specs={[
        { label: 'Three ways to split', value: 'Click pages visually, type range (1-3, 5), or every N pages' },
        { label: 'Multi-part output', value: 'Bundled cleanly into a single ZIP file' },
        { label: 'Where it runs', value: '100% inside your browser · Never uploaded', highlight: true },
      ]}
      faqs={[
        {
          question: 'Can I extract non-consecutive pages like pages 2, 5, and 8–10?',
          answer: 'Yes! Either click those thumbnails in Pick Pages mode or type "2, 5, 8-10" in Type Range.',
        },
        {
          question: 'Will splitting affect text search or quality?',
          answer: 'No. Every saved page keeps original fonts, drawings, and selectable text intact.',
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
                await loadPreparedPdf(prep.file, prep.pageCount, {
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
            onFilesSelected={handleFileSelect}
            title="Drop your PDF here to pick or split pages"
            subtitle="Works smoothly on syllabi, lab manuals, and long chapters."
          />
        ) : (
          <div className="studio-tray">
            <div className="studio-card p-6 space-y-5">
              <PdfPreflightNotices notices={notices} />
              {/* Top Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-edge">
                <div>
                  <p className="text-[14px] font-bold text-ink truncate max-w-md">
                    {file.name}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'} total
                    {thumbProgress ? ` · ${thumbProgress}` : ''}
                  </p>
                </div>

                <AnimatedTabs
                  ariaLabel="PDF split method"
                  value={mode}
                  size="sm"
                  onChange={(id) => {
                    clearOutputs();
                    setError('');
                    setMode(id as SplitMode);
                  }}
                  items={[
                    { id: 'visual', label: 'Pick Pages' },
                    { id: 'range', label: 'Type Range' },
                    { id: 'chunks', label: 'Every N Pages' },
                  ]}
                />
              </div>

              {/* Mode Panels */}
              {mode === 'visual' && (
                <div className="space-y-4 tab-panel-enter">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <span className="text-ink-muted">
                      Selected:{' '}
                      <strong className="text-ink">
                        {selectedPages.size} of {pageCount} pages
                      </strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPages(
                            new Set(Array.from({ length: pageCount }, (_, i) => i + 1))
                          )
                        }
                        className="px-3 py-1 rounded-full bg-surface border border-edge text-ink-muted hover:text-ink font-semibold"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPages(new Set())}
                        className="px-3 py-1 rounded-full bg-surface border border-edge text-ink-muted hover:text-ink font-semibold"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {thumbs.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 max-h-[420px] overflow-y-auto pr-1">
                      {thumbs.map((t) => {
                        const isSelected = selectedPages.has(t.pageNumber);
                        return (
                          <button
                            key={t.pageNumber}
                            type="button"
                            onClick={(e) => togglePage(t.pageNumber, e.shiftKey)}
                            className={`group p-2 rounded-[var(--radius-inner)] text-left transition-colors ${
                              isSelected
                                ? 'bg-primary-soft border border-primary'
                                : 'bg-surface border border-edge hover:border-edge-strong'
                            }`}
                          >
                            <div className="relative rounded-lg overflow-hidden bg-white aspect-[3/4] mb-1.5">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={t.dataUrl}
                                alt={`Page ${t.pageNumber}`}
                                className="w-full h-full object-contain"
                              />
                              <span
                                className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                                  isSelected
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-black/40 text-white'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                              </span>
                            </div>
                            <p className="text-[11px] font-semibold text-center text-ink">
                              Page {t.pageNumber}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="studio-tile p-8 text-center text-[13px] text-ink-muted flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span>Rendering page previews...</span>
                    </div>
                  )}
                </div>
              )}

              {mode === 'range' && (
                <div className="studio-tile p-5 space-y-2.5 tab-panel-enter">
                  <label htmlFor="page-range-input" className="block text-[13px] font-semibold text-ink">
                    Pages to keep (1 to {pageCount})
                  </label>
                  <input
                    id="page-range-input"
                    type="text"
                    value={rangeText}
                    onChange={(e) => {
                      clearOutputs();
                      setRangeText(e.target.value);
                    }}
                    placeholder="Example: 1-3, 5, 8-10"
                    className="w-full h-11 px-4 rounded-[var(--radius-inner)] bg-surface-strong border border-edge text-[14px] text-ink font-mono focus:outline-none focus:border-primary/60"
                  />
                  <p className="text-[12px] text-ink-muted">
                    Use commas for separate pages and hyphens for ranges (example: <code className="text-ink">1-4, 7, 10-12</code>).
                  </p>
                </div>
              )}

              {mode === 'chunks' && (
                <div className="studio-tile p-5 space-y-2.5 tab-panel-enter">
                  <label htmlFor="chunk-size-input" className="block text-[13px] font-semibold text-ink">
                    Pages per split file
                  </label>
                  <input
                    id="chunk-size-input"
                    type="number"
                    min={1}
                    max={Math.max(1, pageCount)}
                    value={chunkSize}
                    onChange={(e) => {
                      clearOutputs();
                      setChunkSize(Math.max(1, Number(e.target.value) || 1));
                    }}
                    className="w-36 h-11 px-4 rounded-[var(--radius-inner)] bg-surface-strong border border-edge text-[14px] text-ink font-mono focus:outline-none focus:border-primary/60"
                  />
                  <p className="text-[12px] text-ink-muted">
                    This will divide {pageCount} pages into{' '}
                    <strong className="text-ink">
                      {Math.ceil(pageCount / Math.max(1, chunkSize))}
                    </strong>{' '}
                    separate PDFs packed into one ZIP download.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    clearOutputs();
                    setFile(null);
                  }}
                  className="text-[12px] font-semibold text-ink-muted hover:text-ink"
                >
                  Choose another PDF
                </button>

                <button
                  type="button"
                  onClick={handleRunSplit}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold active:scale-[0.98] transition-colors shadow-md disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Splitting PDF...</span>
                    </>
                  ) : (
                    <>
                      <Scissors className="w-4 h-4" />
                      <span>
                        {mode === 'chunks' ? 'Split & Pack ZIP' : 'Save Selected Pages'}
                      </span>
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

        {singleResult && (
          <PdfResultBanner
            fileName={singleResult.name}
            downloadUrl={singleResult.url}
            outputBytes={singleResult.bytes}
            pageCount={singleResult.pages}
            onReset={() => {
              clearOutputs();
              setFile(null);
            }}
          />
        )}

        {zipResult && (
          <div className="studio-tray tab-panel-enter">
            <div className="studio-card p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[15px] font-bold text-ink">{zipResult.name}</p>
                <p className="text-[12px] text-ink-muted">
                  Contains {zipResult.fileCount} separate PDF files
                </p>
              </div>
              <a
                href={zipResult.url}
                download={zipResult.name}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-md"
              >
                <Download className="w-4 h-4" />
                <span>Download ZIP</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </PdfWorkspaceLayout>
  );
}
