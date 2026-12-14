'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  FileScan,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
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
import { describeImageLocally } from '@/lib/prompt/local-vision';
import {
  clearByokConfig,
  describeImageWithByok,
  loadSavedByokConfig,
  saveByokConfig,
  type ByokProvider,
} from '@/lib/prompt/byok-vision';
import { formatBytes } from '@/lib/engine';

const SCENE_CHIPS: { id: SceneTypeHint; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'photo', label: 'Photo' },
  { id: 'product', label: 'Product' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'illustration', label: 'Illustration' },
  { id: 'ui', label: 'UI / Poster' },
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
  const [analyzing, setAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  // Prompt tuning controls
  const [target, setTarget] = useState<PromptGeneratorTarget>('chatgpt');
  const [detailLevel, setDetailLevel] = useState<PromptDetailLevel>('balanced');
  const [subject, setSubject] = useState('');
  const [sceneType, setSceneType] = useState<SceneTypeHint>('auto');
  const [extractedText, setExtractedText] = useState('');
  const [includeHexColors, setIncludeHexColors] = useState(true);
  const [cleanBackdrop, setCleanBackdrop] = useState(false);
  const [avoidArtifacts, setAvoidArtifacts] = useState(true);

  // Interactive DNA toggle switches
  const [includeMedium, setIncludeMedium] = useState(true);
  const [includeComposition, setIncludeComposition] = useState(true);
  const [includeLighting, setIncludeLighting] = useState(true);
  const [includePalette, setIncludePalette] = useState(true);

  // Optional custom user edit override on generated prompt
  const [manualPromptEdit, setManualPromptEdit] = useState<string | null>(null);

  // Optional opt-in OCR state
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);

  // Optional Semantic AI state (On-device WebGPU OR BYOK)
  const [localAiBusy, setLocalAiBusy] = useState(false);
  const [localAiStatus, setLocalAiStatus] = useState('');
  const [localAiPct, setLocalAiPct] = useState(0);
  const [showByok, setShowByok] = useState(false);
  const [byokProvider, setByokProvider] = useState<ByokProvider>(() => loadSavedByokConfig().provider);
  const [byokKey, setByokKey] = useState(() => loadSavedByokConfig().apiKey);
  const [byokBusy, setByokBusy] = useState(false);
  const subjectInputRef = useRef<HTMLInputElement>(null);

  // Copy feedback
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    };
  }, []);

  const processLoadedFile = useCallback(async (picked: File) => {
    setError('');
    setAnalyzing(true);
    setExtractedText('');
    setManualPromptEdit(null);
    setFile(picked);

    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
    }
    const url = URL.createObjectURL(picked);
    activeUrlRef.current = url;
    setPreviewUrl(url);

    try {
      const profile = await analyzeImageFile(picked);
      setDna(profile);
    } catch (err) {
      setDna(null);
      setError(
        err instanceof Error ? err.message : 'Could not analyze that image file.'
      );
    } finally {
      setAnalyzing(false);
    }
  }, []);

  // Pick up any image handed off from ConversionQueue ("Get Prompt")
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

  const compiledPrompt = useMemo(() => {
    if (!dna) return '';
    return compileDetailedPrompt({
      dna,
      target,
      detailLevel,
      subject,
      sceneType,
      extractedText,
      includeHexColors,
      cleanBackdrop,
      avoidArtifacts,
      includeLighting,
      includeComposition,
      includePalette,
      includeMedium,
    });
  }, [
    dna,
    target,
    detailLevel,
    subject,
    sceneType,
    extractedText,
    includeHexColors,
    cleanBackdrop,
    avoidArtifacts,
    includeLighting,
    includeComposition,
    includePalette,
    includeMedium,
  ]);

  const displayedPrompt = manualPromptEdit ?? compiledPrompt;

  const handleReadTextOcr = async () => {
    if (!file || ocrBusy) return;
    setError('');
    setOcrBusy(true);
    setOcrProgress(8);
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (typeof m.progress === 'number') {
            setOcrProgress(Math.max(8, Math.round(m.progress * 100)));
          }
        },
      });
      try {
        const res = await worker.recognize(file);
        const text = res.data.text.trim();
        setExtractedText(text);
        setManualPromptEdit(null);
      } finally {
        await worker.terminate();
      }
    } catch {
      setError('Could not scan visible text cleanly from this image.');
    } finally {
      setOcrBusy(false);
    }
  };

  const handleDescribeLocally = async () => {
    if (!file || localAiBusy) return;
    setError('');
    setLocalAiBusy(true);
    setLocalAiPct(8);
    setLocalAiStatus('Preparing Florence-2 vision model...');
    try {
      const caption = await describeImageLocally(file, (label, pct) => {
        setLocalAiStatus(label);
        if (typeof pct === 'number') setLocalAiPct(pct);
      });
      setSubject(caption);
      setManualPromptEdit(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not run on-device AI vision cleanly in this browser.'
      );
    } finally {
      setLocalAiBusy(false);
      setLocalAiStatus('');
      setLocalAiPct(0);
    }
  };

  const handleDescribeByok = async () => {
    if (!file || byokBusy) return;
    setError('');
    setByokBusy(true);
    try {
      saveByokConfig(byokProvider, byokKey);
      const caption = await describeImageWithByok(file, byokProvider, byokKey);
      setSubject(caption);
      setManualPromptEdit(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not fetch vision description.'
      );
    } finally {
      setByokBusy(false);
    }
  };

  const handleCopyPrompt = async () => {
    if (!displayedPrompt) return;
    await navigator.clipboard.writeText(displayedPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleCopyHex = async (hex: string) => {
    await navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  const handleCopyPaletteLine = async () => {
    if (!dna) return;
    const list = dna.palette.map((s) => `${s.name} (${s.hex})`).join(', ');
    await navigator.clipboard.writeText(list);
    setCopiedHex('palette');
    setTimeout(() => setCopiedHex(null), 1400);
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1">
        <ToolPageShell
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Image Tools', href: '/#tools' },
            { label: 'Image to Detailed Prompt' },
          ]}
          siblingTitle="Related image & study tools"
          siblings={RELATED_IMAGE_TOOLS}
          quickSummaryTitle="Turn any reference image into a copy-ready prompt"
          quickSummaryBody="Squeeze reads your picture's framing, lighting, contrast, color palette (#HEX), texture style, and optional visible text right on your device—then builds tailored prompts for ChatGPT, Midjourney, Gemini, or Flux."
          specsHeading="Image to Prompt at a glance"
          specs={[
            { label: 'What it reads automatically', value: 'Aspect ratio, focal framing, top-5 color swatches, lighting mood, and medium style' },
            { label: 'Supported generators', value: 'ChatGPT / GPT Image, Midjourney (--ar / --no), Gemini / Flux, and JSON' },
            { label: 'Optional text scan', value: 'Click Read Text to copy signs, labels, or typography into your prompt' },
            { label: 'Privacy', value: '100% inside your browser · Nothing uploaded to any AI server', highlight: true },
          ]}
          faqs={[
            {
              question: 'Why does Squeeze ask optionally what the main subject is?',
              answer: 'Because Squeeze never uploads your photo to cloud AI servers, adding a quick 3–6 word subject note (like "leather backpack on desk") lets our prompt compiler combine your exact subject with pixel-accurate lighting, composition, and #HEX colors.',
            },
            {
              question: 'Can I paste a screenshot right from my clipboard?',
              answer: 'Yes! Press Ctrl+V anywhere on this page to read a copied image or screenshot instantly.',
            },
          ]}
        >
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 pb-8 space-y-6">
            <header className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-primary">
                <span className="w-4 h-px bg-primary" />
                <span>Private Prompt Builder · Zero Uploads</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                Image to Detailed Prompt
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed">
                Drop any reference picture, poster, or design. Squeeze reads its lighting, colors, framing, and style to craft a detailed prompt you can paste straight into ChatGPT, Gemini, or Midjourney.
              </p>
            </header>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg,.png,.webp"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                if (picked) processLoadedFile(picked);
                e.target.value = '';
              }}
              className="hidden"
            />

            {!file || !dna ? (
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
                  if (picked && picked.type.startsWith('image/')) {
                    processLoadedFile(picked);
                  }
                }}
                className={`studio-tray transition-all duration-200 ${
                  isDragging ? 'ring-2 ring-primary/60 scale-[1.004]' : ''
                }`}
              >
                <div className="studio-card p-8 sm:p-12 text-center space-y-5">
                  <div className="w-12 h-12 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center mx-auto text-primary">
                    {analyzing ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Sparkles className="w-6 h-6" />
                    )}
                  </div>

                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h2 className="text-xl font-bold text-ink">
                      {analyzing
                        ? 'Reading lighting, palette, and framing...'
                        : 'Drop an image here to build its prompt'}
                    </h2>
                    <p className="text-[13px] text-ink-muted">
                      Supports JPG, PNG, and WebP · Paste any screenshot with{' '}
                      <kbd className="px-1.5 py-0.5 rounded bg-surface border border-edge font-mono text-[11px] text-ink">
                        Ctrl+V
                      </kbd>
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98]"
                    >
                      <span>Choose Reference Image</span>
                      <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </button>

                    <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-subtle">
                      <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                      <span>Analyzed right in your browser · Never sent to external AI servers</span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-5 items-start">
                {/* Left 5 Cols: Image Preview + Visual DNA + Subject Input */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="studio-tray">
                    <div className="studio-card p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-ink truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] font-mono text-ink-muted">
                            {dna.width}×{dna.height} · Ratio {dna.aspectRatioLabel} · {formatBytes(file.size)}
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
                        <div className="rounded-[var(--radius-inner)] bg-surface border border-edge overflow-hidden flex items-center justify-center max-h-64 p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={previewUrl}
                            alt={file.name}
                            className="max-h-60 w-auto object-contain rounded-lg"
                          />
                        </div>
                      )}

                      {/* Extracted Top-5 Swatch Palette */}
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                            <Palette className="w-3.5 h-3.5 text-primary" />
                            <span>Detected Palette</span>
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyPaletteLine}
                            className="text-[11px] font-semibold text-primary hover:underline"
                          >
                            {copiedHex === 'palette' ? 'Copied all' : 'Copy list'}
                          </button>
                        </div>

                        <div className="grid grid-cols-5 gap-1.5">
                          {dna.palette.map((sw) => (
                            <button
                              key={sw.hex}
                              type="button"
                              onClick={() => handleCopyHex(sw.hex)}
                              title={`${sw.name} (${sw.hex}) — click to copy`}
                              className="group studio-tile p-1.5 text-center hover:border-edge-strong transition-colors"
                            >
                              <div
                                className="w-full h-7 rounded-md border border-black/10 mb-1"
                                style={{ backgroundColor: sw.hex }}
                              />
                              <span className="block font-mono text-[9px] font-semibold text-ink truncate">
                                {copiedHex === sw.hex ? 'Copied' : sw.hex}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Toggleable Visual DNA Chips */}
                      <div className="space-y-2 pt-1">
                        <p className="text-[12px] font-semibold text-ink">
                          Visual traits included (click to toggle)
                        </p>
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {[
                            {
                              label: dna.lightingProfile.replace('-', ' ') + ' light',
                              active: includeLighting,
                              toggle: () => {
                                setManualPromptEdit(null);
                                setIncludeLighting((v) => !v);
                              },
                            },
                            {
                              label: dna.compositionLabel,
                              active: includeComposition,
                              toggle: () => {
                                setManualPromptEdit(null);
                                setIncludeComposition((v) => !v);
                              },
                            },
                            {
                              label: `${dna.overallTemperature} colors`,
                              active: includePalette,
                              toggle: () => {
                                setManualPromptEdit(null);
                                setIncludePalette((v) => !v);
                              },
                            },
                            {
                              label: dna.mediumGuess.replace('-', ' '),
                              active: includeMedium,
                              toggle: () => {
                                setManualPromptEdit(null);
                                setIncludeMedium((v) => !v);
                              },
                            },
                          ].map((chip) => (
                            <button
                              key={chip.label}
                              type="button"
                              onClick={chip.toggle}
                              className={`px-2.5 py-1 rounded-full font-semibold capitalize transition-colors ${
                                chip.active
                                  ? 'bg-accent-soft border border-accent-border text-accent'
                                  : 'bg-surface border border-edge text-ink-subtle line-through'
                              }`}
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subject Note & Opt-in Text Reader */}
                  <div className="studio-tray">
                    <div className="studio-card p-5 space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="subject-input"
                          className="block text-[12px] font-semibold text-ink"
                        >
                          What is the main subject?{' '}
                          <span className="text-ink-subtle font-normal">(optional boost)</span>
                        </label>
                        <input
                          ref={subjectInputRef}
                          id="subject-input"
                          type="text"
                          value={subject}
                          onChange={(e) => {
                            setManualPromptEdit(null);
                            setSubject(e.target.value);
                          }}
                          placeholder="Auto-filled by Florence-2 AI or type your own..."
                          className="w-full h-10 px-3.5 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] text-ink placeholder:text-ink-subtle focus:outline-none focus:border-primary/60"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[12px] font-semibold text-ink">
                          Scene style preset
                        </span>
                        <div className="flex flex-wrap gap-1.5">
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
                      </div>

                      {/* Optional Visible Text Scan & Opt-in AI Vision Assist */}
                      <div className="pt-2 border-t border-edge space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-ink">
                            Optional AI subject &amp; text tools
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleReadTextOcr}
                              disabled={ocrBusy}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-strong border border-edge text-[11px] font-semibold text-ink hover:border-primary/50"
                            >
                              {ocrBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin text-primary" />
                              ) : (
                                <FileScan className="w-3 h-3 text-primary" />
                              )}
                              <span>
                                {ocrBusy
                                  ? `OCR (${ocrProgress}%)`
                                  : 'Scan Text'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={handleDescribeLocally}
                              disabled={localAiBusy}
                              title="Downloads ~120MB model once to your browser cache — zero uploads"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-soft border border-primary-border text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                            >
                              {localAiBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Cpu className="w-3 h-3" />
                              )}
                              <span>
                                {localAiBusy ? 'Running AI...' : 'Auto-Describe (Local)'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {localAiStatus && (
                          <p className="text-[11px] text-primary font-medium">
                            {localAiStatus}
                          </p>
                        )}

                        {extractedText && (
                          <input
                            type="text"
                            aria-label="Detected visible text"
                            value={extractedText}
                            onChange={(e) => {
                              setManualPromptEdit(null);
                              setExtractedText(e.target.value);
                            }}
                            className="w-full h-9 px-3 rounded-lg bg-surface border border-edge text-[12px] font-mono text-ink"
                          />
                        )}

                        {/* Collapsible BYOK Own-API-Key Option */}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setShowByok((s) => !s)}
                            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted hover:text-ink"
                          >
                            <KeyRound className="w-3 h-3 text-primary" />
                            <span>Use own Gemini / OpenAI key (optional)</span>
                            <ChevronDown
                              className={`w-3 h-3 transition-transform duration-200 ${
                                showByok ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {showByok && (
                            <div className="mt-2.5 studio-tile p-3 space-y-2.5 tab-panel-enter">
                              <div className="flex items-center gap-2 text-[11px]">
                                <select
                                  aria-label="Vision API provider"
                                  value={byokProvider}
                                  onChange={(e) => {
                                    const p = e.target.value as ByokProvider;
                                    setByokProvider(p);
                                    saveByokConfig(p, byokKey);
                                  }}
                                  className="h-8 px-2 rounded-lg bg-surface-strong border border-edge text-ink font-semibold"
                                >
                                  <option value="gemini">Google Gemini</option>
                                  <option value="openai">OpenAI GPT-4o mini</option>
                                </select>
                                <input
                                  type="password"
                                  value={byokKey}
                                  onChange={(e) => {
                                    setByokKey(e.target.value);
                                    saveByokConfig(byokProvider, e.target.value);
                                  }}
                                  placeholder="Paste your API key..."
                                  aria-label="Your own API key"
                                  className="flex-1 h-8 px-2.5 rounded-lg bg-surface-strong border border-edge text-ink font-mono text-[11px]"
                                />
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setByokKey('');
                                    clearByokConfig();
                                  }}
                                  className="text-[10px] text-ink-subtle hover:text-ink"
                                >
                                  Forget key
                                </button>
                                <button
                                  type="button"
                                  onClick={handleDescribeByok}
                                  disabled={byokBusy || !byokKey.trim()}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold disabled:opacity-50"
                                >
                                  {byokBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                                  <span>{byokBusy ? 'Describing...' : 'Describe with Key'}</span>
                                </button>
                              </div>
                              <p className="text-[10px] text-ink-subtle">
                                Stored only in this browser tab (`sessionStorage`) and sent directly to your chosen provider.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 7 Cols: Honest AI Reading Step -> Multi-Target Prompt Compiler */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="studio-tray">
                    {subject.trim().length === 0 && manualPromptEdit === null ? (
                      <div className="studio-card p-6 sm:p-8 space-y-6 tab-panel-enter">
                        <div className="space-y-2">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-[11px] font-semibold">
                            <Sparkles className="w-3 h-3" />
                            <span>Colors, lighting &amp; framing extracted locally</span>
                          </div>
                          <h2 className="text-xl font-bold text-ink tracking-tight">
                            Next: Read what&apos;s inside the image
                          </h2>
                          <p className="text-[13px] text-ink-muted leading-relaxed">
                            Pixel math alone sees colors (<span className="text-ink font-medium">{dna.palette.slice(0, 3).map((p) => p.name).join(', ')}</span>) and lighting (<span className="text-ink font-medium">{dna.lightingDescription}</span>), but cannot identify characters, poses, or art medium accurately without AI vision.
                          </p>
                        </div>

                        <div className="studio-tile p-4 space-y-2 text-[12px]">
                          <p className="font-semibold text-ink">Verified visual traits ready to combine:</p>
                          <ul className="space-y-1 text-ink-muted">
                            <li>
                              • <strong className="text-ink">Aspect &amp; Framing:</strong> {dna.aspectRatioLabel} ({dna.orientationLabel}, {dna.focalHint})
                            </li>
                            <li>
                              • <strong className="text-ink">Lighting Read:</strong> {dna.lightingDescription}
                            </li>
                            <li>
                              • <strong className="text-ink">Key Colors:</strong>{' '}
                              {dna.palette.map((p) => `${p.name} (${p.hex})`).join(', ')}
                            </li>
                          </ul>
                        </div>

                        {localAiBusy && (
                          <div className="studio-tile p-4 space-y-2">
                            <div className="flex items-center justify-between text-[12px]">
                              <span className="font-semibold text-primary">{localAiStatus}</span>
                              <span className="font-mono text-ink">{localAiPct}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-surface-strong overflow-hidden">
                              <div
                                className="h-full bg-primary transition-all duration-200"
                                style={{ width: `${localAiPct}%` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={handleDescribeLocally}
                            disabled={localAiBusy}
                            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-md active:scale-[0.98] transition-colors disabled:opacity-60"
                          >
                            {localAiBusy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Cpu className="w-4 h-4" />
                            )}
                            <span>
                              {localAiBusy
                                ? 'Reading scene with Florence-2...'
                                : 'Read Image with Free Local AI (Florence-2)'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowByok(true)}
                            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-primary" />
                            <span>Use own Gemini / OpenAI key</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => subjectInputRef.current?.focus()}
                            className="text-[12px] font-semibold text-ink-muted hover:text-ink underline underline-offset-4 px-1"
                          >
                            Or type subject manually
                          </button>
                        </div>

                        <p className="text-[11px] text-ink-subtle">
                          Free Local AI downloads Florence-2 (~250 MB) once into your browser cache and runs privately on your device with $0 upload or API cost.
                        </p>
                      </div>
                    ) : (
                      <div className="studio-card p-5 sm:p-6 space-y-5 tab-panel-enter">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-edge">
                          <AnimatedTabs
                            ariaLabel="Target AI generator"
                            value={target}
                            size="sm"
                            onChange={(id) => {
                              setManualPromptEdit(null);
                              setTarget(id as PromptGeneratorTarget);
                            }}
                            items={[
                              { id: 'chatgpt', label: 'ChatGPT' },
                              { id: 'midjourney', label: 'Midjourney' },
                              { id: 'gemini', label: 'Gemini / Flux' },
                              { id: 'json', label: 'JSON' },
                            ]}
                          />

                          <AnimatedTabs
                            ariaLabel="Prompt detail depth"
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

                        {/* Constraints Row */}
                        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-ink-muted">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={includeHexColors}
                              onChange={(e) => {
                                setManualPromptEdit(null);
                                setIncludeHexColors(e.target.checked);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--primary)]"
                            />
                            <span>Include exact #HEX codes</span>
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
                            <span>Keep background clean</span>
                          </label>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={avoidArtifacts}
                              onChange={(e) => {
                                setManualPromptEdit(null);
                                setAvoidArtifacts(e.target.checked);
                              }}
                              className="w-3.5 h-3.5 accent-[var(--primary)]"
                            />
                            <span>Exclude watermarks &amp; blur</span>
                          </label>
                        </div>

                        {/* Editable Prompt Output Area */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                              <ImageIcon className="w-3.5 h-3.5 text-primary" />
                              <span>Ready-to-paste prompt</span>
                            </span>
                            {manualPromptEdit !== null && (
                              <button
                                type="button"
                                onClick={() => setManualPromptEdit(null)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Reset to auto prompt</span>
                              </button>
                            )}
                          </div>

                          <textarea
                            value={displayedPrompt}
                            onChange={(e) => setManualPromptEdit(e.target.value)}
                            rows={12}
                            aria-label="Generated image prompt"
                            className={`w-full p-4 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] text-ink leading-relaxed focus:outline-none focus:border-primary/60 resize-y ${
                              target === 'json' ? 'font-mono text-[12px]' : ''
                            }`}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <p className="text-[11px] text-ink-subtle">
                            You can tweak any line above before copying into ChatGPT or Gemini.
                          </p>

                          <button
                            type="button"
                            onClick={handleCopyPrompt}
                            className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98] transition-colors"
                          >
                            {copiedPrompt ? (
                              <>
                                <Check className="w-4 h-4" />
                                <span>Copied Prompt!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                <span>Copy Prompt</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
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
