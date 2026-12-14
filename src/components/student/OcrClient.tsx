'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { ModelConsentCard } from '@/components/ModelConsentCard';
import { formatBytes } from '@/lib/engine';
import { normalizeImageInputFile } from '@/lib/image/heic-decode';
import {
  grantModelConsent,
  hasModelConsent,
  isModelReadyLocally,
} from '@/lib/model-cache';
import { recognizeTextLocally } from '@/lib/ocr/local-ocr';

export function OcrClient() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [modelReady, setModelReady] = useState(false);
  const [needsConsent, setNeedsConsent] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | undefined>(undefined);
  const [downloadingModel, setDownloadingModel] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const pendingFileRef = useRef<File | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    isModelReadyLocally('tesseract-eng').then((ready) => setModelReady(ready));
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const runOcrWithPermission = useCallback(async (picked: File) => {
    const runId = ++runIdRef.current;
    setError('');
    setBusy(true);
    setDownloadPct(undefined);

    try {
      const normalized = await normalizeImageInputFile(picked);
      if (runId !== runIdRef.current) return;

      const text = await recognizeTextLocally(normalized.file, 'eng', (upd) => {
        if (runId !== runIdRef.current) return;
        if (upd.phase === 'downloading') {
          setDownloadingModel(true);
          setDownloadPct(upd.percent);
        } else {
          setDownloadingModel(false);
        }
      });

      if (runId === runIdRef.current) {
        setModelReady(true);
        setNeedsConsent(false);
        setDeclined(false);
        setDownloadingModel(false);
        setExtractedText(text);
      }
    } catch (err) {
      if (runId === runIdRef.current) {
        setDownloadingModel(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not read text clearly from that image. Try a sharper photo.'
        );
      }
    } finally {
      if (runId === runIdRef.current) {
        setBusy(false);
      }
    }
  }, []);

  const handleFileChosen = useCallback(
    async (picked: File) => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const nextUrl = URL.createObjectURL(picked);
      previewUrlRef.current = nextUrl;

      setFile(picked);
      setPreviewUrl(nextUrl);
      setExtractedText('');
      setError('');
      setDeclined(false);
      pendingFileRef.current = picked;

      const ready = await isModelReadyLocally('tesseract-eng');
      setModelReady(ready);

      if (ready || hasModelConsent('tesseract-eng')) {
        setNeedsConsent(false);
        void runOcrWithPermission(picked);
      } else {
        setNeedsConsent(true);
      }
    },
    [runOcrWithPermission]
  );

  const handleConfirmDownload = () => {
    grantModelConsent('tesseract-eng');
    setNeedsConsent(false);
    setDeclined(false);
    const queued = pendingFileRef.current || file;
    if (queued) {
      void runOcrWithPermission(queued);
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
      title="Copy Text from Photo"
      subtitle="Upload a screenshot, textbook page, or slide photo and copy the words right into your notes."
      quickSummaryTitle="Turn screenshots and book photos into editable text"
      quickSummaryBody="Pick any clear photo of printed text on the left, then copy or save the text on the right."
      specsHeading="Copy Text from Photo at a glance"
      specs={[
        { label: 'Best inputs', value: 'Screenshots, printed pages, textbook photos, crisp lecture slides' },
        { label: 'Save as', value: 'Copy straight to clipboard or download as a .txt note' },
        { label: 'Privacy', value: 'Runs right on your device · Nothing uploaded', highlight: true },
      ]}
      faqs={[
        {
          question: 'What kind of photos work best?',
          answer: 'Printed pages, computer screenshots, quotes from PDFs, and clear lecture slides work cleanly.',
        },
        {
          question: 'Can I edit the text before copying?',
          answer: 'Yes, click inside the output box to fix or trim anything before copying.',
        },
      ]}
    >
      <div className="space-y-5">
        <div className="studio-tray">
          <div className="studio-card p-6 space-y-5">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChosen(f);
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
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14px] font-bold text-ink truncate">
                      {file ? file.name : 'Choose a screenshot or textbook photo'}
                    </p>
                    {modelReady && (
                      <ModelConsentCard
                        modelId="tesseract-eng"
                        state="ready"
                        onAccept={handleConfirmDownload}
                      />
                    )}
                  </div>
                  <p className="text-[12px] text-ink-muted">
                    {file
                      ? formatBytes(file.size)
                      : 'Supports JPG, PNG, WebP, and iPhone HEIC photos.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{file ? 'Change photo' : 'Choose photo'}</span>
                </button>
              </div>
            </div>

            {needsConsent && !modelReady && (
              <ModelConsentCard
                modelId="tesseract-eng"
                state={declined ? 'declined' : 'needs-consent'}
                onAccept={handleConfirmDownload}
                onDecline={() => {
                  setDeclined(true);
                  setNeedsConsent(false);
                }}
              />
            )}

            {declined && !needsConsent && !modelReady && (
              <ModelConsentCard
                modelId="tesseract-eng"
                state="declined"
                onAccept={handleConfirmDownload}
              />
            )}

            {downloadingModel && (
              <ModelConsentCard
                modelId="tesseract-eng"
                state="downloading"
                percent={downloadPct}
                onAccept={handleConfirmDownload}
              />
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
                      {busy ? 'Reading text from your image...' : 'Your text'}
                    </span>
                    {!busy && extractedText && (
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
                          <span>Save .txt</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {busy ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex-1 flex flex-col justify-center gap-3 p-4 rounded-lg bg-surface-strong border border-edge min-h-[210px]"
                    >
                      <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                        <span>Pulling text from photo...</span>
                      </div>
                      <div className="space-y-2">
                        <div className="h-3 w-11/12 rounded-full bg-surface animate-pulse" />
                        <div className="h-3 w-full rounded-full bg-surface animate-pulse" />
                        <div className="h-3 w-3/4 rounded-full bg-surface animate-pulse" />
                      </div>
                    </div>
                  ) : (
                    <textarea
                      value={extractedText}
                      onChange={(e) => setExtractedText(e.target.value)}
                      placeholder={
                        needsConsent || declined
                          ? 'Approve the one-time language download above to extract printed text.'
                          : 'No printed words were found in this image.'
                      }
                      rows={10}
                      className="w-full flex-1 p-3 rounded-lg bg-surface-strong border border-edge text-[13px] text-ink leading-relaxed focus:outline-none"
                    />
                  )}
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
