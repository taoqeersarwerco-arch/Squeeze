'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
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
import {
  PORTAL_PRESETS,
  PORTAL_VERIFICATION_NOTICE,
  type PortalPreset,
} from '@/lib/student/portal-presets';

interface PortalSqueezerClientProps {
  initialPreset?: PortalPreset;
}

const REJECTION_CHECKLIST = [
  'Background not plain white or light cream (patterns/doors behind your head trigger rejection).',
  'Face covers less than 70–80% of frame height or ears/forehead are cropped off.',
  'File size falls just above or below the portal KB range (e.g., SSC rejects signatures under 10 KB too).',
  'Wrong aspect orientation (landscape selfie uploaded into portrait 3.5 × 4.5 cm slot).',
  'Strong shadow behind head or harsh flash glare across spectacles.',
];

export function PortalSqueezerClient({ initialPreset }: PortalSqueezerClientProps) {
  const initialIsDocPdf = initialPreset?.format === 'pdf';
  const [tab, setTab] = useState<'image' | 'pdf'>(initialIsDocPdf ? 'pdf' : 'image');
  const [selectedOfficialPreset, setSelectedOfficialPreset] = useState<PortalPreset | null>(
    initialPreset ?? null
  );

  // Image portal state
  const [imgFile, setImgFile] = useState<File | null>(null);
  const [imgBeforeUrl, setImgBeforeUrl] = useState<string | null>(null);
  const [presetId, setPresetId] = useState<'passport' | 'signature' | 'photo-100kb' | 'custom'>(
    initialPreset && initialPreset.format !== 'pdf'
      ? 'custom'
      : 'passport'
  );
  const [customKb, setCustomKb] = useState(
    initialPreset && initialPreset.format !== 'pdf'
      ? Math.round(initialPreset.maxBytes / 1024)
      : 50
  );
  const [customDims, setCustomDims] = useState<{ w?: number; h?: number } | null>(
    initialPreset?.dimensions ?? null
  );
  const [verticalBias, setVerticalBias] = useState(0);
  const [splitPercent, setSplitPercent] = useState(50);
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
    sharpnessLabel?: 'Still sharp' | 'Getting soft — try a tighter crop';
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
  const [pdfCapKb, setPdfCapKb] = useState(
    initialPreset?.format === 'pdf'
      ? Math.round(initialPreset.maxBytes / 1024)
      : 500
  );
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

  const applyOfficialPreset = (preset: PortalPreset) => {
    setSelectedOfficialPreset(preset);
    setError('');
    setImgOut(null);
    setImgGuidance('');
    setPdfOut(null);
    setPdfNote(undefined);

    if (preset.format === 'pdf') {
      setTab('pdf');
      setPdfCapKb(Math.round(preset.maxBytes / 1024));
    } else {
      setTab('image');
      setPresetId('custom');
      setCustomKb(Math.round(preset.maxBytes / 1024));
      setCustomDims(preset.dimensions ?? null);
    }
  };

  const activePreset =
    PORTAL_IMAGE_PRESETS.find((p) => p.id === presetId) ?? PORTAL_IMAGE_PRESETS[0];

  const isSignatureFlow =
    presetId === 'signature' || selectedOfficialPreset?.category === 'signature';
  const isPassportFlow =
    presetId === 'passport' || selectedOfficialPreset?.category === 'photo';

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
      const targetWidth =
        presetId === 'custom'
          ? customDims?.w ?? selectedOfficialPreset?.dimensions?.w
          : activePreset.targetWidth;
      const targetHeight =
        presetId === 'custom'
          ? customDims?.h ?? selectedOfficialPreset?.dimensions?.h
          : activePreset.targetHeight;

      const res = await squeezeImageUnderKb(imgFile, {
        targetKb: capKb,
        targetWidth,
        targetHeight,
        boostSignatureContrast:
          activePreset.boostSignatureContrast || selectedOfficialPreset?.category === 'signature',
        verticalBias: isPassportFlow ? verticalBias : 0,
        signal: controller.signal,
        onStatus: setImgStatus,
      });

      const url = trackUrl(URL.createObjectURL(res.blob));
      const slugBase =
        selectedOfficialPreset
          ? `${selectedOfficialPreset.portalSlug}-${selectedOfficialPreset.requirementSlug}`
          : presetId === 'passport'
          ? 'passport-photo-50kb'
          : presetId === 'signature'
          ? 'signature-20kb'
          : `portal-photo-${capKb}kb`;

      if (res.result.status === 'impossible') {
        setImgGuidance(res.result.suggestion);
      } else if (res.result.status === 'best-effort') {
        setImgGuidance(
          `Got as close as ${formatBytes(res.blob.size)} while keeping details readable.`
        );
      } else if (selectedOfficialPreset?.minBytes && res.blob.size < selectedOfficialPreset.minBytes) {
        const minKb = Math.round(selectedOfficialPreset.minBytes / 1024);
        setImgGuidance(
          `Heads up: file landed at ${formatBytes(res.blob.size)}, which is smaller than this portal's ${minKb} KB minimum. Upload a higher-resolution photo if the portal requires ${minKb}+ KB.`
        );
      } else if (res.scaledNotice) {
        setImgGuidance(res.scaledNotice);
      }

      setImgOut({
        url,
        name: `${slugBase}.jpg`,
        size: res.blob.size,
        width: res.width,
        height: res.height,
        hitTarget: res.hitTarget,
        sharpnessLabel: res.sharpnessLabel,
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
      setError('Could not read that PDF — it may be damaged.');
      setPdfFile(null);
    }
  };

  const handleRunPdfCap = async () => {
    if (!pdfFile || pdfBusy) return;
    trackToolEvent({ event: 'tool_started', tool: '/student/portal-squeezer-pdf' });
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
      trackToolEvent({ event: 'tool_completed', tool: '/student/portal-squeezer-pdf' });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Cancelled.');
      } else {
        trackToolEvent({
          event: 'tool_errored',
          tool: '/student/portal-squeezer-pdf',
          errorClass: err instanceof Error ? err.name : 'Error',
        });
        setError(err instanceof Error ? err.message : 'Could not shrink PDF cleanly.');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPdfBusy(false);
      setPdfStatus('');
    }
  };

  const headingTitle = selectedOfficialPreset
    ? `${selectedOfficialPreset.label} (${Math.round(selectedOfficialPreset.maxBytes / 1024)} KB ${selectedOfficialPreset.format.toUpperCase()})`
    : 'Exam & Form Squeezer';

  return (
    <StudentToolLayout
      currentPath={
        selectedOfficialPreset
          ? `/exam/${selectedOfficialPreset.portalSlug}/${selectedOfficialPreset.requirementSlug}`
          : '/student/portal-squeezer'
      }
      title={headingTitle}
      subtitle={
        selectedOfficialPreset?.notes ||
        'Hit strict KB upload caps and exact exam dimensions for passport photos, signatures, and application PDFs—without uploading IDs to random websites.'
      }
      quickSummaryTitle="Never get rejected by a portal file limit again"
      quickSummaryBody="Pick an official portal preset (SSC, UPSC, JEE Main, NEET, IBPS) or set a custom KB limit. Squeeze finds the sharpest file that fits while stripping camera GPS tags automatically."
      specsHeading="Exam & Form Squeezer at a glance"
      specs={[
        {
          label: 'Exam Presets',
          value: 'SSC Signature (20 KB), UPSC Photo/Sign, JEE & NEET Photo/Sign/PDF, IBPS Photo (50 KB) & Thumb',
        },
        {
          label: 'Privacy for IDs',
          value: '100% on your device · EXIF GPS location removed automatically · Zero server uploads',
          highlight: true,
        },
        {
          label: 'Verification note',
          value: PORTAL_VERIFICATION_NOTICE,
        },
      ]}
      faqs={[
        {
          question: 'Does Exam Signature clean up gray paper behind my signature?',
          answer:
            'Yes! Signature presets brighten off-white paper backgrounds to clean white while keeping dark ink sharp.',
        },
        {
          question: 'How do I know my face is still clear under 50 KB?',
          answer:
            'After squeezing, check the sharpness readout ("Still sharp" vs "Getting soft") and drag the 1:1 before/after preview slider before saving.',
        },
      ]}
    >
      <div className="space-y-5">
        {/* Official Portal Preset Picker + Trust Citation */}
        <div className="studio-tray">
          <div className="studio-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-primary">
                Official Exam Presets
              </p>
              <span className="text-[11px] text-ink-muted">
                {PORTAL_VERIFICATION_NOTICE}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {PORTAL_PRESETS.map((preset) => {
                const active = selectedOfficialPreset?.id === preset.id;
                const kb = Math.round(preset.maxBytes / 1024);
                return (
                  <Link
                    key={preset.id}
                    href={`/exam/${preset.portalSlug}/${preset.requirementSlug}`}
                    onClick={() => applyOfficialPreset(preset)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface border-edge text-ink-muted hover:text-ink hover:border-edge-strong'
                    }`}
                  >
                    {preset.label} · {kb} KB
                  </Link>
                );
              })}
            </div>

            {selectedOfficialPreset && (
              <div className="studio-tile p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
                <div className="space-y-0.5">
                  <p className="font-bold text-ink">
                    {selectedOfficialPreset.portalName}: {selectedOfficialPreset.label}
                  </p>
                  <p className="text-ink-muted">
                    {selectedOfficialPreset.minBytes
                      ? `${Math.round(selectedOfficialPreset.minBytes / 1024)}–${Math.round(selectedOfficialPreset.maxBytes / 1024)} KB`
                      : `Up to ${Math.round(selectedOfficialPreset.maxBytes / 1024)} KB`}{' '}
                    · {selectedOfficialPreset.format.toUpperCase()}
                    {selectedOfficialPreset.physicalSizeNote
                      ? ` · ${selectedOfficialPreset.physicalSizeNote}`
                      : ''}
                  </p>
                </div>
                <a
                  href={selectedOfficialPreset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline shrink-0"
                >
                  <span>Check {new URL(selectedOfficialPreset.sourceUrl).hostname}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>
        </div>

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
                aria-label="Choose photo or signature file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const before = trackUrl(URL.createObjectURL(f));
                    setImgBeforeUrl(before);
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
                        setSelectedOfficialPreset(null);
                        setPresetId(p.id);
                        setCustomDims(null);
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
                  {customDims?.w && customDims?.h && (
                    <span className="text-[12px] font-mono text-ink-muted">
                      Target size: {customDims.w}×{customDims.h} px
                    </span>
                  )}
                </div>
              )}

              {/* Guided Passport Face-Position Framing Helper */}
              {imgBeforeUrl && isPassportFlow && !isSignatureFlow && (
                <div className="studio-tile p-4 grid sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-4 relative w-36 h-44 mx-auto rounded-lg overflow-hidden bg-white border border-edge">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgBeforeUrl}
                      alt="Passport crop alignment preview"
                      className="w-full h-full object-cover"
                      style={{
                        objectPosition: `50% ${50 - verticalBias * 35}%`,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-[10%] bottom-[16%] rounded-full border-2 border-dashed border-primary/80"
                    />
                    <span className="pointer-events-none absolute bottom-1 inset-x-1 text-center text-[9px] font-semibold text-primary bg-black/65 rounded px-1 py-0.5">
                      Face guide (70–80%)
                    </span>
                  </div>

                  <div className="sm:col-span-8 space-y-2.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <label htmlFor="passport-framing" className="font-semibold text-ink">
                        Guided passport crop (head position)
                      </label>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {verticalBias === 0
                          ? 'Centered'
                          : verticalBias > 0
                          ? 'Shifted down'
                          : 'Shifted up'}
                      </span>
                    </div>
                    <input
                      id="passport-framing"
                      type="range"
                      min={-1}
                      max={1}
                      step={0.1}
                      value={verticalBias}
                      onChange={(e) => setVerticalBias(Number(e.target.value))}
                      className="w-full accent-[var(--primary)]"
                    />
                    <p className="text-[11px] text-ink-muted leading-relaxed">
                      Align your head and shoulders inside the dashed guide (~70–80% of frame height). Squeeze crops to exact portal ratios when running.
                    </p>
                  </div>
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
                <div className="space-y-4 tab-panel-enter">
                  <div className="studio-tile p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgOut.url}
                        alt="Portal output preview"
                        className="w-16 h-16 rounded-lg object-contain bg-white border border-black/10"
                      />
                      <div className="space-y-1">
                        <p className="text-[13px] font-bold text-ink">{imgOut.name}</p>
                        <p className="text-[12px] text-ink font-mono">
                          {imgOut.width} × {imgOut.height} · {formatBytes(imgOut.size)} · JPG
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {imgOut.hitTarget && (
                            <span className="inline-flex items-center gap-1 text-accent font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Fits portal limit</span>
                            </span>
                          )}
                          {imgOut.sharpnessLabel && (
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                imgOut.sharpnessLabel === 'Still sharp'
                                  ? 'text-accent'
                                  : 'text-primary'
                              }`}
                            >
                              {imgOut.sharpnessLabel !== 'Still sharp' && (
                                <AlertTriangle className="w-3.5 h-3.5" />
                              )}
                              <span>{imgOut.sharpnessLabel}</span>
                            </span>
                          )}
                          <span className="text-ink-subtle">· GPS location tags removed</span>
                        </div>
                      </div>
                    </div>

                    <a
                      href={imgOut.url}
                      download={imgOut.name}
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download JPG</span>
                    </a>
                  </div>

                  {/* Interactive 1:1 Before/After Drag Divider */}
                  {imgBeforeUrl && (
                    <div className="studio-tile p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-ink">
                          Before / After clarity check
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted">
                          Original vs {formatBytes(imgOut.size)} JPG
                        </span>
                      </div>
                      <div className="relative w-full max-w-md mx-auto h-64 rounded-lg overflow-hidden bg-white border border-edge select-none">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgOut.url}
                          alt="Squeezed JPG output"
                          className="w-full h-full object-contain"
                        />
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgBeforeUrl}
                            alt="Original uploaded photo"
                            className="w-full h-full object-contain bg-white"
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className="absolute inset-y-0 w-0.5 bg-primary shadow"
                          style={{ left: `${splitPercent}%` }}
                        />
                      </div>
                      <input
                        type="range"
                        aria-label="Compare before and after image clarity"
                        min={5}
                        max={95}
                        value={splitPercent}
                        onChange={(e) => setSplitPercent(Number(e.target.value))}
                        className="w-full max-w-md mx-auto block accent-[var(--primary)]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Why Was Mine Rejected Checklist */}
              <details className="studio-tile p-4 text-[12px] text-ink-muted">
                <summary className="cursor-pointer font-semibold text-ink inline-flex items-center gap-2 list-none">
                  <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                  <span>Why was my photo or signature rejected? (5 quick checks)</span>
                </summary>
                <ul className="mt-3 space-y-1.5 list-disc list-inside leading-relaxed">
                  {REJECTION_CHECKLIST.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </details>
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
                subtitle="Automatically fits your PDF under 200 KB, 300 KB, 500 KB, or 1 MB."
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

                  <div className="grid grid-cols-4 gap-2.5">
                    {[200, 300, 500, 1024].map((kb) => (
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
