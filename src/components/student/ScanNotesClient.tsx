'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Camera,
  Loader2,
  Plus,
  RotateCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { StudentToolLayout } from '@/components/student/StudentToolLayout';
import { imagesToPdf } from '@/lib/pdf/pdf-core';
import {
  processNoteScanImage,
  type ScanFilterMode,
} from '@/lib/student/scan-filters';
import { isImageLike } from '@/lib/workspace/smart-router';
import { isHeifLike } from '@/lib/image/detect-heic';
import { normalizeImageInputFile } from '@/lib/image/heic-decode';
import { SOFT_WARN_IMAGE_BATCH } from '@/lib/image/canvas-limits';

interface ScanQueueItem {
  id: string;
  file: File;
  rotation: 0 | 90 | 180 | 270;
  previewUrl: string;
}

let nextScanSeq = 0;

export function ScanNotesClient() {
  const [items, setItems] = useState<ScanQueueItem[]>([]);
  const [mode, setMode] = useState<ScanFilterMode>('whiteboard');
  const [intensity, setIntensity] = useState(78);
  const [autoTrim, setAutoTrim] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    name: string;
    bytes: number;
    pageCount: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<Set<string>>(new Set());
  const outUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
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

    const added: ScanQueueItem[] = [];
    for (const file of valid) {
      try {
        const norm = await normalizeImageInputFile(file);
        const url = URL.createObjectURL(norm.file);
        urlsRef.current.add(url);
        added.push({
          id: `scan-${++nextScanSeq}`,
          file: norm.file,
          rotation: 0,
          previewUrl: url,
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
      setItems((prev) => {
        const next = [...prev, ...added];
        if (next.length > SOFT_WARN_IMAGE_BATCH) {
          setError(`Heads up: ${next.length} pages added. Exporting in smaller batches stays fastest on mobile.`);
        }
        return next;
      });
    }
  };

  const rotateItem = (id: string) => {
    clearResult();
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? { ...it, rotation: (((it.rotation + 90) % 360) as 0 | 90 | 180 | 270) }
          : it
      )
    );
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    clearResult();
    setItems((prev) => {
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
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) {
        URL.revokeObjectURL(found.previewUrl);
        urlsRef.current.delete(found.previewUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleBuildCleanPdf = async () => {
    if (items.length === 0 || busy) return;
    clearResult();
    setError('');
    setBusy(true);

    try {
      const processed = [];
      for (const item of items) {
        const res = await processNoteScanImage(item.file, {
          mode,
          rotationDeg: item.rotation,
          intensity: intensity / 100,
          autoTrim,
        });
        URL.revokeObjectURL(res.url);
        processed.push({
          bytes: new Uint8Array(await res.blob.arrayBuffer()),
          isPng: res.isPng,
          width: res.width,
          height: res.height,
        });
      }

      const pdfBytes = await imagesToPdf(processed, 'a4', 20);
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;

      setResult({
        url,
        name: 'clean-class-notes.pdf',
        bytes: pdfBytes.byteLength,
        pageCount: items.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clean those note photos.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <StudentToolLayout
      currentPath="/student/scan-notes"
      title="Clean Note Scans"
      subtitle="Turn dark phone photos of whiteboards or handwritten notebook pages into bright, readable A4 PDFs."
      quickSummaryTitle="Brighten shadows from notebooks and classroom boards"
      quickSummaryBody="Pick Whiteboard Clean to whiten gray board reflections while keeping marker colors legible, or Crisp B&W Notes for pencil and pen notebooks—then save everything as one A4 PDF."
      specsHeading="Clean Note Scans at a glance"
      specs={[
        { label: 'Cleanup presets', value: 'Whiteboard Clean (keeps marker colors), Crisp B&W Notes, Original' },
        { label: 'Output format', value: 'Clean multi-page A4 PDF ready for printing or sharing' },
        { label: 'Where it runs', value: '100% inside your browser · Zero uploads', highlight: true },
      ]}
      faqs={[
        {
          question: 'Which mode works best for lecture hall whiteboards?',
          answer: 'Choose Whiteboard Clean—it brightens washed-out gray board backgrounds while keeping red, blue, and black markers vibrant.',
        },
        {
          question: 'Can I rotate sideways phone shots before making the PDF?',
          answer: 'Yes, click the rotate button on any photo card and adjust the order before clicking Clean & Save PDF.',
        },
      ]}
    >
      <div className="space-y-5">
        <div className="studio-tray">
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

          {items.length === 0 ? (
            <div className="studio-card p-8 sm:p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center mx-auto text-primary">
                <Camera className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-ink">
                  Drop your whiteboard or notebook photos here
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Removes gray shadows cleanly and bundles all pages into one PDF.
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
                <AnimatedTabs
                  ariaLabel="Scan enhancement filter"
                  value={mode}
                  size="sm"
                  onChange={(id) => {
                    clearResult();
                    setMode(id as ScanFilterMode);
                  }}
                  items={[
                    { id: 'whiteboard', label: 'Whiteboard Clean' },
                    { id: 'bw-notes', label: 'Crisp B&W Notes' },
                    { id: 'original', label: 'Original' },
                  ]}
                />

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink"
                >
                  <Plus className="w-3.5 h-3.5 text-primary" />
                  <span>Add pages</span>
                </button>
              </div>

              {mode !== 'original' && (
                <div className="studio-tile p-3.5 flex flex-wrap items-center justify-between gap-4 text-[12px]">
                  <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                    <label htmlFor="scan-intensity" className="font-semibold text-ink shrink-0">
                      Filter strength ({intensity}%)
                    </label>
                    <input
                      id="scan-intensity"
                      type="range"
                      min={20}
                      max={100}
                      value={intensity}
                      onChange={(e) => {
                        clearResult();
                        setIntensity(Number(e.target.value));
                      }}
                      className="w-full max-w-xs accent-[var(--primary)]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={autoTrim}
                      onChange={(e) => {
                        clearResult();
                        setAutoTrim(e.target.checked);
                      }}
                      className="w-4 h-4 accent-[var(--primary)]"
                    />
                    <span>Auto-trim dark desk edges</span>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                {items.map((item, idx) => (
                  <div key={item.id} className="studio-tile p-2.5 space-y-2">
                    <div className="rounded-lg bg-white aspect-[3/4] overflow-hidden flex items-center justify-center p-1 border border-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        style={{
                          transform: `rotate(${item.rotation}deg)`,
                          filter:
                            mode === 'bw-notes'
                              ? `grayscale(1) contrast(${(1.1 + (intensity / 100) * 0.5).toFixed(2)}) brightness(${(1.02 + (intensity / 100) * 0.1).toFixed(2)})`
                              : mode === 'whiteboard'
                              ? `contrast(${(1.05 + (intensity / 100) * 0.3).toFixed(2)}) brightness(${(1.02 + (intensity / 100) * 0.08).toFixed(2)})`
                              : 'none',
                        }}
                        className="max-w-full max-h-full object-contain transition-transform duration-200"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-ink">Page {idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => rotateItem(item.id)}
                          aria-label={`Rotate photo ${idx + 1}`}
                          className="w-7 h-7 rounded-md bg-surface-strong border border-edge flex items-center justify-center text-ink-muted hover:text-ink"
                        >
                          <RotateCw className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move photo ${idx + 1} earlier`}
                          className="w-7 h-7 rounded-md bg-surface-strong border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 1)}
                          disabled={idx === items.length - 1}
                          aria-label={`Move photo ${idx + 1} later`}
                          className="w-7 h-7 rounded-md bg-surface-strong border border-edge flex items-center justify-center text-ink-muted hover:text-ink disabled:opacity-35"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove photo ${idx + 1}`}
                          className="w-7 h-7 rounded-md bg-surface-strong border border-edge flex items-center justify-center text-ink-muted hover:text-[var(--danger)]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleBuildCleanPdf}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{busy ? 'Cleaning pages...' : 'Clean & Save PDF'}</span>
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
          />
        )}
      </div>
    </StudentToolLayout>
  );
}
