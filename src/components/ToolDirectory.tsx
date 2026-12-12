'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { SupportedFormat } from '@/lib/types';
import {
  ALL_TOOLS,
  IMAGE_TOOLS,
  PDF_TOOLS,
  STUDENT_KIT_TOOLS,
  TOOL_CATEGORIES,
  type StudentToolEntry,
  type ToolCategoryId,
} from '@/lib/tools-registry';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';

interface ToolDirectoryProps {
  currentTargetFormat?: SupportedFormat;
  onSelectFormat?: (targetFormat: SupportedFormat) => void;
  activeCategory?: ToolCategoryId;
  onCategoryChange?: (category: ToolCategoryId) => void;
}

export function ToolDirectory({
  currentTargetFormat,
  onSelectFormat,
  activeCategory,
  onCategoryChange,
}: ToolDirectoryProps) {
  const [internalCat, setInternalCat] = useState<ToolCategoryId>('image');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllImagePairs, setShowAllImagePairs] = useState(false);

  const selectedCategory = activeCategory ?? internalCat;
  const setCategory = (cat: ToolCategoryId) => {
    setInternalCat(cat);
    onCategoryChange?.(cat);
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const visibleTools = useMemo(() => {
    if (trimmedQuery) {
      return ALL_TOOLS.filter(
        (tool) =>
          tool.title.toLowerCase().includes(trimmedQuery) ||
          tool.desc.toLowerCase().includes(trimmedQuery) ||
          tool.keywords.some((kw) => kw.includes(trimmedQuery))
      );
    }

    if (selectedCategory === 'pdf') return PDF_TOOLS;
    if (selectedCategory === 'student') return STUDENT_KIT_TOOLS;

    // For Image Tools, keep height compact by default unless expanded
    const compressTools = IMAGE_TOOLS.filter((t) => t.group === 'compress');
    const convertTools = IMAGE_TOOLS.filter((t) => t.group === 'convert');
    return showAllImagePairs
      ? [...compressTools, ...convertTools]
      : [...compressTools, ...convertTools.slice(0, 6)];
  }, [trimmedQuery, selectedCategory, showAllImagePairs]);

  const activeCategoryMeta =
    TOOL_CATEGORIES.find((c) => c.id === selectedCategory) ?? TOOL_CATEGORIES[2];

  const handleSpotlightMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const renderToolCard = (tool: StudentToolEntry) => {
    const isCurrentFormat =
      tool.status === 'live' &&
      currentTargetFormat &&
      tool.targetFormat === currentTargetFormat;

    const cardInner = (
      <div className="flex flex-col h-full justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold text-ink tracking-tight group-hover:text-primary transition-colors">
              {tool.title}
            </h3>
            <span
              className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                tool.status === 'live'
                  ? 'bg-accent-soft text-accent'
                  : 'bg-surface text-ink-subtle border border-edge'
              }`}
            >
              {tool.status === 'live' ? tool.badge ?? 'Ready' : tool.badge ?? 'Next up'}
            </span>
          </div>
          <p className="text-[13px] text-ink-muted leading-relaxed">{tool.desc}</p>
        </div>

        <div className="flex items-center justify-between text-[12px] font-semibold pt-1">
          <span className={tool.status === 'live' ? 'text-primary' : 'text-ink-subtle'}>
            {tool.status === 'live' ? 'Open tool' : 'Included in Phase 4'}
          </span>
          {tool.status === 'live' && (
            <ArrowRight className="w-3.5 h-3.5 text-primary transition-transform duration-200 group-hover:translate-x-0.5" />
          )}
        </div>
      </div>
    );

    if (tool.status === 'live') {
      if (onSelectFormat && tool.group === 'compress' && tool.targetFormat) {
        return (
          <div key={tool.id} className="flex flex-col">
            <Link
              href={tool.href}
              onMouseMove={handleSpotlightMove}
              className={`group spotlight-card studio-card p-5 transition-colors hover:border-edge-strong active:scale-[0.99] flex-1 ${
                isCurrentFormat ? 'ring-1 ring-primary/50' : ''
              }`}
            >
              {cardInner}
            </Link>
          </div>
        );
      }

      return (
        <Link
          key={tool.id}
          href={tool.href}
          onMouseMove={handleSpotlightMove}
          className={`group spotlight-card studio-card p-5 transition-colors hover:border-edge-strong active:scale-[0.99] ${
            isCurrentFormat ? 'ring-1 ring-primary/50' : ''
          }`}
        >
          {cardInner}
        </Link>
      );
    }

    return (
      <div
        key={tool.id}
        onMouseMove={handleSpotlightMove}
        className="group spotlight-card studio-card p-5 opacity-90"
      >
        {cardInner}
      </div>
    );
  };

  return (
    <section id="tools" className="section-band-soft py-14 md:py-20 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Directory Heading + Filter Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Browse Tools by Type
            </h2>
            <p className="text-[14px] text-ink-muted">
              {trimmedQuery
                ? `Showing matches across all categories for “${searchQuery.trim()}”`
                : activeCategoryMeta.description}
            </p>
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a tool (e.g. pdf, jpg)..."
              aria-label="Filter tools"
              className="w-full h-10 pl-9 pr-3.5 rounded-full studio-card text-[13px] text-ink placeholder:text-ink-subtle focus:outline-none focus:border-primary/60"
            />
          </div>
        </div>

        {/* Category Switcher */}
        {!trimmedQuery && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <AnimatedTabs
              ariaLabel="Tool categories"
              value={selectedCategory}
              onChange={(id) => setCategory(id as ToolCategoryId)}
              items={TOOL_CATEGORIES.map((cat) => ({
                id: cat.id,
                label: cat.label,
                badge:
                  cat.id === 'pdf'
                    ? `${PDF_TOOLS.length}`
                    : cat.id === 'student'
                    ? `${STUDENT_KIT_TOOLS.length}`
                    : `${IMAGE_TOOLS.length}`,
              }))}
            />

            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-subtle">
              {selectedCategory === 'pdf' && <FileText className="w-3.5 h-3.5 text-primary" />}
              {selectedCategory === 'student' && (
                <GraduationCap className="w-3.5 h-3.5 text-primary" />
              )}
              {selectedCategory === 'image' && (
                <ImageIcon className="w-3.5 h-3.5 text-accent" />
              )}
              <span>{activeCategoryMeta.accentLabel}</span>
            </span>
          </div>
        )}

        {/* Cards Grid inside Smooth Tab Panel */}
        <div
          key={trimmedQuery ? `search-${trimmedQuery}` : `${selectedCategory}-${showAllImagePairs}`}
          className="tab-panel-enter"
        >
          {visibleTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleTools.map(renderToolCard)}
            </div>
          ) : (
            <div className="studio-card p-8 text-center space-y-2">
              <p className="text-[14px] font-semibold text-ink">
                No tool matched &ldquo;{searchQuery.trim()}&rdquo;
              </p>
              <p className="text-[13px] text-ink-muted">
                Try searching for <span className="text-ink">pdf</span>,{' '}
                <span className="text-ink">slides</span>,{' '}
                <span className="text-ink">jpg</span>, or{' '}
                <span className="text-ink">png</span>.
              </p>
            </div>
          )}
        </div>

        {/* Expand/Collapse for extra Image Convert Pairs (keeps default height compact) */}
        {!trimmedQuery && selectedCategory === 'image' && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllImagePairs((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full studio-card text-[12px] font-semibold text-ink-muted hover:text-ink active:scale-[0.98] transition-colors"
            >
              <span>
                {showAllImagePairs
                  ? 'Show fewer image pairs'
                  : `Show all ${IMAGE_TOOLS.length} image tools`}
              </span>
              {showAllImagePairs ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Study & File Guides Callout Strip */}
        <div className="studio-tray mt-4">
          <div className="studio-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-10 h-10 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-ink">
                  Not sure which format or size limit to pick?
                </h3>
                <p className="text-[13px] text-ink-muted">
                  Read quick plain-English guides for exam forms, JPG vs. PNG, and shrinking files cleanly.
                </p>
              </div>
            </div>
            <Link
              href="/learn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong text-[13px] font-semibold text-ink whitespace-nowrap active:scale-[0.98] transition-colors shrink-0"
            >
              <span>Read Study Guides</span>
              <ArrowRight className="w-3.5 h-3.5 text-primary" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
