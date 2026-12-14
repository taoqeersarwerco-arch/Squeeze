'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  FileText,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import { formatBytes } from '@/lib/engine';
import type { PagePaperPreset } from '@/lib/pdf/page-ranges';
import {
  imagesToPdf,
  normalizeImageFileForPdf,
} from '@/lib/pdf/pdf-core';
import { isImageLike } from '@/lib/workspace/smart-router';
import { isHeifLike } from '@/lib/image/detect-heic';
import { normalizeImageInputFile } from '@/lib/image/heic-decode';
import { SOFT_WARN_IMAGE_BATCH } from '@/lib/image/canvas-limits';

interface QueuedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

let nextPhotoSeq = 0;

export function ImageToPdfClient() {
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
  const [paperPreset, setPaperPreset] = useState<PagePaperPreset>('a4');
  const [marginPt, setMarginPt] = useState<number>(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    name: string;
    bytes: number;
    pageCount: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<Set<string>>(new Set());
  const outUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const previews = previewUrlsRef.current;
    return () => {
      previews.forEach((u) => URL.revokeObjectURL(u));
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
    };
  }, []);

  const clearResult = () => {
    if (outUrlRef.current) {
      URL.revokeObjectURL(outUrlRef.current);
      outUrlRef.current = null;
    }
    setResult(null);
  };

  const addFiles = async (files: FileList | File[]) => {
    clearResult();
    setError('');
    const valid: File[] = [];
    for (const f of Array.from(files)) {
      if (isImageLike(f.name, f.type) || (await isHeifLike(f))) {
        valid.push(f);
      }
    }
    if (valid.length === 0) return;

    const added: QueuedPhoto[] = [];
    for (const file of valid) {
      try {
        const norm = await normalizeImageInputFile(file);
        const previewUrl = URL.createObjectURL(norm.file);
        previewUrlsRef.current.add(previewUrl);
        added.push({
          id: `photo-${++nextPhotoSeq}`,
          file: norm.file,
          previewUrl,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : `Could not open "${file.name}". The photo may be corrupted.`
        );
      }
    }
    if (added.length > 0) {
      setPhotos((prev) => {
        const next = [...prev, ...added];
        if (next.length > SOFT_WARN_IMAGE_BATCH) {
          setError(`Large batch (${next.length} images) — keep tabs open until PDF creation completes.`);
        }
        return next;
      });
    }
  };

  const movePhoto = (index: number, delta: -1 | 1) => {
    clearResult();
    setPhotos((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removePhoto = (id: string) => {
    clearResult();
    setPhotos((prev) => {
      const item = prev.find((p) => p.id === id);
      if (item) {
        URL.revokeObjectURL(item.previewUrl);
        previewUrlsRef.current.delete(item.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const resetAll = () => {
    clearResult();
    photos.forEach((p) => {
      URL.revokeObjectURL(p.previewUrl);
      previewUrlsRef.current.delete(p.previewUrl);
    });
    setPhotos([]);
  };

  const handleBuildPdf = async () => {
    if (photos.length === 0 || busy) return;
    clearResult();
    setError('');
    setBusy(true);

    try {
      const prepared = await Promise.all(
        photos.map((p) => normalizeImageFileForPdf(p.file))
      );
      const pdfBytes = await imagesToPdf(
        prepared,
        paperPreset,
        paperPreset === 'fit' ? 0 : marginPt
      );
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;

      setResult({
        url,
        name: 'photos-combined.pdf',
        bytes: pdfBytes.byteLength,
        pageCount: photos.length,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not build PDF from these photos.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <PdfWorkspaceLayout
      currentPath="/tools/image-to-pdf"
      title="Images to PDF"
      subtitle="Turn camera photos, handwritten homework scans, or screenshots into one clean A4 or Letter PDF ready to turn in."
      quickSummaryTitle="Bundle notes & photos into one clean PDF"
      quickSummaryBody="Drop JPG, PNG, or WebP photos, put them in page order, pick A4, Letter, or Match Photo size, and save your PDF privately right on your device."
      specsHeading="Images to PDF at a glance"
      specs={[
        { label: 'Supported pictures', value: 'JPG, PNG, and WebP photos or screenshots' },
        { label: 'Page layouts', value: 'A4, US Letter (auto-rotated per photo), or Exact Photo Size' },
        { label: 'Where it runs', value: '100% inside your browser · Never uploaded', highlight: true },
      ]}
      faqs={[
        {
          question: 'Does it automatically fit tall phone photos cleanly onto A4 paper?',
          answer: 'Yes. Each photo is centered cleanly on portrait or landscape A4/Letter pages without stretching.',
        },
        {
          question: 'Can I make the final PDF smaller too?',
          answer: 'Yes! Once downloaded, drop it into Compress PDF above if a portal requires a strict KB limit.',
        },
      ]}
    >
      <div className="space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
          }}
          className="studio-tray"
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          {photos.length === 0 ? (
            <div className="studio-card p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center mx-auto text-primary">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-ink">
                  Drop your photos or note scans here
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Choose JPG, PNG, WebP, or iPhone HEIC images to build a multi-page PDF.
                </p>
              </div>
              <div className="flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98]"
                >
                  <span>Choose Photos</span>
                  <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </button>
                <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle">
                  <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                  <span>Stays 100% on your device · Never uploaded</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="studio-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-edge">
                <div className="flex flex-wrap items-center gap-3">
                  <AnimatedTabs
                    ariaLabel="PDF paper format"
                    value={paperPreset}
                    size="sm"
                    onChange={(id) => {
                      clearResult();
                      setPaperPreset(id as PagePaperPreset);
                    }}
                    items={[
                      { id: 'a4', label: 'A4 Page' },
                      { id: 'letter', label: 'US Letter' },
                      { id: 'fit', label: 'Exact Photo' },
                    ]}
                  />

                  {paperPreset !== 'fit' && (
                    <AnimatedTabs
                      ariaLabel="Page margins"
                      value={String(marginPt)}
                      size="sm"
                      onChange={(id) => {
                        clearResult();
                        setMarginPt(Number(id));
                      }}
                      items={[
                        { id: '0', label: 'No margin' },
                        { id: '24', label: 'Normal margin' },
                      ]}
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink"
                >
                  <Plus className="w-3.5 h-3.5 text-primary" />
                  <span>Add more photos</span>
                </button>
              </div>

              <div className="space-y-2">
                {photos.map((p, idx) => (
                  <div
                    key={p.id}
                    className="studio-tile px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-ink-subtle w-5 text-center">
                        {idx + 1}
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.previewUrl}
                        alt={p.file.name}
                        className="w-10 h-10 rounded-lg object-cover border border-edge shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink truncate">
                          {p.file.name}
                        </p>
                        <p className="text-[11px] text-ink-muted font-mono">
                          {formatBytes(p.file.size)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => movePhoto(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${p.file.name} up`}
                        className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePhoto(idx, 1)}
                        disabled={idx === photos.length - 1}
                        aria-label={`Move ${p.file.name} down`}
                        className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(p.id)}
                        aria-label={`Remove ${p.file.name}`}
                        className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-[var(--danger)]"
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
                  onClick={resetAll}
                  className="text-[12px] font-semibold text-ink-muted hover:text-ink"
                >
                  Clear photos
                </button>
                <button
                  type="button"
                  onClick={handleBuildPdf}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Building PDF...</span>
                    </>
                  ) : (
                    <>
                      <FileText className="w-4 h-4" />
                      <span>Create PDF</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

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
            onReset={resetAll}
          />
        )}
      </div>
    </PdfWorkspaceLayout>
  );
}
