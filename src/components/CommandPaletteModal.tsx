'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { SupportedFormat } from '@/lib/types';
import { ALL_TOOLS, scoreFuzzySearchMatch } from '@/lib/tools-registry';
import { PORTAL_PRESETS } from '@/lib/student/portal-presets';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFormat?: (targetFormat: SupportedFormat) => void;
  onOpenSettings?: () => void;
}

interface PaletteEntry {
  id: string;
  categoryLabel: 'Actions' | 'PDF Tools' | 'Exam & Portal' | 'Image Tools';
  title: string;
  subtitle: string;
  href?: string;
  badge?: string;
  isSettings?: boolean;
  keywords: string[];
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  onOpenSettings,
}: CommandPaletteModalProps) {
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      prevFocusedRef.current = document.activeElement as HTMLElement | null;
    } else if (prevFocusedRef.current) {
      prevFocusedRef.current.focus?.();
      prevFocusedRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <CommandPaletteDialog onClose={onClose} onOpenSettings={onOpenSettings} />
  );
}

function CommandPaletteDialog({
  onClose,
  onOpenSettings,
}: {
  onClose: () => void;
  onOpenSettings?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const entries: PaletteEntry[] = useMemo(() => {
    const quickActions: PaletteEntry[] = [
      ...(onOpenSettings
        ? [
            {
              id: 'action-options',
              categoryLabel: 'Actions' as const,
              title: 'Open Resize & Quality Options',
              subtitle: 'Change output format, target size, or clean filenames',
              isSettings: true,
              keywords: ['settings', 'options', 'resize', 'quality', 'background'],
            },
          ]
        : []),
      {
        id: 'action-guides',
        categoryLabel: 'Actions',
        title: 'Read Study & File Guides',
        subtitle: 'Plain-English help for portal limits and image formats',
        href: '/learn',
        keywords: ['learn', 'guides', 'help', 'faq', 'tutorial'],
      },
    ];

    const mappedPresets: PaletteEntry[] = PORTAL_PRESETS.map((preset) => {
      const kb = Math.round(preset.maxBytes / 1024);
      return {
        id: `preset-${preset.id}`,
        categoryLabel: 'Exam & Portal',
        title: `${preset.label} (${kb} KB ${preset.format.toUpperCase()})`,
        subtitle: `${preset.portalName}${preset.physicalSizeNote ? ` · ${preset.physicalSizeNote}` : ''}`,
        href: `/exam/${preset.portalSlug}/${preset.requirementSlug}`,
        badge: `${kb} KB`,
        keywords: [
          preset.label.toLowerCase(),
          preset.portalName.toLowerCase(),
          preset.portalSlug,
          preset.category,
          `${kb}kb`,
          `${kb} kb`,
          `under ${kb} kb`,
          preset.format,
        ],
      };
    });

    const mappedTools: PaletteEntry[] = ALL_TOOLS.map((tool) => ({
      id: tool.id,
      categoryLabel:
        tool.category === 'pdf'
          ? 'PDF Tools'
          : tool.category === 'student'
          ? 'Exam & Portal'
          : 'Image Tools',
      title: tool.title,
      subtitle: tool.desc,
      href: tool.href,
      badge: tool.spaceLabel,
      keywords: tool.keywords,
    }));

    return [...quickActions, ...mappedTools, ...mappedPresets];
  }, [onOpenSettings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 12);
    return entries
      .map((item) => ({
        item,
        score: scoreFuzzySearchMatch(q, {
          title: item.title,
          subtitle: item.subtitle,
          keywords: item.keywords,
        }),
      }))
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((row) => row.item);
  }, [entries, query]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  const activateEntry = (item: PaletteEntry | undefined) => {
    if (!item) return;
    onClose();
    if (item.isSettings && onOpenSettings) {
      onOpenSettings();
      return;
    }
    if (item.href) {
      router.push(item.href);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length > 0 ? (idx + 1) % filtered.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) =>
        filtered.length > 0 ? (idx - 1 + filtered.length) % filtered.length : 0
      );
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      activateEntry(filtered[safeIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[var(--backdrop-scrim)] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Find Tool"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      {/* Zero animation on ⌘K dialog per design engineering rules */}
      <div className="w-full max-w-xl studio-tray bg-surface-strong shadow-2xl">
        <div className="studio-card overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-edge">
            <Search className="w-4 h-4 text-primary shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder="Search tools... e.g. shrink jpg, pdf, slides, webp"
              className="w-full bg-transparent text-[14px] text-ink placeholder:text-ink-subtle focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick find"
              className="w-7 h-7 rounded-full hover:bg-surface flex items-center justify-center text-ink-muted hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[56vh] overflow-y-auto p-2 space-y-1">
            {filtered.length === 0 ? (
              <div className="py-10 text-center text-[13px] text-ink-muted">
                No matching tool for &ldquo;{query}&rdquo;. Try <span className="text-ink">jpg</span>,{' '}
                <span className="text-ink">pdf</span>, or <span className="text-ink">slides</span>.
              </div>
            ) : (
              filtered.map((item, idx) => {
                const selected = idx === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => activateEntry(item)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-[var(--radius-inner)] flex items-center justify-between gap-3 transition-colors ${
                      selected ? 'bg-primary-soft text-ink' : 'hover:bg-surface text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-surface-strong border border-edge flex items-center justify-center shrink-0 text-primary">
                        {item.isSettings && <SlidersHorizontal className="w-3.5 h-3.5" />}
                        {!item.isSettings && item.categoryLabel === 'Actions' && (
                          <BookOpen className="w-3.5 h-3.5" />
                        )}
                        {item.categoryLabel === 'PDF Tools' && (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                        {item.categoryLabel === 'Exam & Portal' && (
                          <GraduationCap className="w-3.5 h-3.5" />
                        )}
                        {item.categoryLabel === 'Image Tools' && (
                          <ImageIcon className="w-3.5 h-3.5 text-accent" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold truncate">
                            {item.title}
                          </span>
                          <span className="text-[10px] font-medium text-ink-subtle">
                            {item.categoryLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-muted truncate">{item.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface-strong text-ink-subtle">
                          {item.badge}
                        </span>
                      )}
                      <ArrowRight
                        className={`w-3.5 h-3.5 ${
                          selected ? 'text-primary' : 'text-ink-subtle'
                        }`}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-edge flex items-center justify-between text-[11px] text-ink-subtle">
            <span>Use ↑ ↓ arrows and Enter to open</span>
            <span>Esc to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
