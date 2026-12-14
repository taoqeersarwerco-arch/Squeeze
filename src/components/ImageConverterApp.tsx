'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ImageItem,
  SupportedFormat,
  SupportedInputFormat,
  ConversionSettings,
} from '@/lib/types';
import { DEFAULT_SETTINGS, FORMATS } from '@/lib/constants';
import { detectFormatWithMagicBytes, formatBytes, getEngine } from '@/lib/engine';
import { classifyDroppedBatchWithMagic } from '@/lib/workspace/smart-router';
import { SOFT_WARN_IMAGE_BATCH } from '@/lib/image/canvas-limits';
import { saveWorkspaceHandoff } from '@/lib/workspace/file-handoff';
import { Navbar } from './Navbar';
import { DropZone } from './DropZone';
import { ConversionQueue } from './ConversionQueue';
import { GlobalSettingsModal } from './GlobalSettingsModal';
import { BatchDock } from './BatchDock';
import { AdBanner } from './AdBanner';
import { FaqSection } from './FaqSection';
import { Footer } from './Footer';
import { ToolDirectory } from './ToolDirectory';
import { WorkflowShowcase } from './WorkflowShowcase';
import { OfflineProofCard } from './OfflineProofCard';
import { ToolFeedbackWidget } from './feedback/ToolFeedbackWidget';
import { ToolErrorBoundary } from './workspace/ToolErrorBoundary';
import { trackToolEvent } from '@/lib/analytics';
import type { ToolCategoryId } from '@/lib/tools-registry';
import Link from 'next/link';
import { ArrowRight, ChevronRight, FileText, X } from 'lucide-react';

interface ImageConverterAppProps {
  initialTargetFormat?: SupportedFormat;
  initialSourceFormat?: SupportedFormat;
  pageTitle?: string;
  pageSubtitle?: string;
  breadcrumbs?: { label: string; href?: string }[];
  children?: React.ReactNode;
}

export function ImageConverterApp({
  initialTargetFormat,
  pageTitle,
  pageSubtitle,
  breadcrumbs,
  children,
}: ImageConverterAppProps) {
  const router = useRouter();
  const [items, setItems] = useState<ImageItem[]>([]);
  const [routedPdfFile, setRoutedPdfFile] = useState<File | null>(null);
  const [routingBusy, setRoutingBusy] = useState(false);
  const [batchWarning, setBatchWarning] = useState('');
  const [directoryCategory, setDirectoryCategory] = useState<ToolCategoryId>('image');
  const [settings, setSettings] = useState<ConversionSettings>(() => ({
    ...DEFAULT_SETTINGS,
    targetFormat: initialTargetFormat || DEFAULT_SETTINGS.targetFormat,
  }));
  const [prevTargetFormat, setPrevTargetFormat] = useState(initialTargetFormat);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const activeUrlsRef = useRef<Set<string>>(new Set());

  if (initialTargetFormat !== prevTargetFormat) {
    setPrevTargetFormat(initialTargetFormat);
    setSettings((prev) => ({
      ...prev,
      targetFormat: initialTargetFormat || DEFAULT_SETTINGS.targetFormat,
    }));
  }

  useEffect(() => {
    const urls = activeUrlsRef.current;
    return () => {
      urls.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore
        }
      });
      urls.clear();
    };
  }, []);

  const processItem = useCallback(
    async (item: ImageItem, activeSettings: ConversionSettings) => {
      const toolKey = initialTargetFormat ? `/convert/${initialTargetFormat}` : '/';
      trackToolEvent({ event: 'tool_started', tool: toolKey });
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, status: 'processing', error: undefined } : i
        )
      );

      try {
        const engine = getEngine();
        const res = await engine.runJob(
          item.file,
          item.sourceFormat,
          activeSettings,
          item.id,
          (statusMsg) => {
            setItems((prev) =>
              prev.map((i) => (i.id === item.id ? { ...i, scaledNotice: statusMsg } : i))
            );
          }
        );

        if (!res.success || !res.outBlobData) {
          throw new Error(res.error || 'Conversion failed.');
        }

        trackToolEvent({ event: 'tool_completed', tool: toolKey });

        let outBlob = new Blob([res.outBlobData], { type: res.outMime || 'application/octet-stream' });
        let outSize = res.outSize || outBlob.size;

        const noResize = !activeSettings.maxEdge || activeSettings.maxEdge <= 0;
        const isSameFormat = item.sourceFormat === activeSettings.targetFormat;
        if (isSameFormat && noResize && outSize > item.file.size) {
          outBlob = item.file;
          outSize = item.file.size;
        }

        const outUrl = URL.createObjectURL(outBlob);
        activeUrlsRef.current.add(outUrl);

        setItems((prev) =>
          prev.map((i) => {
            if (i.id !== item.id) return i;
            if (i.outUrl && i.outUrl !== outUrl) {
              try {
                URL.revokeObjectURL(i.outUrl);
                activeUrlsRef.current.delete(i.outUrl);
              } catch {}
            }
            return {
              ...i,
              status: 'done',
              progress: 100,
              outBlob,
              outUrl,
              outSize: res.outSize || outBlob.size,
              outWidth: res.outWidth || 0,
              outHeight: res.outHeight || 0,
              origWidth: res.srcWidth || 0,
              origHeight: res.srcHeight || 0,
              ssim: res.ssim ?? null,
              qualityUsed: res.qualityUsed ?? null,
              scaledNotice: res.scaledNotice,
            };
          })
        );
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Failed';
        trackToolEvent({
          event: 'tool_errored',
          tool: toolKey,
          errorClass: err instanceof Error ? err.name : 'Error',
        });
        setItems((prev) =>
          prev.map((i) =>
            i.id === item.id
              ? { ...i, status: 'error', error: errorMessage }
              : i
          )
        );
      }
    },
    [initialTargetFormat]
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      // Smart file routing on `/` (auto-routes dropped PDFs, mixed batches, or ZIPs using magic bytes too)
      if (!initialTargetFormat) {
        const classified = await classifyDroppedBatchWithMagic(files);
        if (classified.route === 'single-pdf') {
          setRoutedPdfFile(classified.pdfs[0]);
          return;
        }
        if (classified.route === 'merge-pdfs') {
          setRoutingBusy(true);
          try {
            await saveWorkspaceHandoff([...classified.pdfs, ...classified.images], 'merge');
            router.push('/pdf/merge');
          } finally {
            setRoutingBusy(false);
          }
          return;
        }
        if (classified.route === 'zip') {
          setRoutingBusy(true);
          try {
            await saveWorkspaceHandoff([classified.zips[0]], 'zip');
            router.push('/tools/zip');
          } finally {
            setRoutingBusy(false);
          }
          return;
        }
      }

      if (files.length > SOFT_WARN_IMAGE_BATCH) {
        setBatchWarning(
          `Large batch (${files.length} photos) — processing in balanced waves so your browser stays responsive.`
        );
      } else {
        setBatchWarning('');
      }

      const newItems: ImageItem[] = [];

      for (const file of files) {
        const sourceFmt: SupportedInputFormat | null = await detectFormatWithMagicBytes(file);
        if (!sourceFmt) continue;

        const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
        const origUrl = URL.createObjectURL(file);
        activeUrlsRef.current.add(origUrl);

        const targetFmt = initialTargetFormat || settings.targetFormat;

        const item: ImageItem = {
          id,
          file,
          sourceFormat: sourceFmt,
          targetFormat: targetFmt,
          status: 'pending',
          progress: 0,
          origUrl,
          origWidth: 0,
          origHeight: 0,
          outBlob: null,
          outUrl: null,
          outSize: 0,
          outWidth: 0,
          outHeight: 0,
          ssim: null,
          qualityUsed: null,
        };

        newItems.push(item);
      }

      if (newItems.length > 0) {
        setItems((prev) => [...prev, ...newItems]);
        newItems.forEach((item) => {
          processItem(item, { ...settings, targetFormat: item.targetFormat });
        });
      }
    },
    [initialTargetFormat, settings, processItem, router]
  );

  const openRoutedPdfIn = async (path: string, kind: 'pdf' | 'merge' = 'pdf') => {
    if (!routedPdfFile || routingBusy) return;
    setRoutingBusy(true);
    try {
      await saveWorkspaceHandoff([routedPdfFile], kind);
      router.push(path);
    } finally {
      setRoutingBusy(false);
    }
  };

  const handleRemoveItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        if (target.origUrl) {
          try {
            URL.revokeObjectURL(target.origUrl);
            activeUrlsRef.current.delete(target.origUrl);
          } catch {}
        }
        if (target.outUrl) {
          try {
            URL.revokeObjectURL(target.outUrl);
            activeUrlsRef.current.delete(target.outUrl);
          } catch {}
        }
      }
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const handleUpdateTargetFormat = useCallback(
    (id: string, newFormat: SupportedFormat) => {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, targetFormat: newFormat } : i))
      );
      const targetItem = items.find((i) => i.id === id);
      if (targetItem) {
        processItem(targetItem, { ...settings, targetFormat: newFormat });
      }
    },
    [items, settings, processItem]
  );

  const handleReapply = useCallback(
    (customSettings?: ConversionSettings) => {
      const active = customSettings || settings;
      items.forEach((item) => {
        processItem(item, { ...active, targetFormat: item.targetFormat });
      });
    },
    [items, settings, processItem]
  );

  const handleResetDefaults = useCallback(() => {
    const reset: ConversionSettings = {
      ...DEFAULT_SETTINGS,
      targetFormat: initialTargetFormat || DEFAULT_SETTINGS.targetFormat,
    };
    setSettings(reset);
    if (items.length > 0) {
      items.forEach((item) => {
        processItem(item, { ...reset, targetFormat: item.targetFormat });
      });
    }
  }, [initialTargetFormat, items, processItem]);

  const handleClearAll = useCallback(() => {
    activeUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    });
    activeUrlsRef.current.clear();
    setItems([]);
  }, []);

  const applyFormatAndGoal = useCallback(
    (newFormat: SupportedFormat, goalOverride?: 'size' | 'quality') => {
      const nextSettings: ConversionSettings = {
        ...settings,
        targetFormat: newFormat,
        ...(goalOverride ? { goal: goalOverride } : {}),
      };
      setSettings(nextSettings);
      setItems((prev) => prev.map((item) => ({ ...item, targetFormat: newFormat })));
      if (items.length > 0) {
        items.forEach((item) => {
          processItem(item, nextSettings);
        });
      }
    },
    [items, processItem, settings]
  );

  const hasItems = items.length > 0;

  const jumpToTools = (cat: ToolCategoryId) => {
    setDirectoryCategory(cat);
    document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSelectFormat={(fmt) => applyFormatAndGoal(fmt)}
      />

      <main className="relative z-10 flex-1 pb-32 pt-24 sm:pt-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-8">
          {/* Optional Page Breadcrumbs (for /convert/* and /compress/*) */}
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav
              aria-label="Breadcrumb"
              className="flex items-center flex-wrap gap-1.5 text-[12px] font-medium text-ink-muted"
            >
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-subtle shrink-0" />}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="hover:text-ink transition-colors whitespace-nowrap"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-ink font-semibold whitespace-nowrap">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}

          {/* Active Custom Options Banner */}
          {(() => {
            const isCustom =
              settings.goal !== DEFAULT_SETTINGS.goal ||
              settings.targetRatio !== DEFAULT_SETTINGS.targetRatio ||
              settings.targetQuality !== DEFAULT_SETTINGS.targetQuality ||
              settings.targetSsim !== DEFAULT_SETTINGS.targetSsim ||
              settings.maxEdge !== DEFAULT_SETTINGS.maxEdge ||
              settings.matteColor !== DEFAULT_SETTINGS.matteColor ||
              settings.slugifyNames !== DEFAULT_SETTINGS.slugifyNames;

            if (!isCustom) return null;

            return (
              <div className="studio-card flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-ink">
                  <span className="flex h-2 w-2 rounded-full bg-primary" />
                  <span>
                    Custom options active:{' '}
                    {settings.goal === 'quality'
                      ? 'Balanced quality'
                      : settings.goal === 'lossless'
                      ? 'Full detail'
                      : 'Smallest file'}
                    {settings.maxEdge > 0 && ` · Resize max ${settings.maxEdge}px`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(true)}
                    className="text-primary hover:text-primary-hover transition-colors font-semibold"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    className="text-ink-muted hover:text-ink transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Cockpit Hero Stage wrapped in ErrorBoundary */}
          <ToolErrorBoundary toolName={pageTitle || 'Image Converter'}>
            {!hasItems ? (
            <section className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                {/* Left 5 Cols: Plain Student Identity + Preset Tiles */}
                <div className="lg:col-span-5 space-y-6 text-left">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-primary">
                      <span className="w-4 h-px bg-primary" />
                      <span>Private · Stays on your device</span>
                    </div>

                    <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-ink text-balance">
                      {pageTitle ? (
                        pageTitle
                      ) : (
                        <>
                          Make photos &amp; study files{' '}
                          <span className="text-primary">ready to upload.</span>
                        </>
                      )}
                    </h1>

                    <p className="text-sm sm:text-[15px] text-ink-muted max-w-md leading-relaxed">
                      {pageSubtitle ||
                        'Shrink oversized images, swap formats cleanly, and get every assignment ready without uploading anything.'}
                    </p>
                  </div>

                  {/* Quick Student Preset Tiles OR Dedicated Pair Badge */}
                  {initialTargetFormat ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft border border-accent-border px-3.5 py-1.5 text-accent font-semibold">
                        <span className="h-2 w-2 rounded-full bg-accent" />
                        Output format:{' '}
                        <strong className="font-bold uppercase">{settings.targetFormat}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsSettingsOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full studio-card px-3.5 py-1.5 text-ink-muted hover:text-ink active:scale-[0.98] transition-colors"
                      >
                        <span>More Options</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => applyFormatAndGoal('webp', 'size')}
                          className={`text-left p-3.5 studio-tile active:scale-[0.98] transition-colors space-y-1.5 ${
                            settings.targetFormat === 'webp'
                              ? 'border-primary bg-primary-soft'
                              : 'hover:border-edge-strong hover:bg-surface-strong'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-ink">Smallest File</span>
                            <span className="w-2 h-2 rounded-full bg-primary" />
                          </div>
                          <span className="block text-[11px] text-ink-muted">
                            WebP · lightest size
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => applyFormatAndGoal('jpg', 'size')}
                          className={`text-left p-3.5 studio-tile active:scale-[0.98] transition-colors space-y-1 ${
                            settings.targetFormat === 'jpg'
                              ? 'border-primary bg-primary-soft'
                              : 'hover:border-edge-strong hover:bg-surface-strong'
                          }`}
                        >
                          <span className="block text-xs font-bold text-ink">Portal JPG</span>
                          <span className="block text-[11px] text-ink-muted">
                            Accepted by all forms
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => applyFormatAndGoal('png', 'quality')}
                          className={`text-left p-3.5 studio-tile active:scale-[0.98] transition-colors space-y-1 ${
                            settings.targetFormat === 'png'
                              ? 'border-primary bg-primary-soft'
                              : 'hover:border-edge-strong hover:bg-surface-strong'
                          }`}
                        >
                          <span className="block text-xs font-bold text-ink">Clear PNG</span>
                          <span className="block text-[11px] text-ink-muted">
                            Transparent diagrams
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => applyFormatAndGoal('ico', 'quality')}
                          className={`text-left p-3.5 studio-tile active:scale-[0.98] transition-colors space-y-1 ${
                            settings.targetFormat === 'ico'
                              ? 'border-primary bg-primary-soft'
                              : 'hover:border-edge-strong hover:bg-surface-strong'
                          }`}
                        >
                          <span className="block text-xs font-bold text-ink">Website Icon</span>
                          <span className="block text-[11px] text-ink-muted">
                            Browser favicon (.ico)
                          </span>
                        </button>
                      </div>

                      {/* Target Format Pills */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-medium text-ink-subtle mr-1">
                          Save as:
                        </span>
                        {Object.values(FORMATS).map((fmt) => {
                          const isSelected = settings.targetFormat === fmt.id;
                          return (
                            <button
                              key={fmt.id}
                              type="button"
                              onClick={() => applyFormatAndGoal(fmt.id)}
                              className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold uppercase transition-colors active:scale-[0.97] ${
                                isSelected
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-surface border border-edge text-ink-muted hover:text-ink hover:border-edge-strong'
                              }`}
                            >
                              {fmt.id}
                            </button>
                          );
                        })}
                      </div>

                      {!pageTitle && <OfflineProofCard />}
                    </div>
                  )}
                </div>

                {/* Right 7 Cols: Concentric Studio DropZone OR Smart PDF Action Router */}
                <div className="lg:col-span-7">
                  {routedPdfFile ? (
                    <div className="studio-tray tab-panel-enter">
                      <div className="studio-card p-6 sm:p-7 space-y-5">
                        <div className="flex items-start justify-between gap-3 pb-4 border-b border-edge">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary shrink-0">
                              <FileText className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[14px] font-bold text-ink truncate">
                                {routedPdfFile.name}
                              </p>
                              <p className="text-[12px] text-ink-muted font-mono">
                                {formatBytes(routedPdfFile.size)} · Ready to open
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setRoutedPdfFile(null)}
                            aria-label="Choose a different file"
                            className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-2">
                          <p className="text-[13px] font-semibold text-ink">
                            What would you like to do with this PDF?
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { label: 'Compress PDF', hint: 'Fit KB / MB limits', href: '/pdf/compress', kind: 'pdf' as const },
                              { label: 'Split / Extract', hint: 'Pick pages or ranges', href: '/pdf/split', kind: 'pdf' as const },
                              { label: 'Reorder & Rotate', hint: 'Fix sideways scans', href: '/pdf/organize', kind: 'pdf' as const },
                              { label: 'Edit & Sign PDF', hint: 'Type, highlight, sign', href: '/pdf/edit', kind: 'pdf' as const },
                              { label: '4-Up Slide Handout', hint: 'Save printing paper', href: '/student/slides-handout', kind: 'pdf' as const },
                              { label: 'PDF to Images', hint: 'Save pages as PNG/JPG', href: '/pdf/to-image', kind: 'pdf' as const },
                              { label: 'Merge with More', hint: 'Combine PDFs & photos', href: '/pdf/merge', kind: 'merge' as const },
                            ].map((opt) => (
                              <button
                                key={opt.href}
                                type="button"
                                disabled={routingBusy}
                                onClick={() => openRoutedPdfIn(opt.href, opt.kind)}
                                className="studio-tile p-3 text-left hover:border-primary/60 hover:bg-surface-strong transition-colors flex items-center justify-between gap-2 group"
                              >
                                <div className="min-w-0">
                                  <p className="text-[12px] font-bold text-ink group-hover:text-primary truncate">
                                    {opt.label}
                                  </p>
                                  <p className="text-[11px] text-ink-muted truncate">
                                    {opt.hint}
                                  </p>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-ink-subtle group-hover:text-primary shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <DropZone
                      onFilesSelected={handleFilesSelected}
                      hasItems={false}
                      presetTargetFormat={initialTargetFormat}
                      acceptAllFiles={!initialTargetFormat}
                    />
                  )}
                </div>
              </div>

              {/* Quick Student Space Jump Strip */}
              {!initialTargetFormat && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 studio-card text-[12px]">
                  <span className="font-semibold text-ink-muted">
                    Explore by space:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => jumpToTools('pdf')}
                      className="px-3.5 py-1.5 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong text-ink font-semibold active:scale-[0.98] transition-colors"
                    >
                      PDF Tools
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToTools('student')}
                      className="px-3.5 py-1.5 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong text-ink font-semibold active:scale-[0.98] transition-colors"
                    >
                      Student Kit
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToTools('image')}
                      className="px-3.5 py-1.5 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong text-ink font-semibold active:scale-[0.98] transition-colors"
                    >
                      Image Tools
                    </button>
                    <Link
                      href="/tools/image-to-prompt"
                      className="px-3.5 py-1.5 rounded-full bg-primary-soft border border-primary-border text-primary font-semibold active:scale-[0.98] transition-colors"
                    >
                      Image to Prompt
                    </Link>
                    <a
                      href="#faq"
                      className="px-3.5 py-1.5 rounded-full bg-surface hover:bg-surface-strong border border-edge text-ink-muted hover:text-ink font-medium transition-colors"
                    >
                      Help
                    </a>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="space-y-6 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                    {pageTitle || 'Your Converted Files'}
                  </h1>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Processed right on your device · Nothing leaves your computer
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {Object.values(FORMATS).map((fmt) => {
                    const isSelected = settings.targetFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => applyFormatAndGoal(fmt.id)}
                        className={`px-3 py-1 rounded-full font-mono text-[11px] font-semibold uppercase transition-colors active:scale-[0.97] ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-surface border border-edge text-ink-muted hover:text-ink hover:border-edge-strong'
                        }`}
                      >
                        {fmt.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <DropZone
                onFilesSelected={handleFilesSelected}
                hasItems={true}
                presetTargetFormat={initialTargetFormat}
              />

              {batchWarning && (
                <div className="studio-card p-3.5 border-primary-border bg-primary-soft text-[12px] text-ink">
                  {batchWarning}
                </div>
              )}

              <ConversionQueue
                items={items}
                onRemoveItem={handleRemoveItem}
                onUpdateTargetFormat={handleUpdateTargetFormat}
                slugifyNames={settings.slugifyNames}
              />
            </section>
          )}
          </ToolErrorBoundary>

          {/* Below-fold Ad Slot */}
          <AdBanner slot="infeed" className="my-4" />

          {/* Smooth Tabbed Studio Preview (Zero Scroll Trap) */}
          {!initialTargetFormat && (
            <WorkflowShowcase onSelectFormat={(fmt) => applyFormatAndGoal(fmt)} />
          )}

          {/* Categorized PDF / Student Kit / Image Tools Directory */}
          <ToolDirectory
            currentTargetFormat={settings.targetFormat}
            onSelectFormat={(newFormat) => applyFormatAndGoal(newFormat)}
            activeCategory={directoryCategory}
            onCategoryChange={setDirectoryCategory}
          />

          {/* Page-Specific Guides / Subpage Shell */}
          {children}

          {/* Plain-English FAQ */}
          <FaqSection />

          <ToolFeedbackWidget toolId={initialTargetFormat ? `/convert/${initialTargetFormat}` : '/'} />
        </div>
      </main>

      <BatchDock
        items={items}
        onClearAll={handleClearAll}
        slugifyNames={settings.slugifyNames}
      />

      <GlobalSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={(s) => setSettings(s)}
        onReapply={handleReapply}
        onResetDefaults={handleResetDefaults}
        hasItems={hasItems}
      />

      <Footer />
    </div>
  );
}
