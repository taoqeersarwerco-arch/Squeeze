'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Highlighter,
  Loader2,
  PenTool,
  Redo2,
  Save,
  Signature,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { PdfWorkspaceLayout } from '@/components/pdf/PdfWorkspaceLayout';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import { renderPdfPagesToBlobs } from '@/lib/pdf/pdf-render';
import { commitPdfAnnotations, type PdfAnnotation } from '@/lib/pdf/pdf-edit';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';
import { useBeforeUnloadGuard } from '@/lib/hooks/useBeforeUnloadGuard';

type EditTool = 'text' | 'highlight' | 'whiteout' | 'ink' | 'signature';

interface RenderedEditorPage {
  pageNumber: number;
  url: string;
  width: number;
  height: number;
}

let nextAnnSeq = 0;

export function EditPdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<RenderedEditorPage[]>([]);
  const [notices, setNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdf, setLockedPdf] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [loadingPages, setLoadingPages] = useState(false);
  const [tool, setTool] = useState<EditTool>('text');
  const [inkColor, setInkColor] = useState('#181A20');
  const [highlightColor, setHighlightColor] = useState('#FACC15');
  const [textSize, setTextSize] = useState(14);
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);
  const [redoStack, setRedoStack] = useState<PdfAnnotation[]>([]);
  const [zoomPct, setZoomPct] = useState(100);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [rememberSig, setRememberSig] = useState(false);
  const [sigTab, setSigTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('');
  const [showSigModal, setShowSigModal] = useState(false);

  // Interactive draft states
  const [pendingTextPt, setPendingTextPt] = useState<{ xPct: number; yPct: number } | null>(null);
  const [draftText, setDraftText] = useState('');
  const [dragBox, setDragBox] = useState<{
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);
  const [inkPoints, setInkPoints] = useState<{ xPct: number; yPct: number }[] | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    name: string;
    bytes: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const sigDrawingRef = useRef(false);
  const pageUrlsRef = useRef<string[]>([]);
  const outUrlRef = useRef<string | null>(null);

  useBeforeUnloadGuard(annotations.length > 0 && !result);

  useEffect(() => {
    try {
      const savedSig = localStorage.getItem('squeeze-saved-signature');
      if (savedSig && savedSig.startsWith('data:image/')) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSignatureDataUrl(savedSig);
        setRememberSig(true);
      }
    } catch {}
    return () => {
      pageUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
    };
  }, []);

  const clearRenderedPages = () => {
    pageUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    pageUrlsRef.current = [];
    setPages([]);
  };

  const clearResult = () => {
    if (outUrlRef.current) {
      URL.revokeObjectURL(outUrlRef.current);
      outUrlRef.current = null;
    }
    setResult(null);
  };

  const loadEditorPdf = async (
    targetFile: File,
    prepNotices: PdfPreflightNoticesState
  ) => {
    setFile(targetFile);
    setNotices(prepNotices);
    setLoadingPages(true);
    try {
      const bytes = new Uint8Array(await targetFile.arrayBuffer());
      const rendered = await renderPdfPagesToBlobs(bytes, 'png', {
        scale: 1.5,
      });
      const list: RenderedEditorPage[] = rendered.map((r) => {
        const url = URL.createObjectURL(r.blob);
        pageUrlsRef.current.push(url);
        return {
          pageNumber: r.pageNumber,
          url,
          width: r.width,
          height: r.height,
        };
      });
      setPages(list);
    } finally {
      setLoadingPages(false);
    }
  };

  const handleSelectFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    clearResult();
    clearRenderedPages();
    setAnnotations([]);
    setPendingTextPt(null);
    setError('');
    setPageIdx(0);
    setLockedPdf(null);
    setNotices({});

    try {
      const outcome = await inspectAndPreparePdf(picked);
      if (outcome.status === 'corrupt') {
        setError(outcome.reason);
        setFile(null);
        return;
      }
      if (outcome.status === 'needs-password') {
        setFile(null);
        setLockedPdf({
          fileName: outcome.fileName,
          bytes: outcome.encryptedBytes,
          hasDigitalSignatures: outcome.hasDigitalSignatures,
        });
        return;
      }
      await loadEditorPdf(outcome.file, outcome.notices);
    } catch {
      setError("Could not open that PDF for editing — it may be damaged.");
      setFile(null);
      setLoadingPages(false);
    }
  };

  const getRelativePct = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { xPct: 0, yPct: 0 };
    const rect = el.getBoundingClientRect();
    const xPct = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const yPct = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)));
    return { xPct, yPct };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const { xPct, yPct } = getRelativePct(e.clientX, e.clientY);

    if (tool === 'text') {
      setPendingTextPt({ xPct, yPct });
      setDraftText('');
      return;
    }

    if (tool === 'signature') {
      if (!signatureDataUrl) {
        setShowSigModal(true);
        return;
      }
      pushAnnotation({
        id: `ann-${++nextAnnSeq}`,
        type: 'signature',
        pageIndex: pageIdx,
        xPct: Math.max(0, xPct - 0.1),
        yPct: Math.max(0, yPct - 0.04),
        widthPct: 0.22,
        heightPct: 0.08,
        pngDataUrl: signatureDataUrl,
      });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'highlight' || tool === 'whiteout') {
      setDragBox({ startX: xPct, startY: yPct, currX: xPct, currY: yPct });
      return;
    }

    if (tool === 'ink') {
      setInkPoints([{ xPct, yPct }]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragBox && !inkPoints) return;
    const { xPct, yPct } = getRelativePct(e.clientX, e.clientY);

    if (dragBox) {
      setDragBox((prev) => (prev ? { ...prev, currX: xPct, currY: yPct } : null));
    } else if (inkPoints) {
      setInkPoints((prev) => (prev ? [...prev, { xPct, yPct }] : null));
    }
  };

  const handlePointerUp = () => {
    if (dragBox) {
      const xPct = Math.min(dragBox.startX, dragBox.currX);
      const yPct = Math.min(dragBox.startY, dragBox.currY);
      const widthPct = Math.abs(dragBox.currX - dragBox.startX);
      const heightPct = Math.abs(dragBox.currY - dragBox.startY);
      if (widthPct > 0.01 && heightPct > 0.01) {
        pushAnnotation({
          id: `ann-${++nextAnnSeq}`,
          type: tool === 'whiteout' ? 'whiteout' : 'highlight',
          pageIndex: pageIdx,
          xPct,
          yPct,
          widthPct,
          heightPct,
          colorHex: tool === 'whiteout' ? '#FFFFFF' : highlightColor,
        });
      }
      setDragBox(null);
    }

    if (inkPoints) {
      if (inkPoints.length >= 2) {
        pushAnnotation({
          id: `ann-${++nextAnnSeq}`,
          type: 'ink',
          pageIndex: pageIdx,
          points: inkPoints,
          colorHex: inkColor,
          strokeWidth: 2,
        });
      }
      setInkPoints(null);
    }
  };

  const commitDraftText = () => {
    if (!pendingTextPt || !draftText.trim()) {
      setPendingTextPt(null);
      return;
    }
    pushAnnotation({
      id: `ann-${++nextAnnSeq}`,
      type: 'text',
      pageIndex: pageIdx,
      xPct: pendingTextPt.xPct,
      yPct: pendingTextPt.yPct,
      text: draftText.trim(),
      fontSize: textSize,
      colorHex: inkColor,
    });
    setPendingTextPt(null);
    setDraftText('');
  };

  const pushAnnotation = (ann: PdfAnnotation) => {
    clearResult();
    setRedoStack([]);
    setAnnotations((prev) => [...prev, ann]);
  };

  const handleUndo = React.useCallback(() => {
    setAnnotations((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const handleRedo = React.useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const item = prev[prev.length - 1];
      setAnnotations((a) => [...a, item]);
      return prev.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!file) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [file, handleUndo, handleRedo]);

  const handleSavePdf = async () => {
    if (!file || busy) return;
    clearResult();
    setError('');
    setBusy(true);
    try {
      const src = new Uint8Array(await file.arrayBuffer());
      const outBytes = await commitPdfAnnotations(src, annotations);
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;
      const base = file.name.replace(/\.pdf$/i, '') || 'document';
      setResult({
        url,
        name: `${base}-edited.pdf`,
        bytes: outBytes.byteLength,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save edited PDF.');
    } finally {
      setBusy(false);
    }
  };

  // Signature pad helpers
  const startSigStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = '#181A20';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height
    );
    sigDrawingRef.current = true;
  };

  const moveSigStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current) return;
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(
      ((e.clientX - rect.left) / rect.width) * canvas.width,
      ((e.clientY - rect.top) / rect.height) * canvas.height
    );
    ctx.stroke();
  };

  const endSigStroke = () => {
    sigDrawingRef.current = false;
  };

  const persistSignatureChoice = (dataUrl: string) => {
    setSignatureDataUrl(dataUrl);
    try {
      if (rememberSig) {
        localStorage.setItem('squeeze-saved-signature', dataUrl);
      } else {
        localStorage.removeItem('squeeze-saved-signature');
      }
    } catch {}
    setShowSigModal(false);
    setTool('signature');
  };

  const saveSignature = () => {
    if (sigTab === 'type') {
      const cleaned = typedSig.trim();
      if (!cleaned) return;
      const tmp = document.createElement('canvas');
      tmp.width = 440;
      tmp.height = 160;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.clearRect(0, 0, tmp.width, tmp.height);
        tctx.fillStyle = '#181A20';
        tctx.font = 'italic 54px Georgia, "Times New Roman", serif';
        tctx.textAlign = 'center';
        tctx.textBaseline = 'middle';
        tctx.fillText(cleaned, tmp.width / 2, tmp.height / 2);
        persistSignatureChoice(tmp.toDataURL('image/png'));
      }
      return;
    }
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    persistSignatureChoice(canvas.toDataURL('image/png'));
  };

  const handleUploadSigFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        persistSignatureChoice(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearSavedSignature = () => {
    setSignatureDataUrl(null);
    setRememberSig(false);
    try {
      localStorage.removeItem('squeeze-saved-signature');
    } catch {}
  };

  const clearSignatureCanvas = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const currentPage = pages[pageIdx];
  const currentAnnotations = annotations.filter((a) => a.pageIndex === pageIdx);

  useWorkspaceHandoff('pdf', (files) => handleSelectFile(files));

  return (
    <PdfWorkspaceLayout
      currentPath="/pdf/edit"
      title="Edit & Sign PDF"
      subtitle="Fill out forms, type answers, highlight textbook lines, cover mistakes with whiteout, or draw your signature—right in your browser."
      quickSummaryTitle="Fill forms & sign PDFs without printing"
      quickSummaryBody="Click any spot on a page to type text or stamp a drawn signature, drag across lines to highlight or whiteout, and download a clean updated PDF on your device."
      specsHeading="Edit & Sign PDF at a glance"
      specs={[
        { label: 'Tools included', value: 'Add Text, Highlight, Whiteout Cover, Freehand Pen, E-Signature' },
        { label: 'Where it runs', value: '100% inside your browser · Never uploaded', highlight: true },
        { label: 'Output', value: 'Clean PDF with edits baked into every page' },
      ]}
      faqs={[
        {
          question: 'How do I place my signature?',
          answer: 'Click Sign, draw your signature once on the pad, then click anywhere on the page to stamp it cleanly.',
        },
        {
          question: 'Can I undo an edit if I misclick?',
          answer: 'Yes—click Undo anytime to step backward one edit at a time.',
        },
      ]}
    >
      <div className="space-y-5">
        {lockedPdf ? (
          <PdfPasswordPrompt
            fileName={lockedPdf.fileName}
            encryptedBytes={lockedPdf.bytes}
            hasDigitalSignatures={lockedPdf.hasDigitalSignatures}
            onUnlocked={async (unlockedFile, unlockNotices) => {
              setLockedPdf(null);
              await loadEditorPdf(unlockedFile, unlockNotices);
            }}
            onCancel={() => {
              setLockedPdf(null);
              setError('');
            }}
          />
        ) : !file ? (
          <PdfDropZone
            onFilesSelected={handleSelectFile}
            title="Drop your PDF here to type, highlight, or sign"
            subtitle="Great for permission slips, worksheets, lab handouts, and forms."
          />
        ) : (
          <div className="studio-tray">
            <div className="studio-card p-4 sm:p-6 space-y-5">
              <PdfPreflightNotices notices={notices} />
              {/* Top Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-edge">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'text' as const, label: 'Type Text', icon: Type },
                    { id: 'highlight' as const, label: 'Highlight', icon: Highlighter },
                    { id: 'whiteout' as const, label: 'Whiteout', icon: Eraser },
                    { id: 'ink' as const, label: 'Draw', icon: PenTool },
                    { id: 'signature' as const, label: 'Sign', icon: Signature },
                  ].map(({ id, label, icon: Icon }) => {
                    const active = tool === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setTool(id);
                          setPendingTextPt(null);
                          if (id === 'signature' && !signatureDataUrl) {
                            setShowSigModal(true);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors active:scale-[0.98] ${
                          active
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'bg-surface hover:bg-surface-strong border border-edge text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(tool === 'text' || tool === 'ink') && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-edge">
                      {['#181A20', '#1D4ED8', '#B91C1C'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setInkColor(c)}
                          aria-label={`Ink color ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-4 h-4 rounded-full ${
                            inkColor === c ? 'ring-2 ring-primary ring-offset-1' : ''
                          }`}
                        />
                      ))}
                      {tool === 'text' && (
                        <select
                          aria-label="Text size"
                          value={textSize}
                          onChange={(e) => setTextSize(Number(e.target.value))}
                          className="ml-1 bg-transparent text-[11px] font-semibold text-ink focus:outline-none"
                        >
                          <option value={11}>11pt</option>
                          <option value={14}>14pt</option>
                          <option value={18}>18pt</option>
                          <option value={24}>24pt</option>
                        </select>
                      )}
                    </div>
                  )}

                  {tool === 'highlight' && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-edge">
                      {['#FACC15', '#86EFAC', '#FDBA74'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setHighlightColor(c)}
                          aria-label={`Highlight color ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-4 h-4 rounded-full ${
                            highlightColor === c ? 'ring-2 ring-primary ring-offset-1' : ''
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {tool === 'signature' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowSigModal(true)}
                        className="px-3 py-1.5 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink"
                      >
                        {signatureDataUrl ? 'Change signature' : 'Create signature'}
                      </button>
                      {signatureDataUrl && (
                        <button
                          type="button"
                          onClick={clearSavedSignature}
                          className="px-2.5 py-1.5 rounded-full bg-surface border border-edge text-[11px] font-semibold text-ink-subtle hover:text-ink"
                        >
                          Clear saved
                        </button>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-edge text-[11px] font-mono text-ink-muted">
                    <label htmlFor="pdf-zoom-range" className="sr-only">
                      Page zoom percentage
                    </label>
                    <span>Zoom</span>
                    <input
                      id="pdf-zoom-range"
                      type="range"
                      min={100}
                      max={225}
                      step={25}
                      value={zoomPct}
                      onChange={(e) => setZoomPct(Number(e.target.value))}
                      className="w-16 accent-[var(--primary)]"
                    />
                    <span className="text-ink font-semibold">{zoomPct}%</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={annotations.length === 0}
                    title="Undo (Ctrl+Z)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink disabled:opacity-40"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={redoStack.length === 0}
                    title="Redo (Ctrl+Shift+Z)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink disabled:opacity-40"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    <span>Redo</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSavePdf}
                    disabled={busy || loadingPages}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[12px] font-semibold shadow-sm disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{busy ? 'Saving...' : 'Save Edited PDF'}</span>
                  </button>
                </div>
              </div>

              {/* Helper Tip + Page Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-ink-muted">
                <span>
                  {tool === 'text' && 'Click anywhere on the page below to place typed text.'}
                  {tool === 'highlight' && 'Click and drag across words to highlight them.'}
                  {tool === 'whiteout' && 'Click and drag a box to cover old text cleanly.'}
                  {tool === 'ink' && 'Click and drag on the page to draw freehand.'}
                  {tool === 'signature' &&
                    (signatureDataUrl
                      ? 'Click anywhere on the page to stamp your signature.'
                      : 'Draw your signature first, then click the page to place it.')}
                </span>

                {pages.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingTextPt(null);
                        setPageIdx((p) => Math.max(0, p - 1));
                      }}
                      disabled={pageIdx === 0}
                      aria-label="Previous page"
                      className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center disabled:opacity-35"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-mono font-semibold text-ink">
                      Page {pageIdx + 1} / {pages.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingTextPt(null);
                        setPageIdx((p) => Math.min(pages.length - 1, p + 1));
                      }}
                      disabled={pageIdx === pages.length - 1}
                      aria-label="Next page"
                      className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center disabled:opacity-35"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Interactive Page Canvas Stage */}
              {loadingPages || !currentPage ? (
                <div className="studio-tile p-12 text-center text-[13px] text-ink-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Loading interactive page canvas...</span>
                </div>
              ) : (
                <div className="overflow-auto py-2">
                  <div
                    ref={stageRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className={`relative mx-auto bg-white shadow-xl border border-black/15 select-none touch-none ${
                      tool === 'text' ? 'cursor-text' : 'cursor-crosshair'
                    }`}
                    style={{
                      width: `${Math.round((760 * zoomPct) / 100)}px`,
                      minWidth: '100%',
                      aspectRatio: `${currentPage.width} / ${currentPage.height}`,
                    }}
                  >
                    {/* Subtle form alignment snap guides */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-primary/25"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentPage.url}
                      alt={`Page ${currentPage.pageNumber}`}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none"
                    />

                    {/* Existing SVG / HTML Overlay Annotations */}
                    <svg
                      viewBox="0 0 1000 1000"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    >
                      {currentAnnotations.map((ann) => {
                        if (ann.type === 'highlight' || ann.type === 'whiteout') {
                          return (
                            <rect
                              key={ann.id}
                              x={ann.xPct * 1000}
                              y={ann.yPct * 1000}
                              width={ann.widthPct * 1000}
                              height={ann.heightPct * 1000}
                              fill={ann.colorHex}
                              fillOpacity={ann.type === 'whiteout' ? 1 : 0.35}
                            />
                          );
                        }
                        if (ann.type === 'ink' && ann.points.length >= 2) {
                          const d = ann.points
                            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.xPct * 1000} ${pt.yPct * 1000}`)
                            .join(' ');
                          return (
                            <path
                              key={ann.id}
                              d={d}
                              fill="none"
                              stroke={ann.colorHex}
                              strokeWidth={3}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          );
                        }
                        return null;
                      })}

                      {dragBox && (
                        <rect
                          x={Math.min(dragBox.startX, dragBox.currX) * 1000}
                          y={Math.min(dragBox.startY, dragBox.currY) * 1000}
                          width={Math.abs(dragBox.currX - dragBox.startX) * 1000}
                          height={Math.abs(dragBox.currY - dragBox.startY) * 1000}
                          fill={tool === 'whiteout' ? '#FFFFFF' : highlightColor}
                          fillOpacity={tool === 'whiteout' ? 0.92 : 0.35}
                          stroke="#C8791B"
                          strokeWidth={2}
                        />
                      )}

                      {inkPoints && inkPoints.length >= 2 && (
                        <path
                          d={inkPoints
                            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.xPct * 1000} ${pt.yPct * 1000}`)
                            .join(' ')}
                          fill="none"
                          stroke={inkColor}
                          strokeWidth={3}
                          strokeLinecap="round"
                        />
                      )}
                    </svg>

                    {/* Text & Signature Overlay Items */}
                    {currentAnnotations.map((ann) => {
                      if (ann.type === 'text') {
                        return (
                          <div
                            key={ann.id}
                            style={{
                              left: `${ann.xPct * 100}%`,
                              top: `${ann.yPct * 100}%`,
                              color: ann.colorHex,
                              fontSize: `${Math.max(10, ann.fontSize * 0.95)}px`,
                            }}
                            className="absolute pointer-events-none font-sans font-medium leading-tight whitespace-pre-wrap"
                          >
                            {ann.text}
                          </div>
                        );
                      }
                      if (ann.type === 'signature') {
                        return (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={ann.id}
                            src={ann.pngDataUrl}
                            alt="Signature stamp"
                            style={{
                              left: `${ann.xPct * 100}%`,
                              top: `${ann.yPct * 100}%`,
                              width: `${ann.widthPct * 100}%`,
                              height: `${ann.heightPct * 100}%`,
                            }}
                            className="absolute pointer-events-none object-contain"
                          />
                        );
                      }
                      return null;
                    })}

                    {/* Inline Text Box Input when user clicks in Text mode */}
                    {pendingTextPt && (
                      <div
                        style={{
                          left: `${Math.min(72, pendingTextPt.xPct * 100)}%`,
                          top: `${Math.min(82, pendingTextPt.yPct * 100)}%`,
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute z-20 p-2 rounded-xl bg-white shadow-xl border border-[#C8791B] space-y-1.5 min-w-[200px]"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitDraftText();
                            } else if (e.key === 'Escape') {
                              setPendingTextPt(null);
                            }
                          }}
                          placeholder="Type text & press Enter..."
                          className="w-full px-2 py-1 text-[13px] text-[#181A20] border border-black/15 rounded focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setPendingTextPt(null)}
                            className="px-2 py-0.5 rounded text-[#545966]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={commitDraftText}
                            className="px-2.5 py-0.5 rounded bg-[#C8791B] text-white font-semibold"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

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
            pageCount={pages.length}
            onReset={() => {
              clearResult();
              clearRenderedPages();
              setFile(null);
              setAnnotations([]);
            }}
          />
        )}
      </div>

      {/* Signature Creation Modal (Draw / Type / Upload + Opt-in Storage) */}
      {showSigModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--backdrop-scrim)] backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add Signature"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowSigModal(false);
          }}
        >
          <div className="w-full max-w-md studio-tray bg-surface-strong shadow-2xl">
            <div className="studio-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-ink">Create your signature</h2>
                <button
                  type="button"
                  onClick={() => setShowSigModal(false)}
                  aria-label="Close signature pad"
                  className="w-8 h-8 rounded-full bg-surface flex items-center justify-center text-ink-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-1.5 p-1 rounded-full bg-surface border border-edge text-[12px] font-semibold">
                {(['draw', 'type', 'upload'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSigTab(t)}
                    className={`flex-1 py-1.5 rounded-full capitalize transition-colors ${
                      sigTab === t
                        ? 'bg-primary text-primary-foreground'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {t === 'draw' ? 'Draw' : t === 'type' ? 'Type' : 'Upload'}
                  </button>
                ))}
              </div>

              {sigTab === 'draw' && (
                <canvas
                  ref={sigCanvasRef}
                  width={440}
                  height={180}
                  onPointerDown={startSigStroke}
                  onPointerMove={moveSigStroke}
                  onPointerUp={endSigStroke}
                  className="w-full h-44 rounded-[var(--radius-inner)] bg-white border border-black/15 cursor-crosshair touch-none"
                />
              )}

              {sigTab === 'type' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={typedSig}
                    onChange={(e) => setTypedSig(e.target.value)}
                    placeholder="Type your full name..."
                    aria-label="Type signature name"
                    className="w-full h-10 px-3 rounded-[var(--radius-inner)] bg-surface border border-edge text-[14px] text-ink focus:outline-none"
                  />
                  <div className="h-28 rounded-[var(--radius-inner)] bg-white border border-black/15 flex items-center justify-center px-4 overflow-hidden">
                    <span
                      className="text-3xl italic text-[#181A20]"
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                      {typedSig.trim() || 'Signature preview'}
                    </span>
                  </div>
                </div>
              )}

              {sigTab === 'upload' && (
                <label className="flex flex-col items-center justify-center h-36 rounded-[var(--radius-inner)] bg-surface border border-dashed border-edge-strong cursor-pointer text-center p-4 space-y-2 hover:border-primary">
                  <Upload className="w-5 h-5 text-primary" />
                  <span className="text-[12px] font-semibold text-ink">
                    Choose a clear signature PNG or JPG
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadSigFile(f);
                    }}
                    className="sr-only"
                  />
                </label>
              )}

              <label className="inline-flex items-center gap-2 text-[12px] text-ink-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberSig}
                  onChange={(e) => setRememberSig(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[var(--primary)]"
                />
                <span>Remember signature on this device</span>
              </label>

              <div className="flex items-center justify-between gap-2">
                {sigTab === 'draw' ? (
                  <button
                    type="button"
                    onClick={clearSignatureCanvas}
                    className="text-[12px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Clear pad
                  </button>
                ) : (
                  <span />
                )}
                {sigTab !== 'upload' && (
                  <button
                    type="button"
                    onClick={saveSignature}
                    disabled={sigTab === 'type' && !typedSig.trim()}
                    className="px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold disabled:opacity-50"
                  >
                    Use Signature
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </PdfWorkspaceLayout>
  );
}
