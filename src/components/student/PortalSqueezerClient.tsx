'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, ShieldCheck, Upload } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { StudentToolLayout } from '@/components/student/StudentToolLayout';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { formatBytes } from '@/lib/engine';
import { trackToolEvent } from '@/lib/analytics';
import { compressPdf } from '@/lib/pdf/pdf-compress';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import {
  PORTAL_IMAGE_PRESETS,
  squeezeImageUnderKb,
} from '@/lib/student/portal-image';

export function PortalSqueezerClient() {
  const [tab, setTab] = useState<'image' | 'pdf'>('image');

  // Image portal state
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [presetId, setPresetId] = useState<'passport' | 'signature' | 'photo-100kb' | 'custom'>('passport');
  const [customKb, setCustomKb] = useState(50);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgStatus, setImgStatus] = useState('');
  const [imgGuidance, setImgGuidance] = useState('');
  const [imgOut, setImgOut] = useState<{
    url: string;
    name: string;
    size: number;
    width: number;
    height: number;
    hitTarget: boolean;
  } | null>(null);

  // PDF portal state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfPages, setPdfPages] = useState(0);
  const [pdfNotices, setPdfNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdf, setLockedPdf] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [pdfCapKb, setPdfCapKb] = useState(500);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfStatus, setPdfStatus] = useState('');
  const [pdfNote, setPdfNote] = useState<string | undefined>(undefined);
  const [pdfOut, setPdfOut] = useState<{
    url: string;
    name: string;
    bytes: number;
    originalBytes: number;
  } | null>(null);

  const [error, setError] = useState('');
  const imgInputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      abortRef.current?.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const trackUrl = (url: string) => {
    urlsRef.current.push(url);
    return url;
  };

  const activePreset =
    PORTAL_IMAGE_PRESETS.find((p) => p.id === presetId) ?? PORTAL_IMAGE_PRESETS[0];

  const handleRunImageSqueeze = async () => {
    if (!imgFile || imgBusy) return;
    trackToolEvent({ event: 'tool_started', tool: '/student/portal-squeezer' });
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError('');
    setImgGuidance('');
    setImgOut(null);
    setImgBusy(true);
    setImgStatus('Preparing image...');

    try {
      const capKb = presetId === 'custom' ? Math.max(10, customKb) : activePreset.targetKb;
      const res = await squeezeImageUnderKb(imgFile, {
        targetKb: capKb,
        targetWidth: activePreset.targetWidth,
        targetHeight: activePreset.targetHeight,
        boostSignatureContrast: activePreset.boostSignatureContrast,
        signal: controller.signal,
        onStatus: setImgStatus,
      });

      const url = trackUrl(URL.createObjectURL(res.blob));
      const base = imgFile.name.replace(/\.[^.]+$/, '') || 'portal-file';

      if (res.result.status === 'impossible') {
        setImgGuidance(res.result.suggestion);
      } else if (res.result.status === 'best-effort') {
        setImgGuidance(
          `Got as close as ${formatBytes(res.blob.size)} while keeping details readable.`
        );
      } else if (res.scaledNotice) {
        setImgGuidance(res.scaledNotice);
      }

      setImgOut({
        url,
        name: `${base}-${presetId}.jpg`,
        size: res.blob.size,
        width: res.width,
        height: res.height,
        hitTarget: res.hitTarget,
      });
      trackToolEvent({ event: 'tool_completed', tool: '/student/portal-squeezer' });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Cancelled.');
      } else {
        trackToolEvent({
          event: 'tool_errored',
          tool: '/student/portal-squeezer',
          errorClass: err instanceof Error ? err.name : 'Error',
        });
        setError(err instanceof Error ? err.message : 'Could not prepare that photo.');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setImgBusy(false);
      setImgStatus('');
    }
  };

  const handlePickPdf = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError('');
    setPdfNote(undefined);
    setPdfOut(null);
    setLockedPdf(null);
    setPdfNotices({});

    try {
      const outcome = await inspectAndPreparePdf(picked);
      if (outcome.status === 'corrupt') {
        setError(outcome.reason);
        setPdfFile(null);
        return;
      }
      if (outcome.status === 'needs-password') {
        setPdfFile(null);
        setLockedPdf({
          fileName: outcome.fileName,
          bytes: outcome.encryptedBytes,
          hasDigitalSignatures: outcome.hasDigitalSignatures,
        });
        return;
      }
      setPdfFile(outcome.file);
      setPdfPages(outcome.pageCount);
      setPdfNotices(outcome.notices);
    } catch {
      setError("Could not read that PDF — it may be damaged.");
      setPdfFile(null);
    }
  };

  const handleRunPdfCap = async () => {
    if (!pdfFile || pdfBusy) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError('');
    setPdfNote(undefined);
    setPdfOut(null);
    setPdfBusy(true);
    try {
      const src = new Uint8Array(await pdfFile.arrayBuffer());
      const out = await compressPdf(src, {
        mode: 'portal',
        targetKb: pdfCapKb,
        stripMetadata: true,
        signal: controller.signal,
        onProgress: setPdfStatus,
      });
      const blob = new Blob([new Uint8Array(out.bytes)], { type: 'application/pdf' });
      const url = trackUrl(URL.createObjectURL(blob));
      const base = pdfFile.name.replace(/\.pdf$/i, '') || 'document';

      if (out.targetResult?.status === 'impossible') {
        setPdfNote(out.targetResult.suggestion);
      } else if (!out.hitTarget) {
        setPdfNote(
          `Smallest readable PDF was ${formatBytes(out.compressedBytes)}. Try Split PDF to trim extra pages.`
        );
      }

      setPdfOut({
        url,
        name: `${base}-under-${pdfCapKb}kb.pdf`,
        bytes: out.compressedBytes,
        originalBytes: out.originalBytes,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Cancelled.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not shrink PDF cleanly.');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPdfBusy(false);
      setPdfStatus('');
    }
  };

  return (
    <StudentToolLayout
      currentPath="/student/portal-squeezer"
      title="Exam & Form Squeezer"
      subtitle="Hit strict KB upload caps and exact exam dimensions for passport photos, signatures, and application PDFs—without uploading IDs to random websites."
      quickSummaryTitle="Never get rejected by a portal file limit again"
      quickSummaryBody="Pick Passport Photo (< 50 KB), Exam Signature (< 20 KB), or a strict PDF ceiling like 200 KB or 500 KB. Squeeze automatically finds the sharpest file that fits under your target size."
      specsHeading="Exam & Form Squeezer at a glance"
      specs={[
        { label: 'Photo & Signature presets', value: 'Passport 413×531 (< 50 KB), Signature 320×120 (< 20 KB), Custom KB' },
        { label: 'Document PDF presets', value: 'Under 200 KB, Under 500 KB, Under 1 MB' },
        { label: 'Privacy for IDs', value: '100% on your device · Zero server uploads', highlight: true },
      ]}
      faqs={[
        {
          question: 'Does Exam Signature clean up gray paper behind my signature?',
          answer: 'Yes! The Exam Signature preset automatically brightens paper background to clean white while keeping dark pen ink crisp.',
        },
        {
          question: 'Why use this instead of uploading my passport photo online?',
          answer: 'Online converters upload IDs and personal signatures to external servers. Here everything stays strictly inside your own browser.',
        },
      ]}
    >
      <div className="space-y-5">
        <AnimatedTabs
          ariaLabel="Choose photo or PDF portal limit"
          value={tab}
          onChange={(id) => {
            setError('');
            setTab(id as 'image' | 'pdf');
          }}
          items={[
            { id: 'image', label: 'Photo & Signature' },
            { id: 'pdf', label: 'Document PDF Limit' },
          ]}
        />

        {tab === 'image' ? (
          <div className="studio-tray tab-panel-enter">
            <div className="studio-card p-6 space-y-5">
              <input
                ref={imgInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setImgFile(f);
                    setImgOut(null);
                    setImgGuidance('');
                    setError('');
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PORTAL_IMAGE_PRESETS.map((p) => {
                  const active = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPresetId(p.id);
                        setImgOut(null);
                        setImgGuidance('');
                      }}
                      className={`p-3.5 rounded-[var(--radius-inner)] text-left transition-colors active:scale-[0.98] ${
                        active
                          ? 'bg-primary-soft border border-primary text-ink'
                          : 'bg-surface border border-edge hover:border-edge-strong text-ink-muted hover:text-ink'
                      }`}
                    >
                      <p className="text-[12px] font-bold text-ink">{p.label}</p>
                      <p className="text-[11px] text-ink-muted mt-0.5">
                        {p.targetWidth && p.targetHeight
                          ? `${p.targetWidth}×${p.targetHeight} px`
                          : p.targetWidth
                          ? `Max ${p.targetWidth} px`
                          : 'Keep aspect ratio'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {presetId === 'custom' && (
                <div className="studio-tile p-4 flex flex-wrap items-center gap-3">
                  <label htmlFor="custom-kb" className="text-[13px] font-semibold text-ink">
                    Maximum allowed size (KB):
                  </label>
                  <input
                    id="custom-kb"
                    type="number"
                    min={15}
                    max={2000}
                    value={customKb}
                    onChange={(e) => setCustomKb(Number(e.target.value) || 50)}
                    className="w-28 h-9 px-3 rounded-lg bg-surface-strong border border-edge text-[13px] font-mono text-ink"
                  />
                </div>
              )}

              <div className="studio-tile p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[14px] font-bold text-ink">
                    {imgFile ? imgFile.name : 'Pick a photo or signature scan'}
                  </p>
                  <p className="text-[12px] text-ink-muted">
                    {imgFile
                      ? imgBusy && imgStatus
                        ? imgStatus
                        : `Original size: ${formatBytes(imgFile.size)}`
                      : 'Supports JPG, PNG, WebP, and iPhone HEIC photos.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => imgInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface-strong border border-edge text-[12px] font-semibold text-ink"
                  >
                    <Upload className="w-3.5 h-3.5 text-primary" />
                    <span>{imgFile ? 'Change photo' : 'Choose photo'}</span>
                  </button>

                  {imgBusy && (
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="h-10 px-4 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  )}

                  {imgFile && (
                    <button
                      type="button"
                      onClick={handleRunImageSqueeze}
                      disabled={imgBusy}
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-sm"
                    >
                      {imgBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{imgBusy ? 'Fitting size...' : 'Make Portal-Ready'}</span>
                    </button>
                  )}
                </div>
              </div>

              {imgGuidance && (
                <div className="studio-tile p-3.5 border-[var(--warning-border)] bg-[var(--warning-soft)] text-[12px] text-ink">
                  {imgGuidance}
                </div>
              )}

              {imgOut && (
                <div className="studio-tile p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 tab-panel-enter">
                  <div className="flex items-center gap-3.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgOut.url}
                      alt="Portal output preview"
                      className="w-14 h-14 rounded-lg object-contain bg-white border border-black/10"
                    />
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-bold text-ink">{imgOut.name}</p>
                      <p className="text-[12px] text-ink-muted font-mono">
                        {formatBytes(imgOut.size)} · {imgOut.width}×{imgOut.height} px{' '}
                        {imgOut.hitTarget && (
                          <span className="text-accent font-sans font-semibold">
                            · Fits limit
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <a
                    href={imgOut.url}
                    download={imgOut.name}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download JPG</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4 tab-panel-enter">
            {lockedPdf ? (
              <PdfPasswordPrompt
                fileName={lockedPdf.fileName}
                encryptedBytes={lockedPdf.bytes}
                hasDigitalSignatures={lockedPdf.hasDigitalSignatures}
                onUnlocked={async (unlockedFile, unlockNotices) => {
                  setLockedPdf(null);
                  setPdfFile(unlockedFile);
                  setPdfNotices(unlockNotices);
                  const prep = await inspectAndPreparePdf(unlockedFile);
                  if (prep.status === 'ready') setPdfPages(prep.pageCount);
                }}
                onCancel={() => {
                  setLockedPdf(null);
                  setError('');
                }}
              />
            ) : !pdfFile ? (
              <PdfDropZone
                onFilesSelected={handlePickPdf}
                title="Drop your ID or form PDF here"
                subtitle="Automatically fits your PDF under 200 KB, 500 KB, or 1 MB."
              />
            ) : (
              <div className="studio-tray">
                <div className="studio-card p-6 space-y-5">
                  <PdfPreflightNotices notices={pdfNotices} />

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[14px] font-bold text-ink">{pdfFile.name}</p>
                      <p className="text-[12px] text-ink-muted font-mono">
                        {formatBytes(pdfFile.size)} · {pdfPages} pages
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPdfFile(null);
                        setPdfOut(null);
                        setPdfNote(undefined);
                      }}
                      className="text-[12px] font-semibold text-ink-muted hover:text-ink underline"
                    >
                      Change PDF
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {[200, 500, 1024].map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => {
                          setPdfCapKb(kb);
                          setPdfOut(null);
                          setPdfNote(undefined);
                        }}
                        className={`p-3 rounded-[var(--radius-inner)] text-left transition-colors ${
                          pdfCapKb === kb
                            ? 'bg-primary-soft border border-primary text-ink'
                            : 'bg-surface border border-edge text-ink-muted'
                        }`}
                      >
                        <p className="text-[13px] font-bold text-ink">
                          Under {kb >= 1024 ? '1 MB' : `${kb} KB`}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-end gap-2">
                    {pdfBusy && (
                      <button
                        type="button"
                        onClick={() => abortRef.current?.abort()}
                        className="h-10 px-4 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRunPdfCap}
                      disabled={pdfBusy}
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold"
                    >
                      {pdfBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{pdfBusy ? pdfStatus || 'Fitting...' : 'Fit Under Limit'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {pdfOut && (
              <PdfResultBanner
                fileName={pdfOut.name}
                downloadUrl={pdfOut.url}
                outputBytes={pdfOut.bytes}
                originalBytes={pdfOut.originalBytes}
                pageCount={pdfPages}
                note={pdfNote}
              />
            )}
          </div>
        )}

        {error && (
          <div className="studio-card p-4 border-[var(--danger-border)] bg-[var(--danger-soft)] text-[13px] text-ink">
            {error}
          </div>
        )}

        <p className="inline-flex items-center gap-1.5 text-[12px] text-ink-subtle">
          <ShieldCheck className="w-4 h-4 text-accent" />
          <span>Safe for passports, transcripts, and exam IDs—nothing leaves your computer.</span>
        </p>
      </div>
    </StudentToolLayout>
  );
}
