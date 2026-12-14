'use client';

import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Image as ImageIcon, Loader2 } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { formatBytes } from '@/lib/engine';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import { renderPdfPagesToBlobs } from '@/lib/pdf/pdf-render';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

interface ExportedPageCard {
  pageNumber: number;
  url: string;
  blob: Blob;
  width: number;
  height: number;
}

export function PdfToImageClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [notices, setNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdf, setLockedPdf] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [format, setFormat] = useState<'jpg' | 'png' | 'webp'>('png');
  const [resolution, setResolution] = useState<number>(2.0);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [pages, setPages] = useState<ExportedPageCard[]>([]);

  const urlsRef = useRef<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      abortRef.current?.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const clearOutputs = () => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
    setPages([]);
  };

  const handleSelectFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    clearOutputs();
    setError('');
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
      setFile(outcome.file);
      setPageCount(outcome.pageCount);
      setNotices(outcome.notices);
    } catch {
      setError("Could not read that PDF — it may be damaged.");
      setFile(null);
    }
  };

  const handleConvert = async () => {
    if (!file || busy) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    clearOutputs();
    setError('');
    setBusy(true);
    setProgress(`Rendering pages (0/${pageCount})...`);

    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const rendered = await renderPdfPagesToBlobs(buf, format, {
        scale: resolution,
        quality: 0.9,
        signal: controller.signal,
        onProgress: (done, total) => setProgress(`Rendering pages (${done}/${total})...`),
      });

      const created: ExportedPageCard[] = rendered.map((r) => {
        const url = URL.createObjectURL(r.blob);
        urlsRef.current.push(url);
        return {
          pageNumber: r.pageNumber,
          url,
          blob: r.blob,
          width: r.width,
          height: r.height,
        };
      });
      setPages(created);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Cancelled.');
      } else {
        setError(
          err instanceof Error ? err.message : 'Could not render pages from this PDF.'
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setBusy(false);
      setProgress('');
    }
  };

  const handleDownloadAllZip = async () => {
    if (!file || pages.length === 0) return;
    const base = file.name.replace(/\.pdf$/i, '') || 'document';
    const zip = new JSZip();
    for (const p of pages) {
      zip.file(`${base}-page-${p.pageNumber}.${format}`, p.blob);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${base}-images.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const baseName = file?.name.replace(/\.pdf$/i, '') || 'page';

  useWorkspaceHandoff('pdf', (files) => handleSelectFile(files));

  return (
    <PdfWorkspaceLayout
      currentPath="/pdf/to-image"
      title="PDF to Images"
      subtitle="Save PDF pages as crisp JPG, PNG, or WebP pictures for presentations, social posts, or quick viewing—individually or in a ZIP."
      quickSummaryTitle="Turn PDF slides or sheets into sharp images"
      quickSummaryBody="Drop any PDF, pick PNG for sharp diagrams or JPG for lightweight photos, and save every page directly on your device without server uploads."
      specsHeading="PDF to Images at a glance"
      specs={[
        { label: 'Picture formats', value: 'PNG (sharp diagrams), JPG (photos), WebP (lightweight)' },
        { label: 'Batch export', value: 'Save individual pages or download all in one ZIP' },
        { label: 'Where it runs', value: '100% inside your browser · Never uploaded', highlight: true },
      ]}
      faqs={[
        {
          question: 'Should I save pages as PNG or JPG?',
          answer: 'Choose PNG when pages contain small text, code, or charts. Choose JPG when you want smaller image files to text or attach.',
        },
        {
          question: 'Need to go the other direction (Photos to PDF)?',
          answer: 'Click Images to PDF right above this section to combine photos into one A4 or Letter PDF.',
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
              setFile(unlockedFile);
              setNotices(unlockNotices);
              const prep = await inspectAndPreparePdf(unlockedFile);
              if (prep.status === 'ready') setPageCount(prep.pageCount);
            }}
            onCancel={() => {
              setLockedPdf(null);
              setError('');
            }}
          />
        ) : !file ? (
          <PdfDropZone
            onFilesSelected={handleSelectFile}
            title="Drop your PDF here to save pages as images"
            subtitle="Works smoothly for lecture slides, worksheets, and diagrams."
          />
        ) : (
          <div className="studio-tray">
            <div className="studio-card p-6 space-y-5">
              <PdfPreflightNotices notices={notices} />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-edge">
                <div>
                  <p className="text-[14px] font-bold text-ink truncate max-w-md">
                    {file.name}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatBytes(file.size)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearOutputs();
                    setFile(null);
                  }}
                  className="self-start sm:self-center text-[12px] font-semibold text-ink-muted hover:text-ink underline underline-offset-4"
                >
                  Choose different PDF
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="block text-[12px] font-semibold text-ink">
                    Image format
                  </span>
                  <AnimatedTabs
                    ariaLabel="Output image format"
                    value={format}
                    size="sm"
                    onChange={(id) => {
                      clearOutputs();
                      setFormat(id as 'jpg' | 'png' | 'webp');
                    }}
                    items={[
                      { id: 'png', label: 'PNG (Sharp)' },
                      { id: 'jpg', label: 'JPG (Small)' },
                      { id: 'webp', label: 'WebP (Lightest)' },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[12px] font-semibold text-ink">
                    Sharpness
                  </span>
                  <AnimatedTabs
                    ariaLabel="Export resolution"
                    value={String(resolution)}
                    size="sm"
                    onChange={(id) => {
                      clearOutputs();
                      setResolution(Number(id));
                    }}
                    items={[
                      { id: '1.5', label: 'Standard (1.5x)' },
                      { id: '2', label: 'Crisp (2x)' },
                    ]}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                {busy && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="h-11 px-4 rounded-full bg-surface border border-edge text-[13px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleConvert}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold active:scale-[0.98] transition-colors shadow-md disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{progress || 'Converting...'}</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4" />
                      <span>Convert All Pages</span>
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

        {pages.length > 0 && (
          <div className="studio-tray tab-panel-enter">
            <div className="studio-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[15px] font-bold text-ink">
                  {pages.length} {pages.length === 1 ? 'image' : 'images'} ready
                </p>

                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadAllZip}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-md"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Save All as ZIP</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {pages.map((p) => (
                  <div key={p.pageNumber} className="studio-tile p-2.5 space-y-2">
                    <div className="rounded-lg bg-white aspect-[3/4] overflow-hidden flex items-center justify-center border border-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url}
                        alt={`Page ${p.pageNumber}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-ink">
                        Page {p.pageNumber}{' '}
                        <span className="text-ink-subtle font-normal">
                          · {formatBytes(p.blob.size)}
                        </span>
                      </span>
                      <a
                        href={p.url}
                        download={`${baseName}-page-${p.pageNumber}.${format}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft text-primary font-semibold hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>Save</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </PdfWorkspaceLayout>
  );
}
