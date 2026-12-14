'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FileText, Loader2, Shrink } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import { formatBytes } from '@/lib/engine';
import { getPdfPageCount } from '@/lib/pdf/pdf-core';
import { compressPdf, type PdfCompressionMode } from '@/lib/pdf/pdf-compress';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

const PORTAL_CAPS = [
  { kb: 200, label: 'Under 200 KB', hint: 'Strict ID / scholarship cap' },
  { kb: 500, label: 'Under 500 KB', hint: 'Common exam form cap' },
  { kb: 1024, label: 'Under 1 MB', hint: 'Assignment upload cap' },
  { kb: 2048, label: 'Under 2 MB', hint: 'Large report cap' },
];

export function CompressPdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<PdfCompressionMode>('portal');
  const [targetKb, setTargetKb] = useState<number>(500);
  const [stripMetadata, setStripMetadata] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    name: string;
    bytes: number;
    originalBytes: number;
    note?: string;
  } | null>(null);

  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
    };
  }, []);

  const clearResult = () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setResult(null);
  };

  const handleSelectFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    clearResult();
    setError('');
    setFile(picked);
    setPageCount(0);
    try {
      const buf = await picked.arrayBuffer();
      const count = await getPdfPageCount(buf);
      setPageCount(count);
    } catch {
      setError('Could not read that PDF. Make sure it is not password-locked.');
      setFile(null);
    }
  };

  const handleCompress = async () => {
    if (!file || busy) return;
    clearResult();
    setError('');
    setBusy(true);
    setStatusLabel('Reading PDF...');
    try {
      const sourceBytes = new Uint8Array(await file.arrayBuffer());
      const out = await compressPdf(sourceBytes, {
        mode,
        targetKb,
        stripMetadata,
        onProgress: setStatusLabel,
      });

      const blob = new Blob([new Uint8Array(out.bytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      activeUrlRef.current = url;

      const base = file.name.replace(/\.pdf$/i, '') || 'document';
      let note: string | undefined;
      if (mode === 'portal' && !out.hitTarget) {
        note = `Shrunk as much as possible cleanly (${formatBytes(out.compressedBytes)}), though dense pages kept it above ${targetKb} KB. Try Split PDF to trim extra pages.`;
      } else if (out.usedRasterCompression) {
        note = 'Pages were compactly resaved as images so your file fits comfortably under the size limit.';
      } else {
        note = 'Text and vector diagrams stayed 100% sharp without flattening.';
      }

      setResult({
        url,
        name: `${base}-smaller.pdf`,
        bytes: out.compressedBytes,
        originalBytes: out.originalBytes,
        note,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not shrink this PDF. Try a different file.'
      );
    } finally {
      setBusy(false);
      setStatusLabel('');
    }
  };

  useWorkspaceHandoff('pdf', (files) => handleSelectFile(files));

  return (
    <PdfWorkspaceLayout
      currentPath="/pdf/compress"
      title="Compress PDF"
      subtitle="Shrink bulky assignments, lab reports, and scanned forms to fit strict portal upload limits—without uploading anything."
      quickSummaryTitle="How PDF shrinking works safely"
      quickSummaryBody="Pick Keep Text Crisp to clean up extra internal weight while leaving selectable text untouched, or pick Hit Size Limit to target portal caps like 200 KB, 500 KB, or 1 MB."
      specsHeading="Compress PDF at a glance"
      specs={[
        { label: 'Two smart modes', value: 'Keep Text Crisp (text-safe) or Hit Size Limit (200 KB – 2 MB)' },
        { label: 'Where it runs', value: '100% inside your browser · Zero uploads', highlight: true },
        { label: 'Hidden author info', value: 'Optional privacy strip before submitting' },
        { label: 'Works offline', value: 'Yes, once the page is loaded' },
      ]}
      faqs={[
        {
          question: 'Which mode should I choose for an essay or resume?',
          answer: 'Choose Keep Text Crisp first so every word remains selectable and sharp. If a portal still says the file is too large, switch to Hit Size Limit.',
        },
        {
          question: 'Are my PDFs ever sent to a server?',
          answer: 'Never. Compression happens strictly in browser memory on your own device.',
        },
      ]}
    >
      <div className="space-y-5">
        {!file ? (
          <PdfDropZone
            onFilesSelected={handleSelectFile}
            title="Drop your PDF here to make it smaller"
            subtitle="Choose any report, scanned notes, or form PDF."
          />
        ) : (
          <div className="studio-tray">
            <div className="studio-card p-6 space-y-6">
              {/* Loaded PDF Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-edge">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary shrink-0">
                    <FileText className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-ink truncate">{file.name}</p>
                    <p className="text-[12px] text-ink-muted font-mono">
                      {formatBytes(file.size)}
                      {pageCount > 0 && ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    clearResult();
                    setFile(null);
                    setError('');
                  }}
                  className="self-start sm:self-center text-[12px] font-semibold text-ink-muted hover:text-ink underline underline-offset-4"
                >
                  Choose different PDF
                </button>
              </div>

              {/* Compression Mode Tabs */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[13px] font-semibold text-ink">
                    Compression style
                  </span>
                  <AnimatedTabs
                    ariaLabel="PDF compression mode"
                    value={mode}
                    size="sm"
                    onChange={(id) => {
                      clearResult();
                      setMode(id as PdfCompressionMode);
                    }}
                    items={[
                      { id: 'portal', label: 'Hit Size Limit' },
                      { id: 'balanced', label: 'Keep Text Crisp' },
                    ]}
                  />
                </div>

                {mode === 'portal' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tab-panel-enter">
                    {PORTAL_CAPS.map((cap) => {
                      const active = targetKb === cap.kb;
                      return (
                        <button
                          key={cap.kb}
                          type="button"
                          onClick={() => {
                            clearResult();
                            setTargetKb(cap.kb);
                          }}
                          className={`p-3.5 rounded-[var(--radius-inner)] text-left transition-colors active:scale-[0.98] ${
                            active
                              ? 'bg-primary-soft border border-primary text-ink'
                              : 'bg-surface border border-edge hover:border-edge-strong text-ink-muted hover:text-ink'
                          }`}
                        >
                          <p className="text-[13px] font-bold text-ink">{cap.label}</p>
                          <p className="text-[11px] text-ink-muted mt-0.5">{cap.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="studio-tile p-4 text-[13px] text-ink-muted tab-panel-enter">
                    Rebuilds PDF streams cleanly and trims unused data while keeping every word and vector line selectable.
                  </div>
                )}

                <label className="flex items-center gap-2.5 text-[13px] text-ink-muted cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={stripMetadata}
                    onChange={(e) => setStripMetadata(e.target.checked)}
                    className="w-4 h-4 accent-[var(--primary)]"
                  />
                  <span>Remove hidden author name &amp; app details before saving</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCompress}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold active:scale-[0.98] transition-colors shadow-md disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{statusLabel || 'Shrinking PDF...'}</span>
                    </>
                  ) : (
                    <>
                      <Shrink className="w-4 h-4" />
                      <span>Shrink PDF Now</span>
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
            originalBytes={result.originalBytes}
            pageCount={pageCount}
            note={result.note}
            onReset={() => {
              clearResult();
              setFile(null);
            }}
          />
        )}
      </div>
    </PdfWorkspaceLayout>
  );
}
