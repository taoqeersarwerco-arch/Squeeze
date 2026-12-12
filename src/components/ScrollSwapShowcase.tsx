'use client';

import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Layers, FileText, GraduationCap, Check } from 'lucide-react';
import { SupportedFormat } from '@/lib/types';

gsap.registerPlugin(ScrollTrigger);

interface ScrollSwapShowcaseProps {
  onSelectFormat?: (format: SupportedFormat) => void;
}

interface StudioStage {
  num: string;
  title: string;
  tag: string;
  status: 'LIVE NOW' | 'PHASE 4';
  summary: string;
  bullets: string[];
  actionLabel?: string;
  actionFormat?: SupportedFormat;
  paperTag: string;
  paperTitle: string;
  paperStat: string;
  paperDelta: string;
  progressWidth: string;
}

const STAGES: StudioStage[] = [
  {
    num: '01',
    title: 'Perceptual Image Lab',
    tag: 'SSIM-Guarded · Web Workers',
    status: 'LIVE NOW',
    summary:
      'Convert and squeeze JPG, PNG, WebP, SVG, and multi-res ICO locally across parallel Web Workers—keeping visual sharpness intact.',
    bullets: [
      'SSIM quality guard prevents compression artifacts',
      '16–256px RGBA favicon.ico container packing',
      'Marching-squares raster-to-SVG vector tracing',
    ],
    actionLabel: 'Set Cockpit to WebP',
    actionFormat: 'webp',
    paperTag: 'WEBP',
    paperTitle: 'campus-poster-final.webp',
    paperStat: '3.6 MB → 290 KB',
    paperDelta: '↓ 92%',
    progressWidth: '88%',
  },
  {
    num: '02',
    title: 'Zero-Upload PDF Studio',
    tag: 'Compress · Merge · Split · Sign',
    status: 'PHASE 4',
    summary:
      'Upcoming client-side PDF engine built to compress heavy textbooks, combine mixed PDFs + scans, split chapters, and sign forms without touching a server.',
    bullets: [
      'Target-KB PDF compression for university portals',
      'Visual page organizer to reorder, rotate & extract',
      'Lightweight overlay editor for signatures & notes',
    ],
    paperTag: 'PDF',
    paperTitle: 'algorithms-lecture-notes.pdf',
    paperStat: '14.2 MB → 480 KB',
    paperDelta: '↓ 96%',
    progressWidth: '92%',
  },
  {
    num: '03',
    title: 'Student Academic Kit',
    tag: 'Portal Presets · 4-Up Handouts',
    status: 'PHASE 4',
    summary:
      'Purpose-built workflows for submissions and study: convert 60-slide decks into 4-up print handouts, clean whiteboard scans, and hit exact exam KB limits.',
    bullets: [
      '2-Up / 4-Up / 6-Up lecture slide imposition',
      'Passport photo (3.5×4.5 cm) & signature KB presets',
      'Whiteboard / notebook contrast cleanup to PDF',
    ],
    paperTag: '4-UP',
    paperTitle: 'bio101-handout-4up.pdf',
    paperStat: '60 pages → 15 sheets',
    paperDelta: '75% paper saved',
    progressWidth: '75%',
  },
];

export function ScrollSwapShowcase({ onSelectFormat }: ScrollSwapShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [activeStage, setActiveStage] = useState(0);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    if (!sectionEl || !stageEl) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const trigger = ScrollTrigger.create({
        trigger: stageEl,
        start: 'top 14%',
        end: '+=150%',
        pin: true,
        scrub: 0.45,
        onUpdate: (self) => {
          const p = self.progress;
          if (progressLineRef.current) {
            progressLineRef.current.style.transform = `scaleY(${Math.max(0.06, p)})`;
          }
          const nextIdx = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
          setActiveStage((prev) => (prev === nextIdx ? prev : nextIdx));

          // Subtle velocity-linked tilt clamped cleanly
          if (cardRef.current) {
            const skew = gsap.utils.clamp(-1.2, 1.2, self.getVelocity() * -0.0007);
            cardRef.current.style.transform = `perspective(900px) rotateX(${skew}deg)`;
          }
        },
        onLeave: () => {
          if (cardRef.current) cardRef.current.style.transform = '';
        },
        onLeaveBack: () => {
          if (cardRef.current) cardRef.current.style.transform = '';
        },
      });

      return () => {
        trigger.kill();
      };
    });

    return () => {
      mm.revert();
    };
  }, []);

  const current = STAGES[activeStage];

  const handleStageClick = (idx: number) => {
    setActiveStage(idx);
  };

  return (
    <section ref={sectionRef} className="py-12 sm:py-16">
      <div
        ref={stageRef}
        className="rounded-[2rem] border border-edge bg-[var(--glass-surface)] backdrop-blur-xl p-6 sm:p-8 lg:p-10"
        style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-edge">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
              <span className="w-3 h-px bg-primary" />
              <span>Studio Architecture</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              One cockpit, built for every student workflow.
            </h2>
          </div>
          <span className="text-xs font-mono text-ink-subtle">
            Scroll or select a chapter ({activeStage + 1}/3)
          </span>
        </div>

        {/* 2-Column Scroll-Swap Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Rail: Chapters + Scrubbed Progress Track */}
          <div className="lg:col-span-5 relative pl-5 space-y-3">
            {/* Vertical Progress Track */}
            <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-edge overflow-hidden">
              <div
                ref={progressLineRef}
                className="w-full h-full bg-primary origin-top transition-transform duration-150"
                style={{ transform: `scaleY(${(activeStage + 1) / STAGES.length})` }}
              />
            </div>

            {STAGES.map((stage, idx) => {
              const isActive = activeStage === idx;
              return (
                <button
                  key={stage.num}
                  type="button"
                  onClick={() => handleStageClick(idx)}
                  className={`w-full text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'border-primary-border bg-primary-soft'
                      : 'border-edge bg-surface-subtle hover:border-edge-strong hover:bg-surface-hover opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isActive ? 'text-primary' : 'text-ink-subtle'
                        }`}
                      >
                        {stage.num}
                      </span>
                      <span className="text-sm font-bold text-ink">{stage.title}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                        stage.status === 'LIVE NOW'
                          ? 'bg-secondary-soft border-secondary-border text-secondary'
                          : 'bg-surface-raised border-edge text-ink-subtle'
                      }`}
                    >
                      {stage.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">{stage.tag}</p>
                </button>
              );
            })}
          </div>

          {/* Right Preview Stage: Double-Bezel Warm Paper Focal Card */}
          <div className="lg:col-span-7">
            <div
              ref={cardRef}
              className="rounded-[1.6rem] p-1.5 border border-primary-border/60 bg-surface-raised/70 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
              style={{ boxShadow: '0 24px 60px -24px rgba(232, 155, 60, 0.16)' }}
            >
              <div
                className="rounded-[calc(1.6rem_-_0.375rem)] border border-edge-strong p-6 sm:p-7 space-y-6"
                style={{
                  background:
                    'radial-gradient(circle at 82% 18%, rgba(232, 155, 60, 0.12), transparent 55%), var(--surface)',
                  boxShadow: 'var(--glass-inset)',
                }}
              >
                {/* Stage Icon + Description */}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 text-xs font-mono text-primary">
                      {activeStage === 0 ? (
                        <Layers className="h-4 w-4" />
                      ) : activeStage === 1 ? (
                        <FileText className="h-4 w-4" />
                      ) : (
                        <GraduationCap className="h-4 w-4" />
                      )}
                      <span>
                        CHAPTER {current.num} &bull; {current.status}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
                      {current.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                      {current.summary}
                    </p>
                  </div>
                </div>

                {/* Tactile Paper Preview Strip */}
                <div
                  className="rounded-xl p-4 border shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--paper-front)',
                    borderColor: 'var(--paper-border)',
                    color: 'var(--paper-ink)',
                  }}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[11px] font-bold">
                      <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground">
                        {current.paperTag}
                      </span>
                      <span className="text-[#4E6B2E] tabular-nums">{current.paperDelta}</span>
                    </div>
                    <p className="text-sm font-bold truncate">{current.paperTitle}</p>
                    <p className="text-xs font-mono tabular-nums opacity-70">{current.paperStat}</p>
                  </div>
                  <div className="w-full sm:w-32 space-y-1.5 flex-shrink-0">
                    <div className="h-2 w-full rounded-full bg-black/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#6E9145] transition-all duration-500"
                        style={{ width: current.progressWidth }}
                      />
                    </div>
                    <p className="text-[11px] font-mono text-right opacity-65">Zero upload</p>
                  </div>
                </div>

                {/* Capability Checklist + Optional Live Action */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-edge">
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {current.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-secondary flex-shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {current.actionFormat && onSelectFormat && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFormat(current.actionFormat!);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group/cta inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground pl-4 pr-1.5 py-1.5 text-xs font-semibold hover:bg-primary-hover transition flex-shrink-0 cursor-pointer"
                    >
                      <span>{current.actionLabel}</span>
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/15 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
