'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileScan,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { StudentToolLayout } from '@/components/student/StudentToolLayout';
import { formatBytes } from '@/lib/engine';

export function OcrClient() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (picked: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
    setExtractedText('');
    setError('');
    setProgressPct(0);
    setStatusText('');
  };

  const handleRunOcr = async () => {
    if (!file || busy) return;
    setError('');
    setBusy(true);
    setProgressPct(5);
    setStatusText('Downloading text reader...');

    try {
      // Strictly lazy-loaded ONLY when user explicitly clicks Run Text Reader
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (typeof m.progress === 'number') {
            setProgressPct(Math.max(5, Math.round(m.progress * 100)));
          }
          if (m.status) {
            const raw = m.status.toLowerCase();
            if (raw.includes('download') || raw.includes('load')) {
              setStatusText('Downloading reader...');
            } else if (raw.includes('initial')) {
              setStatusText('Starting reader...');
            } else {
              setStatusText('Reading text...');
            }
          }
        },
      });

      try {
        const res = await worker.recognize(file);
        setExtractedText(res.data.text.trim());
      } finally {
        await worker.terminate();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read text from that image cleanly.'
      );
    } finally {
      setBusy(false);
      setStatusText('');
    }
  };

  const handleCopy = async () => {
    if (!extractedText) return;
    await navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file?.name.replace(/\.[^.]+$/, '') || 'extracted'}-text.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <StudentToolLayout
      currentPath="/student/ocr"
      badgeText="Loads only when needed · Stays on your device"
      title="Copy Text from Photo"
      subtitle="Pull typed text out of screenshots, textbook quotes, or lecture slide images right in your browser."
      quickSummaryTitle="Turn screenshots and book photos into editable text"
      quickSummaryBody="To keep Squeeze fast on everyday visits, the text reader only downloads the first time you click Start Reading."
      specsHeading="Copy Text from Photo at a glance"
      specs={[
        { label: 'Bundle policy', value: 'Opt-in only (loads zero extra bytes until you click Read Text)', highlight: true },
        { label: 'Best inputs', value: 'Screenshots, printed pages, textbook photos, crisp lecture slides' },
        { label: 'Privacy', value: 'Runs locally inside your browser · Never uploaded' },
      ]}
      faqs={[
        {
          question: 'Why does the first run take a few seconds?',
          answer: 'To avoid slowing down the rest of Squeeze, the language pack downloads into your browser only when you click Read Text.',
        },
        {
          question: 'Does it work on cursive handwriting?',
          answer: 'Printed text, PDFs, code screenshots, and textbook photos give the highest accuracy.',
        },
      ]}
    >
      <div className="space-y-5">
        <div className="studio-tray">
          <div className="studio-card p-6 space-y-5">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelectFile(f);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary shrink-0">
                  <FileScan className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-ink truncate">
                    {file ? file.name : 'Choose a screenshot or textbook photo'}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {file
                      ? `${formatBytes(file.size)} · Ready to scan`
                      : 'Supports JPG, PNG, and WebP photos.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink"
                >
                  <Upload className="w-3.5 h-3.5 text-primary" />
                  <span>{file ? 'Change photo' : 'Choose photo'}</span>
                </button>

                {file && (
                  <button
                    type="button"
                    onClick={handleRunOcr}
                    disabled={busy}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-sm"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{busy ? `Reading text (${progressPct}%)...` : 'Read Text from Photo'}</span>
                  </button>
                )}
              </div>
            </div>

            {busy && (
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-ink-muted capitalize">{statusText}</p>
              </div>
            )}

            {(previewUrl || extractedText) && (
              <div className="grid md:grid-cols-2 gap-4 pt-2">
                {previewUrl && (
                  <div className="studio-tile p-3 bg-white flex items-center justify-center max-h-80 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Uploaded scan preview"
                      className="max-h-72 object-contain"
                    />
                  </div>
                )}

                <div className="studio-tile p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-ink">
                      Extracted text
                    </span>
                    {extractedText && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopy}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-strong border border-edge text-[11px] font-semibold text-ink"
                        >
                          {copied ? <Check className="w-3 h-3 text-accent" /> : <Copy className="w-3 h-3" />}
                          <span>{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadTxt}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-soft text-primary text-[11px] font-semibold"
                        >
                          <Download className="w-3 h-3" />
                          <span>.txt</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <textarea
                    value={extractedText}
                    onChange={(e) => setExtractedText(e.target.value)}
                    placeholder={
                      busy
                        ? 'Reading words from your image...'
                        : 'Click "Read Text from Photo" above to pull copyable text from this image.'
                    }
                    rows={10}
                    className="w-full flex-1 p-3 rounded-lg bg-surface-strong border border-edge text-[13px] text-ink leading-relaxed focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="studio-card p-4 border-[var(--danger-border)] bg-[var(--danger-soft)] text-[13px] text-ink">
            {error}
          </div>
        )}

        <p className="inline-flex items-center gap-1.5 text-[12px] text-ink-subtle">
          <ShieldCheck className="w-4 h-4 text-accent" />
          <span>Your photos stay on your device—nothing is uploaded.</span>
        </p>
      </div>
    </StudentToolLayout>
  );
}
