'use client';

import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { StudentToolLayout } from '@/components/student/StudentToolLayout';
import { renderMarkdownToSafeHtml } from '@/lib/student/markdown-parser';

const STARTER_NOTES = `# Biology Midterm — Quick Study Sheet

> Everything key from Weeks 1–4 in one printable summary.

## Key Processes
- **Photosynthesis:** Converts light energy into glucose (\`6CO2 + 6H2O -> C6H12O6 + 6O2\`).
- **Cellular Respiration:** Releases ATP inside mitochondria.

## Study Checklist
- [x] Review cell organelle diagram
- [ ] Practice enzyme kinetics problems
- [ ] Memorize ATP yield per stage

## Quick Steps for Lab Writeup
1. State your hypothesis clearly in one sentence.
2. Record control vs. variable readings in your table.
3. Explain outliers before concluding.
`;

export function NotesToPdfClient() {
  const [markdown, setMarkdown] = useState(STARTER_NOTES);
  const [layoutStyle, setLayoutStyle] = useState<'study' | 'compact'>('study');

  const safeHtml = useMemo(() => renderMarkdownToSafeHtml(markdown), [markdown]);

  const handleDownloadMd = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'study-notes.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <StudentToolLayout
      currentPath="/student/markdown-to-pdf"
      title="Notes to PDF"
      subtitle="Type or paste clean Markdown study notes and export a crisp, print-ready PDF handout using your browser's vector print engine."
      quickSummaryTitle="Turn Markdown study sheets into crisp printable PDFs"
      quickSummaryBody="Write headings, bullet points, checklists, and code/formula snippets on the left, preview your clean paper handout on the right, and click Print / Save as PDF."
      specsHeading="Notes to PDF at a glance"
      specs={[
        { label: 'Supported formatting', value: 'Headings (#), Bold (**), Lists, Checklists ([x]), Blockquotes, Code' },
        { label: 'PDF quality', value: 'Crisp selectable text (native browser vector PDF)', highlight: true },
        { label: 'Privacy', value: '100% inside your browser · Nothing uploaded' },
      ]}
      faqs={[
        {
          question: 'How do I save the output as a PDF file?',
          answer: 'Click Print / Save as PDF, then choose "Save as PDF" as the destination printer—only the clean paper sheet will print.',
        },
        {
          question: 'Can I make a compact cheat sheet that fits more on one page?',
          answer: 'Switch to the Compact Cheat Sheet tab above to tighten line spacing and font size cleanly.',
        },
      ]}
    >
      <div className="space-y-4">
        {/* Controls Bar (hidden when printing) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
          <AnimatedTabs
            ariaLabel="Document density preset"
            value={layoutStyle}
            size="sm"
            onChange={(id) => setLayoutStyle(id as 'study' | 'compact')}
            items={[
              { id: 'study', label: 'Clean Study Sheet' },
              { id: 'compact', label: 'Compact Cheat Sheet' },
            ]}
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMd}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save .md</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>

        {/* Editor + Paper Preview Split */}
        <div className="grid lg:grid-cols-2 gap-4 print:block">
          {/* Markdown Input (Hidden in Print) */}
          <div className="print:hidden studio-tray">
            <div className="studio-card p-4 h-full flex flex-col gap-2">
              <label htmlFor="notes-md" className="text-[12px] font-semibold text-ink-muted">
                Write or paste Markdown notes
              </label>
              <textarea
                id="notes-md"
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                rows={18}
                className="w-full flex-1 p-3 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] font-mono text-ink leading-relaxed focus:outline-none focus:border-primary/60 resize-y"
              />
            </div>
          </div>

          {/* Tactile Paper Preview (Full Page in Print) */}
          <div className="studio-tray print:p-0 print:border-0 print:shadow-none print:bg-white">
            <div
              className={`studio-card bg-[#F7F3EA] text-[#181A20] border-black/10 p-6 sm:p-8 print:bg-white print:border-0 print:shadow-none print:p-0 min-h-[420px] ${
                layoutStyle === 'compact' ? 'text-[12px] leading-snug' : 'text-[14px] leading-relaxed'
              }`}
            >
              <div
                className="prose-notes space-y-3 [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#C8791B] [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:font-mono [&_code]:text-[0.9em] [&_code]:bg-black/5 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_pre]:bg-black/5 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: safeHtml }}
              />
            </div>
          </div>
        </div>
      </div>
    </StudentToolLayout>
  );
}
