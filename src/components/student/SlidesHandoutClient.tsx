'use client';

import React, { useEffect, useRef, useState } from 'react';
import { LayoutGrid, Loader2 } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { PdfDropZone } from '@/components/pdf/PdfDropZone';
import { PdfResultBanner } from '@/components/pdf/PdfResultBanner';
import { StudentToolLayout } from '@/components/student/StudentToolLayout';
import {
  PdfPasswordPrompt,
  PdfPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { inspectAndPreparePdf } from '@/lib/pdf/load-checked-pdf';
import {
  createSlideHandoutPdf,
  type SlideLayoutPreset,
} from '@/lib/pdf/pdf-impose';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

export function SlidesHandoutClient() {
  const [file, setFile] = useState<File | null>(null);
  const [slideCount, setSlideCount] = useState(0);
  const [notices, setNotices] = useState<PdfPreflightNoticesState>({});
  const [lockedPdf, setLockedPdf] = useState<{
    fileName: string;
    bytes: Uint8Array;
    hasDigitalSignatures: boolean;
  } | null>(null);
  const [preset, setPreset] = useState<SlideLayoutPreset>('4-up');
  const [includeBorders, setIncludeBorders] = useState(true);
  const [includeNoteLines, setIncludeNoteLines] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    name: string;
    bytes: number;
    handoutPages: number;
  } | null>(null);

  const outUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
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

  const handleSelectFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    clearResult();
    setError('');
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
      setFile(outcome.file);
      setSlideCount(outcome.pageCount);
      setNotices(outcome.notices);
    } catch {
      setError("Could not read those slides — the PDF may be damaged.");
      setFile(null);
    }
  };

  const handleBuildHandout = async () => {
    if (!file || busy) return;
    clearResult();
    setError('');
    setBusy(true);
    try {
      const src = new Uint8Array(await file.arrayBuffer());
      const out = await createSlideHandoutPdf(src, {
        preset,
        includeBorders,
        includeNoteLines: preset === '2-up' && includeNoteLines,
      });

      const blob = new Blob([new Uint8Array(out.bytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      outUrlRef.current = url;
      const base = file.name.replace(/\.pdf$/i, '') || 'lecture-slides';
      setResult({
        url,
        name: `${base}-${preset}-handout.pdf`,
        bytes: out.bytes.byteLength,
        handoutPages: out.handoutPages,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build slide handout.');
    } finally {
      setBusy(false);
    }
  };

  const perSheet = preset === '2-up' ? 2 : preset === '4-up' ? 4 : 6;
  const estPages = Math.ceil(Math.max(1, slideCount) / perSheet);
  const savedPct =
    slideCount > 0 ? Math.max(0, Math.round(((slideCount - estPages) / slideCount) * 100)) : 0;

  useWorkspaceHandoff('pdf', (files) => handleSelectFile(files));

  return (
    <StudentToolLayout
      currentPath="/student/slides-handout"
      title="Slide Handout Maker"
      subtitle="Fit 2, 4, or 6 lecture slides onto one clean A4 page to cut printing paper by up to 83%—with optional lined note margins."
      quickSummaryTitle="Print week-long slide decks cleanly in fewer pages"
      quickSummaryBody="Pick 4-up or 6-up grids for compact review sheets, or 2-up with ruled note-taking lines next to each slide so you can write during class."
      specsHeading="Slide Handout Maker at a glance"
      specs={[
        { label: 'Layouts', value: '2 slides + note lines (Portrait A4), 4-up (Landscape A4), 6-up (Landscape A4)' },
        { label: 'Paper saved', value: 'Up to 75–83% fewer printed sheets', highlight: true },
        { label: 'Where it runs', value: '100% inside your browser · Never uploaded' },
      ]}
      faqs={[
        {
          question: 'Will tiny equations stay sharp when shrunk onto a 4-up sheet?',
          answer: 'Yes! Slides are embedded cleanly as crisp PDF pages rather than blurry screenshots.',
        },
        {
          question: 'How do I get lined space beside slides for taking notes?',
          answer: 'Pick the 2 Slides preset and check "Add ruled note lines beside each slide".',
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
              setFile(unlockedFile);
              setNotices(unlockNotices);
              const prep = await inspectAndPreparePdf(unlockedFile);
              if (prep.status === 'ready') setSlideCount(prep.pageCount);
            }}
            onCancel={() => {
              setLockedPdf(null);
              setError('');
            }}
          />
        ) : !file ? (
          <PdfDropZone
            onFilesSelected={handleSelectFile}
            title="Drop your lecture slide PDF here"
            subtitle="Works smoothly with exported PowerPoint, Keynote, or Google Slides PDFs."
          />
        ) : (
          <div className="studio-tray">
            <div className="studio-card p-6 space-y-5">
              <PdfPreflightNotices notices={notices} />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-edge">
                <div>
                  <p className="text-[14px] font-bold text-ink truncate max-w-md">{file.name}</p>
                  <p className="text-[12px] text-ink-muted">
                    {slideCount} slides → <strong className="text-accent">{estPages} sheets</strong>{' '}
                    ({savedPct}% less paper)
                  </p>
                </div>

                <AnimatedTabs
                  ariaLabel="Slides per page"
                  value={preset}
                  size="sm"
                  onChange={(id) => {
                    clearResult();
                    setPreset(id as SlideLayoutPreset);
                  }}
                  items={[
                    { id: '2-up', label: '2 Slides' },
                    { id: '4-up', label: '4 Slides (Best)' },
                    { id: '6-up', label: '6 Slides' },
                  ]}
                />
              </div>

              <div className="space-y-2.5 text-[13px] text-ink-muted">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBorders}
                    onChange={(e) => {
                      clearResult();
                      setIncludeBorders(e.target.checked);
                    }}
                    className="w-4 h-4 accent-[var(--primary)]"
                  />
                  <span>Draw thin border frame around each slide</span>
                </label>

                {preset === '2-up' && (
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeNoteLines}
                      onChange={(e) => {
                        clearResult();
                        setIncludeNoteLines(e.target.checked);
                      }}
                      className="w-4 h-4 accent-[var(--primary)]"
                    />
                    <span>Add ruled note-taking lines beside each slide</span>
                  </label>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    clearResult();
                    setFile(null);
                  }}
                  className="text-[12px] font-semibold text-ink-muted hover:text-ink"
                >
                  Choose another slide deck
                </button>

                <button
                  type="button"
                  onClick={handleBuildHandout}
                  disabled={busy}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98]"
                >
                  {busy ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Building handout...</span>
                    </>
                  ) : (
                    <>
                      <LayoutGrid className="w-4 h-4" />
                      <span>Make Printable Handout</span>
                    </>
                  )}
                </button>
              </div>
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
            pageCount={result.handoutPages}
            note={`Combined ${slideCount} lecture slides onto ${result.handoutPages} clean printable sheets.`}
            onReset={() => {
              clearResult();
              setFile(null);
            }}
          />
        )}
      </div>
    </StudentToolLayout>
  );
}
