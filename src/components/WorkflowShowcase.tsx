'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUp, Check, FileText, GraduationCap, Image as ImageIcon } from 'lucide-react';
import type { SupportedFormat } from '@/lib/types';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { useMotionPhysics } from '@/components/motion/SmoothScrollProvider';

interface WorkflowShowcaseProps {
  onSelectFormat?: (targetFormat: SupportedFormat) => void;
}

interface WorkflowStage {
  id: 'pdf' | 'student' | 'image';
  tabLabel: string;
  badge: string;
  statusTone: 'upcoming' | 'live';
  title: string;
  description: string;
  bullets: string[];
  ctaLabel: string;
  paperHeader: string;
  paperRows: { left: string; right: string; accent?: string }[];
  paperFooter: string;
}

const STAGES: WorkflowStage[] = [
  {
    id: 'pdf',
    tabLabel: 'PDF Tools',
    badge: 'Ready to use right now',
    statusTone: 'live',
    title: 'Fix oversized PDFs and messy page scans',
    description:
      'Shrink reports to fit upload limits, join essays and cover sheets together, rotate sideways scans, or pull out just the pages you need.',
    bullets: [
      'Compress under 200 KB, 500 KB, 1 MB, or 2 MB limits',
      'Merge PDFs and phone photos in any page order',
      'Split chapters, rotate crooked pages, and swap PDF ↔ Images',
    ],
    ctaLabel: 'Open Compress PDF',
    paperHeader: 'Biology_Lab_Report_Final.pdf',
    paperRows: [
      { left: 'Original scan size', right: '4.8 MB' },
      { left: 'Shrunk for portal', right: '460 KB', accent: '90% smaller' },
      { left: 'Pages merged', right: 'Cover + 11 pages' },
      { left: 'Privacy', right: 'Saved only on this device' },
    ],
    paperFooter: 'Ready to submit on Canvas or Moodle',
  },
  {
    id: 'student',
    tabLabel: 'Exam & Portal Tools',
    badge: 'Ready to use right now',
    statusTone: 'live',
    title: 'Everyday shortcuts for exams, slides & notes',
    description:
      'Save printing paper with 4-up slide handouts, brighten dark whiteboard photos, hit strict portal KB caps, and turn Markdown notes into PDFs.',
    bullets: [
      'Exam & ID presets for passport photos, signatures, and strict caps',
      'Fit 2, 4, or 6 lecture slides onto one clean sheet (with note lines)',
      'Clean whiteboard scans, ZIP folder packer, and photo text reader',
    ],
    ctaLabel: 'Open Exam & Form Squeezer',
    paperHeader: 'Week06_Slides_4Up_Handout.pdf',
    paperRows: [
      { left: 'Original deck', right: '24 slides · 24 sheets' },
      { left: '4-up print layout', right: '6 clean pages', accent: '75% less paper' },
      { left: 'Whiteboard notes', right: 'Auto-brightened & cropped' },
      { left: 'Project submission', right: 'lab_week06.zip ready' },
    ],
    paperFooter: 'Built for study groups and print budgets',
  },
  {
    id: 'image',
    tabLabel: 'Image Tools',
    badge: 'Ready to use right now',
    statusTone: 'live',
    title: 'Shrink heavy photos and swap formats instantly',
    description:
      'Make camera photos lightweight for forms, turn WebP downloads into standard JPGs, or keep clear backgrounds in PNG—live right now.',
    bullets: [
      'Shrinks photos by up to 80% while keeping text sharp',
      'Supports JPG, PNG, WebP, SVG, and website icons (.ico)',
      'Drag in 20 files at once and download together as a ZIP',
    ],
    ctaLabel: 'Drop a photo at top',
    paperHeader: 'Campus_ID_Headshot.webp',
    paperRows: [
      { left: 'Camera photo', right: '2.4 MB · 3024 px' },
      { left: 'Resized & converted', right: '185 KB', accent: '92% smaller' },
      { left: 'Clarity kept', right: '98% crisp match' },
      { left: 'Location & camera tags', right: 'Automatically removed' },
    ],
    paperFooter: 'Processed in your browser in under 1 second',
  },
];

export function WorkflowShowcase({
  onSelectFormat,
}: WorkflowShowcaseProps) {
  const [activeId, setActiveId] = useState<'pdf' | 'student' | 'image'>('pdf');
  const sectionRef = useRef<HTMLElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const motion = useMotionPhysics();

  useEffect(() => {
    const el = trayRef.current;
    if (!el) return;
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      motion?.reducedMotion
    ) {
      return;
    }

    let cancelled = false;
    let revertFn: (() => void) | null = null;

    import('gsap')
      .then(async ({ default: gsap }) => {
        const { ScrollTrigger } = await import('gsap/ScrollTrigger');
        if (cancelled || !sectionRef.current || !trayRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          gsap.fromTo(
            trayRef.current,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: trayRef.current,
                start: 'top 86%',
                once: true,
              },
            }
          );
        }, sectionRef);
        revertFn = () => ctx.revert();
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      revertFn?.();
    };
  }, [motion?.reducedMotion]);

  const currentStage = STAGES.find((s) => s.id === activeId) ?? STAGES[0];

  const handleStageAction = () => {
    onSelectFormat?.('webp');
    if (motion) {
      motion.scrollToTop();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="workflow"
      ref={sectionRef}
      className="section-band-warm py-14 md:py-20 px-4"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Centered Header + Smooth Sliding Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-primary mb-1.5">
              Built for school, work & forms
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Three workspaces, one calm place
            </h2>
          </div>

          <AnimatedTabs
            ariaLabel="Preview workspace categories"
            value={activeId}
            onChange={(id) => setActiveId(id as 'pdf' | 'student' | 'image')}
            items={STAGES.map((s) => ({
              id: s.id,
              label: s.tabLabel,
            }))}
          />
        </div>

        {/* Concentric Outer Tray -> Inner Split Stage */}
        <div ref={trayRef} className="studio-tray">
          <div
            key={currentStage.id}
            className="studio-card p-6 sm:p-8 grid lg:grid-cols-12 gap-7 items-center tab-panel-enter"
          >
            {/* Left Description Column */}
            <div className="lg:col-span-6 space-y-4">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
                  currentStage.statusTone === 'live'
                    ? 'bg-accent-soft text-accent border border-accent-border'
                    : 'bg-primary-soft text-primary border border-primary-border'
                }`}
              >
                {currentStage.id === 'pdf' && <FileText className="w-3.5 h-3.5" />}
                {currentStage.id === 'student' && <GraduationCap className="w-3.5 h-3.5" />}
                {currentStage.id === 'image' && <ImageIcon className="w-3.5 h-3.5" />}
                <span>{currentStage.badge}</span>
              </span>

              <h3 className="text-xl sm:text-2xl font-bold text-ink tracking-tight leading-snug">
                {currentStage.title}
              </h3>

              <p className="text-[15px] text-ink-muted leading-relaxed">
                {currentStage.description}
              </p>

              <ul className="space-y-2.5 pt-1">
                {currentStage.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5 text-[14px] text-ink">
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                    <span className="text-ink-muted">{bullet}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                {currentStage.id === 'pdf' ? (
                  <Link
                    href="/pdf/compress"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-sm"
                  >
                    <span>{currentStage.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : currentStage.id === 'student' ? (
                  <Link
                    href="/student/portal-squeezer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-sm"
                  >
                    <span>{currentStage.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleStageAction}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-sm"
                  >
                    <span>{currentStage.ctaLabel}</span>
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Right Tactile Ivory Preview Card */}
            <div className="lg:col-span-6">
              <div className="studio-tile p-5 sm:p-6 bg-[#F7F3EA] dark:bg-[#EFE9DC] text-[#181A20] border-[#181A20]/10 shadow-md space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#181A20]/10">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C8791B] shrink-0" />
                    <span className="font-mono text-[12px] font-semibold truncate text-[#181A20]">
                      {currentStage.paperHeader}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#181A20]/6 text-[#545966] shrink-0">
                    On device
                  </span>
                </div>

                <div className="space-y-2.5">
                  {currentStage.paperRows.map((row) => (
                    <div
                      key={row.left}
                      className="flex items-center justify-between gap-3 text-[13px] py-1"
                    >
                      <span className="text-[#545966] font-medium">{row.left}</span>
                      <div className="flex items-center gap-2 text-right">
                        {row.accent && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#5C7D34]/12 text-[#466323]">
                            {row.accent}
                          </span>
                        )}
                        <span className="font-mono font-semibold text-[#181A20]">
                          {row.right}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#181A20]/10 flex items-center justify-between text-[11px] font-medium text-[#545966]">
                  <span>{currentStage.paperFooter}</span>
                  <span className="text-[#466323] font-semibold">Private</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
