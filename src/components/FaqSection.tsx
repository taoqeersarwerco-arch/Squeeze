'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'Are my photos or files uploaded to a server?',
    a: 'No. Everything runs right inside your browser on your own laptop or phone. Your files never touch an external server.',
  },
  {
    q: 'Will shrinking my images make them look blurry?',
    a: 'No. Squeeze removes extra hidden data and shrinks file weight carefully so photos, charts, and text stay sharp enough for assignments and slides.',
  },
  {
    q: 'Is Squeeze free to use without sign-up?',
    a: 'Yes, 100% free with no account, no email required, and no watermarks. You can convert one photo or dozens at once.',
  },
  {
    q: 'When should I choose WebP vs. JPG vs. PNG?',
    a: 'Pick JPG when a school or exam portal asks for standard photo uploads. Pick PNG when you need a clear background for logos or slides. Pick WebP for the smallest possible file size.',
  },
  {
    q: 'Does Squeeze remove camera location and hidden details?',
    a: 'Yes. By default, converting or shrinking photos removes hidden camera and GPS location details before you share them.',
  },
  {
    q: 'Are PDF Tools, Lecture Slides, and Exam Presets all free too?',
    a: 'Yes! Compress PDF, Merge, Split, Edit & Sign, 4-Up Slide Handouts, Scan Cleanup, Exam Presets, ZIP Maker, and Photo Text Reader all run directly in your browser for free.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="section-band-warm py-14 md:py-20 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.09em] text-primary">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Questions &amp; Answers</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Simple answers before you start
          </h2>
        </div>

        <div className="studio-tray">
          <div className="studio-card divide-y divide-edge overflow-hidden">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-surface/60 transition-colors"
                  >
                    <span className="text-[14px] sm:text-[15px] font-bold text-ink">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-primary' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-4 text-[14px] text-ink-muted leading-relaxed tab-panel-enter">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Structured FAQ JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQS.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: f.a,
              },
            })),
          }),
        }}
      />
    </section>
  );
}
