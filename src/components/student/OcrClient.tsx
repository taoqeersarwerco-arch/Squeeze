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
import {
  getOcrModelIdForLanguage,
  recognizeTextWithMeta,
  type OcrLanguage,
} from '@/lib/ocr/local-ocr';

const OCR_LANG_STORAGE_KEY = 'squeeze-ocr-lang';

const OCR_LANGUAGES: { id: OcrLanguage; label: string }[] = [
  { id: 'eng', label: 'English' },
  { id: 'hin', label: 'Hindi (हिन्दी)' },
  { id: 'ben', label: 'Bengali (বাংলা)' },
];

export function OcrClient() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lang, setLang] = useState<OcrLanguage>('eng');
  const [busy, setBusy] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [lowConfidenceWords, setLowConfidenceWords] = useState<string[]>([]);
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

  const activeModelId = getOcrModelIdForLanguage(lang);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(OCR_LANG_STORAGE_KEY);
      if (saved === 'eng' || saved === 'hin' || saved === 'ben') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLang(saved);
      }
    } catch {}
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    isModelReadyLocally(activeModelId).then((ready) => setModelReady(ready));
  }, [activeModelId]);

  const runOcrWithPermission = useCallback(
    async (picked: File, targetLang: OcrLanguage) => {
      const runId = ++runIdRef.current;
      setError('');
      setBusy(true);
      setDownloadPct(undefined);

      try {
        const normalized = await normalizeImageInputFile(picked);
        if (runId !== runIdRef.current) return;

        const out = await recognizeTextWithMeta(
          normalized.file,
          targetLang,
          (upd) => {
            if (runId !== runIdRef.current) return;
            if (upd.phase === 'downloading') {
              setDownloadingModel(true);
              setDownloadPct(upd.percent);
            } else {
              setDownloadingModel(false);
            }
          }
        );

        if (runId === runIdRef.current) {
          setModelReady(true);
          setNeedsConsent(false);
          setDeclined(false);
          setDownloadingModel(false);
          setExtractedText(out.text);
          setLowConfidenceWords(out.lowConfidenceWords);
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
    },
    []
  );

  const handleFileChosen = useCallback(
    async (picked: File, overrideLang?: OcrLanguage) => {
      const targetLang = overrideLang ?? lang;
      const targetModelId = getOcrModelIdForLanguage(targetLang);

      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const nextUrl = URL.createObjectURL(picked);
      previewUrlRef.current = nextUrl;

      setFile(picked);
      setPreviewUrl(nextUrl);
      setExtractedText('');
      setLowConfidenceWords([]);
      setError('');
      setDeclined(false);
      pendingFileRef.current = picked;

      const ready = await isModelReadyLocally(targetModelId);
      setModelReady(ready);

      if (ready || hasModelConsent(targetModelId)) {
        setNeedsConsent(false);
        void runOcrWithPermission(picked, targetLang);
      } else {
        setNeedsConsent(true);
      }
    },
    [lang, runOcrWithPermission]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type.startsWith('image/')) {
          const pasted = items[i].getAsFile();
          if (pasted) {
            e.preventDefault();
            void handleFileChosen(pasted);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFileChosen]);

  const handleChangeLanguage = (nextLang: OcrLanguage) => {
    setLang(nextLang);
    try {
      localStorage.setItem(OCR_LANG_STORAGE_KEY, nextLang);
    } catch {}
    if (file) {
      void handleFileChosen(file, nextLang);
    }
  };

  const handleConfirmDownload = () => {
    grantModelConsent(activeModelId);
    setNeedsConsent(false);
    setDeclined(false);
    const queued = pendingFileRef.current || file;
    if (queued) {
      void runOcrWithPermission(queued, lang);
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
      subtitle="Upload or paste (Ctrl+V) a screenshot, textbook page, or slide photo and copy the words right into your notes."
      quickSummaryTitle="Turn screenshots and book photos into editable text"
      quickSummaryBody="Supports English, Hindi, and Bengali printed text. Keeps paragraph breaks intact and flags uncertain words so you can proofread quickly."
      specsHeading="Copy Text from Photo at a glance"
      specs={[
        { label: 'Languages', value: 'English, Hindi (हिन्दी), and Bengali (বাংলা) downloaded on demand' },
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
          answer: 'Yes, click inside the output box to fix or trim anything before copying. Uncertain words are listed below for quick checking.',
        },
      ]}
    >
      <div className="space-y-5">
        <div className="studio-tray">
          <div className="studio-card p-6 space-y-5">
            <input
              ref={inputRef}
              type="file"
              aria-label="Choose screenshot or photo to read text"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChosen(f);
                e.target.value = '';
              }}
              className="sr-only"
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
                        modelId={activeModelId}
                        state="ready"
                        onAccept={handleConfirmDownload}
                      />
                    )}
                  </div>
                  <p className="text-[12px] text-ink-muted">
                    {file
                      ? formatBytes(file.size)
                      : 'Supports JPG, PNG, WebP, HEIC, or Ctrl+V paste.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label htmlFor="ocr-lang" className="sr-only">
                  Document language
                </label>
                <select
                  id="ocr-lang"
                  value={lang}
                  onChange={(e) => handleChangeLanguage(e.target.value as OcrLanguage)}
                  className="h-10 px-3 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink focus:outline-none"
                >
                  {OCR_LANGUAGES.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>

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
                modelId={activeModelId}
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
                modelId={activeModelId}
                state="declined"
                onAccept={handleConfirmDownload}
              />
            )}

            {downloadingModel && (
              <ModelConsentCard
                modelId={activeModelId}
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
                    <>
                      <textarea
                        value={extractedText}
                        onChange={(e) => setExtractedText(e.target.value)}
                        aria-label="Extracted text"
                        placeholder={
                          needsConsent || declined
                            ? 'Approve the one-time language download above to extract printed text.'
                            : 'No printed words were found in this image.'
                        }
                        rows={10}
                        className="w-full flex-1 p-3 rounded-lg bg-surface-strong border border-edge text-[13px] text-ink leading-relaxed focus:outline-none"
                      />
                      {lowConfidenceWords.length > 0 && (
                        <div className="text-[11px] text-ink-muted space-y-1">
                          <span className="font-semibold text-ink">
                            Double-check these unclear words:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {lowConfidenceWords.map((w) => (
                              <span
                                key={w}
                                className="px-1.5 py-0.5 rounded bg-primary-soft/60 text-ink underline decoration-primary decoration-dotted underline-offset-2 font-mono"
                              >
                                {w}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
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
