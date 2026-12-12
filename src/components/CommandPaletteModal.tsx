'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowUpRight, Sliders, FileImage, Sparkles, Command } from 'lucide-react';
import { SEO_COMPRESS_FORMATS, SEO_CONVERSION_PAIRS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFormat?: (format: SupportedFormat) => void;
  onOpenSettings?: () => void;
}

interface PaletteAction {
  id: string;
  label: string;
  sub: string;
  group: 'Quick Actions' | 'Convert' | 'Compress' | 'Upcoming Student Suite';
  badge?: string;
  href?: string;
  targetFormat?: SupportedFormat;
  isSettings?: boolean;
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  onSelectFormat,
  onOpenSettings,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const actions = useMemo<PaletteAction[]>(() => {
    const quick: PaletteAction[] = [
      {
        id: 'preset-webp',
        label: 'Portal Photo Optimization (WebP 85%)',
        sub: 'Set studio output to lightweight WebP with SSIM guard',
        group: 'Quick Actions',
        badge: 'LIVE',
        targetFormat: 'webp',
      },
      {
        id: 'preset-jpg',
        label: 'Exam / Application Photo (JPG)',
        sub: 'Universal JPEG output with clean white matte fill',
        group: 'Quick Actions',
        badge: 'LIVE',
        targetFormat: 'jpg',
      },
      {
        id: 'open-settings',
        label: 'Tune Quality, Max Edge & Target Ratio',
        sub: 'Open global compression & resize settings',
        group: 'Quick Actions',
        isSettings: true,
      },
    ];

    const compress: PaletteAction[] = SEO_COMPRESS_FORMATS.map((cf) => ({
      id: `compress-${cf.format}`,
      label: cf.title,
      sub: cf.desc,
      group: 'Compress',
      badge: cf.format.toUpperCase(),
      href: `/compress/${cf.format}`,
    }));

    const convert: PaletteAction[] = SEO_CONVERSION_PAIRS.map((p) => ({
      id: `convert-${p.from}-${p.to}`,
      label: p.title,
      sub: p.desc,
      group: 'Convert',
      badge: `${p.from.toUpperCase()} → ${p.to.toUpperCase()}`,
      href: `/convert/${p.from}-to-${p.to}`,
    }));

    const roadmap: PaletteAction[] = [
      {
        id: 'roadmap-pdf-compress',
        label: 'PDF Compressor (< 500 KB / Portal Ready)',
        sub: 'Phase 4 PDF Studio — structural + DPI-aware squeeze',
        group: 'Upcoming Student Suite',
        badge: 'PHASE 4',
      },
      {
        id: 'roadmap-pdf-merge',
        label: 'PDF Merger & Splitter',
        sub: 'Phase 4 PDF Studio — combine PDFs/images or burst ranges',
        group: 'Upcoming Student Suite',
        badge: 'PHASE 4',
      },
      {
        id: 'roadmap-slides-handout',
        label: '4-Up Lecture Slides Handout Maker',
        sub: 'Phase 4 Student Kit — N-up imposition to save printing pages',
        group: 'Upcoming Student Suite',
        badge: 'PHASE 4',
      },
    ];

    return [...quick, ...compress, ...convert, ...roadmap];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 12);
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.sub.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.badge && a.badge.toLowerCase().includes(q))
    );
  }, [actions, query]);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset palette search on open
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isOpen]);

  const executeAction = (item: PaletteAction) => {
    if (item.isSettings && onOpenSettings) {
      onClose();
      onOpenSettings();
      return;
    }
    if (item.targetFormat && onSelectFormat) {
      onSelectFormat(item.targetFormat);
      onClose();
      return;
    }
    if (item.href) {
      onClose();
      router.push(item.href);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-[var(--backdrop-scrim)] backdrop-blur-md p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Studio Command Palette"
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-edge-strong bg-surface-overlay overflow-hidden"
        style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow-strong)' }}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-edge">
          <Search className="h-4 w-4 text-primary flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => Math.min(filtered.length - 1, prev + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) => Math.max(0, prev - 1));
              } else if (e.key === 'Enter' && filtered[activeIndex]) {
                e.preventDefault();
                executeAction(filtered[activeIndex]);
              }
            }}
            placeholder="Jump to converter, compression preset, or student workflow..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
          <kbd className="rounded border border-edge bg-surface-raised px-1.5 py-0.5 font-mono text-[11px] text-ink-subtle">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[340px] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-subtle">
              No matching studio tools for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const isUpcoming = item.group === 'Upcoming Student Suite';
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => !isUpcoming && executeAction(item)}
                  disabled={isUpcoming}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    isUpcoming
                      ? 'opacity-60 cursor-default'
                      : isSelected
                      ? 'bg-primary-soft border border-primary-border cursor-pointer'
                      : 'hover:bg-surface-hover border border-transparent cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border ${
                        isSelected && !isUpcoming
                          ? 'border-primary-border bg-primary text-primary-foreground'
                          : 'border-edge bg-surface-raised text-ink-muted'
                      }`}
                    >
                      {item.isSettings ? (
                        <Sliders className="h-3.5 w-3.5" />
                      ) : isUpcoming ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : (
                        <FileImage className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{item.label}</p>
                      <p className="text-[11px] text-ink-muted truncate">{item.sub}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                          isUpcoming
                            ? 'bg-surface-raised border-edge text-ink-subtle'
                            : 'bg-secondary-soft border-secondary-border text-secondary'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {!isUpcoming && <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-edge bg-surface-subtle text-[11px] text-ink-subtle">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3 text-primary" />
            <span>Squeeze Studio Quick Jump</span>
          </span>
          <span className="font-mono">↑↓ navigate · ↵ select</span>
        </div>
      </div>
    </div>
  );
}
