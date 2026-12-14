'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { ModelConsentCard } from '@/components/ModelConsentCard';
import { ToolPageShell } from '@/components/workspace/ToolPageShell';
import {
  analyzeImageFile,
  type VisualDnaProfile,
} from '@/lib/prompt/image-analyzer';
import {
  compileDetailedPrompt,
  type PromptDetailLevel,
  type PromptGeneratorTarget,
  type SceneTypeHint,
} from '@/lib/prompt/prompt-compiler';
import { consumePromptHandoff } from '@/lib/prompt/prompt-handoff';
import {
  describeImageLocally,
  type VisionProgressUpdate,
} from '@/lib/prompt/local-vision';
import {
  grantModelConsent,
  hasModelConsent,
  isModelReadyLocally,
} from '@/lib/model-cache';
import { recognizeTextLocally } from '@/lib/ocr/local-ocr';
import { formatBytes } from '@/lib/engine';
import { normalizeImageInputFile } from '@/lib/image/heic-decode';

const SCENE_CHIPS: { id: SceneTypeHint; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'photo', label: 'Photo' },
  { id: 'illustration', label: 'Illustration' },
  { id: 'ui', label: 'Poster / Design' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'product', label: 'Product' },
  { id: 'architecture', label: 'Building' },
];

const RELATED_IMAGE_TOOLS = [
  { title: 'Shrink JPG Photos', href: '/compress/jpg' },
  { title: 'Convert JPG to WebP', href: '/convert/jpg-to-webp' },
  { title: 'Convert WebP to JPG', href: '/convert/webp-to-jpg' },
  { title: 'Images to PDF', href: '/tools/image-to-pdf' },
  { title: 'Copy Text from Photo', href: '/student/ocr' },
];

export function ImageToPromptClient() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dna, setDna] = useState<VisualDnaProfile | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  // Clear user-facing settings
  const [target, setTarget] = useState<PromptGeneratorTarget>('chatgpt');
  const [detailLevel, setDetailLevel] = useState<PromptDetailLevel>('balanced');
  const [subject, setSubject] = useState('');
  const [sceneType, setSceneType] = useState<SceneTypeHint>('auto');
  const [includeColors, setIncludeColors] = useState(true);
  const [cleanBackdrop, setCleanBackdrop] = useState(false);
  const [includeVisibleText, setIncludeVisibleText] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [readingText, setReadingText] = useState(false);

  // Explicit model download disclosure & progress state
  const [visionReady, setVisionReady] = useState(false);
  const [visionConsentState, setVisionConsentState] = useState<
    'none' | 'needs-consent' | 'downloading' | 'declined'
  >('none');
  const [visionProgress, setVisionProgress] = useState<VisionProgressUpdate | null>(null);
  const [ocrNeedsConsent, setOcrNeedsConsent] = useState(false);
  const [ocrProgressPct, setOcrProgressPct] = useState<number | undefined>(undefined);

  // Optional user edit override on generated prompt
  const [manualPromptEdit, setManualPromptEdit] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const activeUrlRef = useRef<string | null>(null);
  const workingFileRef = useRef<File | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    isModelReadyLocally('florence2').then((ready) => setVisionReady(ready));
    return () => {
      if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    };
  }, []);

  const runVisionDescription = useCallback(
    async (targetFile: File, activeRunId: number) => {
      setIsCreating(true);
      setVisionConsentState('downloading');
      setVisionProgress({ phase: 'preparing' });
      try {
        const caption = await describeImageLocally(targetFile, (upd) => {
          if (activeRunId !== runIdRef.current) return;
          setVisionProgress(upd);
          if (upd.phase !== 'downloading') {
            setVisionConsentState('none');
          }
        });
        if (activeRunId === runIdRef.current && caption) {
          setSubject(caption);
          setVisionReady(true);
          setVisionConsentState('none');
        }
      } catch {
        if (activeRunId === runIdRef.current) {
          setVisionConsentState('none');
        }
      } finally {
        if (activeRunId === runIdRef.current) {
          setIsCreating(false);
          setStatusNotice('');
          setVisionProgress(null);
        }
      }
    },
    []
  );

  const processLoadedFile = useCallback(
    async (picked: File) => {
      const runId = ++runIdRef.current;
      setError('');
      setStatusNotice('');
      setIsCreating(true);
      setSubject('');
      setExtractedText('');
      setIncludeVisibleText(false);
      setOcrNeedsConsent(false);
      setManualPromptEdit(null);
      setVisionConsentState('none');
      setVisionProgress(null);

      try {
        const normalized = await normalizeImageInputFile(picked, {
          onStatus: (msg) => {
            if (runId === runIdRef.current) setStatusNotice(msg);
          },
        });
        if (runId !== runIdRef.current) return;

        const workingFile = normalized.file;
        workingFileRef.current = workingFile;
        setFile(workingFile);
        if (normalized.scaledNotice) setStatusNotice(normalized.scaledNotice);
        else setStatusNotice('');

        if (activeUrlRef.current) {
          URL.revokeObjectURL(activeUrlRef.current);
        }
        const url = URL.createObjectURL(workingFile);
        activeUrlRef.current = url;
        setPreviewUrl(url);

        const profile = await analyzeImageFile(workingFile);
        if (runId !== runIdRef.current) return;
        setDna(profile);

        const ready = await isModelReadyLocally('florence2');
        setVisionReady(ready);

        if (ready || hasModelConsent('florence2')) {
          await runVisionDescription(workingFile, runId);
        } else {
          setVisionConsentState('needs-consent');
          setIsCreating(false);
        }
      } catch (err) {
        if (runId === runIdRef.current) {
          setDna(null);
          setError(
            err instanceof Error
              ? err.message
              : 'Could not read that image file. Try a JPG, PNG, WebP, or HEIC photo.'
          );
          setIsCreating(false);
        }
      }
    },
    [runVisionDescription]
  );

  // Pick up any image handed off from ConversionQueue
  useEffect(() => {
    let cancelled = false;
    consumePromptHandoff().then((res) => {
      if (!cancelled && res?.file) {
        processLoadedFile(res.file);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [processLoadedFile]);

  // Global Ctrl+V paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      if (!e.clipboardData) return;
      for (let i = 0; i < e.clipboardData.items.length; i++) {
        if (e.clipboardData.items[i].type.startsWith('image/')) {
          const pasted = e.clipboardData.items[i].getAsFile();
          if (pasted) {
            e.preventDefault();
            processLoadedFile(pasted);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [processLoadedFile]);

  const runOcrExtraction = async (targetFile: File, currentRun: number) => {
    setReadingText(true);
    setOcrProgressPct(undefined);
    try {
      const text = await recognizeTextLocally(targetFile, 'eng', (upd) => {
        if (currentRun === runIdRef.current && upd.phase === 'downloading') {
          setOcrProgressPct(upd.percent);
        }
      });
      if (currentRun === runIdRef.current) {
        setExtractedText(text);
        setOcrNeedsConsent(false);
      }
    } catch {
      // Quietly fall back without exposing internal errors
    } finally {
      if (currentRun === runIdRef.current) {
        setReadingText(false);
        setOcrProgressPct(undefined);
      }
    }
  };

  const handleToggleVisibleText = async (checked: boolean) => {
    setIncludeVisibleText(checked);
    setManualPromptEdit(null);
    if (!checked) {
      setOcrNeedsConsent(false);
      return;
    }
    if (!file || extractedText || readingText) return;

    const currentRun = runIdRef.current;
    const ready = await isModelReadyLocally('tesseract-eng');
    if (ready || hasModelConsent('tesseract-eng')) {
      void runOcrExtraction(file, currentRun);
    } else {
      setOcrNeedsConsent(true);
    }
  };

  const handleConfirmVisionDownload = () => {
    grantModelConsent('florence2');
    const targetFile = workingFileRef.current || file;
    if (targetFile) {
      void runVisionDescription(targetFile, runIdRef.current);
    }
  };

  const handleConfirmOcrDownload = () => {
    grantModelConsent('tesseract-eng');
    setOcrNeedsConsent(false);
    if (file) {
      void runOcrExtraction(file, runIdRef.current);
    }
  };

  const compiledPrompt = useMemo(() => {
    if (!dna) return '';
    return compileDetailedPrompt({
      dna,
      target,
      detailLevel,
      subject,
      sceneType,
      extractedText: includeVisibleText ? extractedText : '',
      includeHexColors: false,
      cleanBackdrop,
      avoidArtifacts: true,
      includeLighting: true,
      includeComposition: true,
      includePalette: includeColors,
      includeMedium: true,
    });
  }, [
    dna,
    target,
    detailLevel,
    subject,
    sceneType,
    includeVisibleText,
    extractedText,
    includeColors,
    cleanBackdrop,
  ]);

  const displayedPrompt = manualPromptEdit ?? compiledPrompt;

  const handleCopyPrompt = async () => {
    if (!displayedPrompt) return;
    await navigator.clipboard.writeText(displayedPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1">
        <ToolPageShell
          currentPath="/tools/image-to-prompt"
          category="image"
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Image Tools', href: '/#tools' },
            { label: 'Image to Prompt' },
          ]}
          siblingTitle="More image tools"
          siblings={RELATED_IMAGE_TOOLS}
          quickSummaryTitle="Turn any picture into a ready-to-use prompt"
          quickSummaryBody="Upload a photo, artwork, or screenshot, pick the app you want to use it in, and copy a clear prompt you can paste right away."
          specsHeading="Image to Prompt at a glance"
          specs={[
            { label: 'Works with', value: 'ChatGPT, Gemini, and Midjourney' },
            { label: 'Quick paste', value: 'Drop a file or press Ctrl+V anywhere on the page' },
            { label: 'Privacy', value: 'Runs right on your device without uploading files', highlight: true },
          ]}
          faqs={[
            {
              question: 'Can I edit the prompt before copying it?',
              answer: 'Yes. You can tweak your focus note on the left or edit the finished prompt directly on the right.',
            },
            {
              question: 'Can I paste a screenshot straight from my clipboard?',
              answer: 'Yes! Press Ctrl+V anywhere on this page and Squeeze will start creating your prompt automatically.',
            },
          ]}
        >
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-3 pb-8 space-y-6">
            <header className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-primary">
                <span className="w-4 h-px bg-primary" />
                <span>Image Tools</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                Image to Prompt
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed">
                Drop any picture or artwork to get a clear, ready-to-paste prompt for ChatGPT, Gemini, or Midjourney.
              </p>
            </header>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,image/svg+xml,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) processLoadedFile(picked);
                e.target.value = '';
              }}
              className="hidden"
            />

            {!file ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isDragging) setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  const picked = e.dataTransfer.files?.[0];
                  if (picked) {
                    processLoadedFile(picked);
                  }
                }}
                className={`studio-tray transition-all duration-200 ${
                  isDragging ? 'ring-2 ring-primary/60 scale-[1.004]' : ''
                }`}
              >
                <div className="studio-card p-8 sm:p-12 text-center space-y-5">
                  <div className="w-12 h-12 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center mx-auto text-primary">
                    <Sparkles className="w-6 h-6" />
                  </div>

                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h2 className="text-xl font-bold text-ink">
                      Drop an image to get its prompt
                    </h2>
                    <p className="text-[13px] text-ink-muted">
                      JPG, PNG, WebP, or iPhone HEIC · Paste any screenshot with{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-surface border border-edge font-mono text-[11px] text-ink">
                        Ctrl+V
                      </kbd>
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98]"
                    >
                      <span>Choose Image</span>
                      <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-5 items-start">
                {/* 1. Input Column */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="studio-tray">
                    <div className="studio-card p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-ink truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => inputRef.current?.click()}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-edge text-[11px] font-semibold text-ink hover:border-edge-strong"
                        >
                          <Upload className="w-3 h-3 text-primary" />
                          <span>Change</span>
                        </button>
                      </div>

                      {previewUrl && (
                        <div className="rounded-[var(--radius-inner)] bg-surface border border-edge overflow-hidden flex items-center justify-center max-h-72 p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={previewUrl}
                            alt={file.name}
                            className="max-h-64 w-auto object-contain rounded-lg"
                          />
                        </div>
                      )}

                      <div className="space-y-1.5 pt-1">
                        <label
                          htmlFor="subject-input"
                          className="block text-[12px] font-semibold text-ink"
                        >
                          Focus or extra notes
                        </label>
                        <textarea
                          id="subject-input"
                          rows={3}
                          value={subject}
                          onChange={(e) => {
                            setManualPromptEdit(null);
                            setSubject(e.target.value);
                          }}
                          placeholder={
                            isCreating
                              ? 'Reading your image...'
                              : 'Add or adjust what you want emphasized...'
                          }
                          className="w-full p-3 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] text-ink placeholder:text-ink-subtle leading-relaxed focus:outline-none focus:border-primary/60 resize-y"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Settings + 3. Output Column */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="studio-tray">
                    <div className="studio-card p-5 sm:p-6 space-y-5 tab-panel-enter">
                      {/* Simple Settings */}
                      <div className="space-y-3.5 pb-4 border-b border-edge">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <AnimatedTabs
                            ariaLabel="Target app"
                            value={target}
                            size="sm"
                            onChange={(id) => {
                              setManualPromptEdit(null);
                              setTarget(id as PromptGeneratorTarget);
                            }}
                            items={[
                              { id: 'chatgpt', label: 'ChatGPT' },
                              { id: 'gemini', label: 'Gemini' },
                              { id: 'midjourney', label: 'Midjourney' },
                            ]}
                          />

                          <AnimatedTabs
                            ariaLabel="Prompt length"
                            value={detailLevel}
                            size="sm"
                            onChange={(id) => {
                              setManualPromptEdit(null);
                              setDetailLevel(id as PromptDetailLevel);
                            }}
                            items={[
                              { id: 'concise', label: 'Short' },
                              { id: 'balanced', label: 'Balanced' },
                              { id: 'detailed', label: 'Detailed' },
                            ]}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-ink-subtle mr-1">
                            Style:
                          </span>
                          {SCENE_CHIPS.map((sc) => {
                            const active = sceneType === sc.id;
                            return (
                              <button
                                key={sc.id}
                                type="button"
                                onClick={() => {
                                  setManualPromptEdit(null);
                                  setSceneType(sc.id);
                                }}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-surface border border-edge text-ink-muted hover:text-ink'
                                }`}
                              >
                                {sc.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-ink-muted">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={includeColors}
                              onChange={(e) => {
                                setManualPromptEdit(null);
                                setIncludeColors(e.target.checked);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--primary)]"
                            />
                            <span>Match original colors</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={cleanBackdrop}
                              onChange={(e) => {
                                setManualPromptEdit(null);
                                setCleanBackdrop(e.target.checked);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--primary)]"
                            />
                            <span>Simple clean background</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={includeVisibleText}
                              onChange={(e) => handleToggleVisibleText(e.target.checked)}
                              className="w-3.5 h-3.5 accent-[var(--primary)]"
                            />
                            <span>
                              {readingText ? 'Checking text...' : 'Include text in image'}
                            </span>
                          </label>
                        </div>
                      </div>

                      {/* Output State */}
                      {visionReady && !isCreating && (
                        <ModelConsentCard
                          modelId="florence2"
                          state="ready"
                          onAccept={handleConfirmVisionDownload}
                        />
                      )}

                      {(visionConsentState === 'needs-consent' ||
                        visionConsentState === 'declined') && (
                        <ModelConsentCard
                          modelId="florence2"
                          state={visionConsentState}
                          onAccept={handleConfirmVisionDownload}
                          onDecline={() => setVisionConsentState('declined')}
                        />
                      )}

                      {ocrNeedsConsent && (
                        <ModelConsentCard
                          modelId="tesseract-eng"
                          state="needs-consent"
                          onAccept={handleConfirmOcrDownload}
                          onDecline={() => {
                            setOcrNeedsConsent(false);
                            setIncludeVisibleText(false);
                          }}
                        />
                      )}

                      {readingText && typeof ocrProgressPct === 'number' && ocrProgressPct < 100 && (
                        <ModelConsentCard
                          modelId="tesseract-eng"
                          state="downloading"
                          percent={ocrProgressPct}
                          onAccept={handleConfirmOcrDownload}
                        />
                      )}

                      {isCreating ? (
                        <div className="space-y-3">
                          {visionConsentState === 'downloading' &&
                            visionProgress?.phase === 'downloading' && (
                              <ModelConsentCard
                                modelId="florence2"
                                state="downloading"
                                loadedBytes={visionProgress.loadedBytes}
                                totalBytes={visionProgress.totalBytes}
                                percent={visionProgress.percent}
                                onAccept={handleConfirmVisionDownload}
                              />
                            )}
                          <div
                            role="status"
                            aria-live="polite"
                            className="rounded-[var(--radius-inner)] bg-surface border border-edge p-6 sm:p-8 space-y-4"
                          >
                            <div className="flex items-center gap-2.5 text-[14px] font-semibold text-ink">
                              <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                              <span>{statusNotice || 'Creating your prompt...'}</span>
                            </div>
                            <div className="space-y-2.5 pt-1">
                              <div className="h-3.5 w-11/12 rounded-full bg-surface-strong animate-pulse" />
                              <div className="h-3.5 w-full rounded-full bg-surface-strong animate-pulse" />
                              <div className="h-3.5 w-4/5 rounded-full bg-surface-strong animate-pulse" />
                              <div className="h-3.5 w-2/3 rounded-full bg-surface-strong animate-pulse" />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[12px]">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                                <ImageIcon className="w-3.5 h-3.5 text-primary" />
                                <span>Your prompt</span>
                              </span>
                              {manualPromptEdit !== null && (
                                <button
                                  type="button"
                                  onClick={() => setManualPromptEdit(null)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Reset</span>
                                </button>
                              )}
                            </div>

                            <textarea
                              value={displayedPrompt}
                              onChange={(e) => setManualPromptEdit(e.target.value)}
                              rows={11}
                              aria-label="Generated image prompt"
                              className="w-full p-4 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] text-ink leading-relaxed focus:outline-none focus:border-primary/60 resize-y"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <p className="text-[11px] text-ink-subtle">
                              Edit anything above, or copy and paste straight into your AI app.
                            </p>

                            <button
                              type="button"
                              onClick={handleCopyPrompt}
                              className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98] transition-colors"
                            >
                              {copiedPrompt ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span>Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4" />
                                  <span>Copy Prompt</span>
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="studio-card p-4 border-[var(--danger-border)] bg-[var(--danger-soft)] text-[13px] text-ink">
                {error}
              </div>
            )}
          </div>
        </ToolPageShell>
      </main>

      <Footer />
    </div>
  );
}
