'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronDown,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type { SupportedFormat } from '@/lib/types';
import {
  IMAGE_TOOLS,
  PDF_TOOLS,
  STUDENT_KIT_TOOLS,
  groupToolsBySpace,
} from '@/lib/tools-registry';
import { SqueezeLogo } from './SqueezeLogo';
import { useTheme } from './ThemeProvider';
import { useMotionPhysics } from './motion/SmoothScrollProvider';
import { CommandPaletteModal } from './CommandPaletteModal';

interface NavbarProps {
  onOpenSettings?: () => void;
  onSelectFormat?: (targetFormat: SupportedFormat) => void;
}

type DesktopMenu = 'pdf' | 'student' | 'image' | null;

export function Navbar({ onOpenSettings, onSelectFormat }: NavbarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const motion = useMotionPhysics();
  const [openMenu, setOpenMenu] = useState<DesktopMenu>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  const activeSection: DesktopMenu = pathname?.startsWith('/pdf') || pathname === '/tools/image-to-pdf'
    ? 'pdf'
    : pathname?.startsWith('/student') || pathname === '/tools/zip'
    ? 'student'
    : pathname?.startsWith('/compress') || pathname?.startsWith('/convert') || pathname === '/tools/image-to-prompt'
    ? 'image'
    : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const topImageTools = [
    ...IMAGE_TOOLS.filter((t) => t.group === 'compress'),
    ...IMAGE_TOOLS.filter((t) => t.group === 'convert').slice(0, 4),
    ...IMAGE_TOOLS.filter((t) => t.group === 'more'),
  ];

  const groupedDesktopMenu = openMenu
    ? groupToolsBySpace(
        openMenu === 'pdf'
          ? PDF_TOOLS
          : openMenu === 'student'
          ? STUDENT_KIT_TOOLS
          : topImageTools
      )
    : [];

  const closeAllMenus = () => {
    setOpenMenu(null);
    setMobileOpen(false);
  };

  return (
    <>
      <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-4 pointer-events-none">
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="max-w-5xl mx-auto pointer-events-auto relative"
        >
          <div className="h-14 px-3 sm:px-4 rounded-full studio-card bg-surface-strong/88 backdrop-blur-xl flex items-center justify-between gap-2">
            {/* Brand Link */}
            <Link
              href="/"
              onClick={closeAllMenus}
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full hover:opacity-90 active:scale-[0.98] transition-transform shrink-0"
            >
              <SqueezeLogo className="w-7 h-7" />
              <span className="font-display font-bold text-[15px] tracking-tight text-ink">
                Squeeze
              </span>
            </Link>

            {/* Desktop Categorized Menu Triggers */}
            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                aria-expanded={openMenu === 'pdf'}
                onClick={() => setOpenMenu((m) => (m === 'pdf' ? null : 'pdf'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold transition-colors active:scale-[0.98] ${
                  openMenu === 'pdf' || activeSection === 'pdf'
                    ? 'bg-primary-soft text-primary'
                    : 'text-ink-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF Tools</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openMenu === 'pdf' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                aria-expanded={openMenu === 'student'}
                onClick={() => setOpenMenu((m) => (m === 'student' ? null : 'student'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold transition-colors active:scale-[0.98] ${
                  openMenu === 'student' || activeSection === 'student'
                    ? 'bg-primary-soft text-primary'
                    : 'text-ink-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Exam &amp; Portal</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openMenu === 'student' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                aria-expanded={openMenu === 'image'}
                onClick={() => setOpenMenu((m) => (m === 'image' ? null : 'image'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold transition-colors active:scale-[0.98] ${
                  openMenu === 'image' || activeSection === 'image'
                    ? 'bg-primary-soft text-primary'
                    : 'text-ink-muted hover:text-ink hover:bg-surface'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Image Tools</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    openMenu === 'image' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <Link
                href="/learn"
                onClick={closeAllMenus}
                className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition-colors active:scale-[0.98] ${
                  pathname?.startsWith('/learn')
                    ? 'bg-primary-soft text-primary'
                    : 'text-ink-muted hover:text-ink hover:bg-surface'
                }`}
              >
                Guides
              </Link>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setPaletteOpen(true);
                }}
                aria-label="Quick search tools"
                className="inline-flex items-center gap-2 h-9 px-3 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong text-[12px] font-medium text-ink-muted hover:text-ink active:scale-[0.98] transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Find tool</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-surface-strong text-[10px] font-mono text-ink-subtle border border-edge">
                  ⌘K
                </kbd>
              </button>

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenSettings();
                  }}
                  aria-label="Conversion options"
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong text-[12px] font-semibold text-ink-muted hover:text-ink active:scale-[0.98] transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Options</span>
                </button>
              )}

              {motion && (
                <button
                  type="button"
                  onClick={motion.toggleReducedMotion}
                  aria-pressed={motion.reducedMotion}
                  aria-label={
                    motion.reducedMotion
                      ? 'Reduced motion enabled — click to restore subtle background motion'
                      : 'Reduce motion — pause subtle background shader and smooth scroll'
                  }
                  title={motion.reducedMotion ? 'Motion paused' : 'Reduce motion'}
                  className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-full border text-[11px] font-semibold active:scale-[0.97] transition-colors ${
                    motion.reducedMotion
                      ? 'bg-primary-soft border-primary-border text-primary'
                      : 'bg-surface hover:bg-surface-strong border-edge hover:border-edge-strong text-ink-muted hover:text-ink'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      motion.reducedMotion ? 'bg-primary' : 'bg-ink-subtle'
                    }`}
                  />
                  <span className="hidden lg:inline">
                    {motion.reducedMotion ? 'Calm UI' : 'Motion'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-9 h-9 rounded-full bg-surface hover:bg-surface-strong border border-edge hover:border-edge-strong flex items-center justify-center text-ink-muted hover:text-ink active:scale-[0.97] transition-colors"
              >
                {mounted && theme === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="md:hidden w-9 h-9 rounded-full bg-surface hover:bg-surface-strong border border-edge flex items-center justify-center text-ink active:scale-[0.97]"
              >
                {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Desktop Category Popover grouped by student space */}
          {openMenu && (
            <div className="hidden md:block absolute left-1/2 -translate-x-1/2 mt-2.5 w-[min(660px,94vw)] studio-tray bg-surface-strong/95 backdrop-blur-xl shadow-2xl tab-panel-enter">
              <div className="studio-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-edge pb-2.5">
                  <div>
                    <p className="text-[13px] font-bold text-ink">
                      {openMenu === 'pdf'
                        ? 'PDF Tools'
                        : openMenu === 'student'
                        ? 'Exam & Portal Tools'
                        : 'Image Tools'}
                    </p>
                    <p className="text-[12px] text-ink-muted">
                      {openMenu === 'pdf'
                        ? 'Shrink, combine, split, and sign study PDFs.'
                        : openMenu === 'student'
                        ? 'Exam photo presets, lecture handouts, notes, and scans.'
                        : 'Shrink photos, switch formats, or turn images into prompts.'}
                    </p>
                  </div>
                  <Link
                    href="/#tools"
                    onClick={closeAllMenus}
                    className="text-[12px] font-semibold text-primary hover:underline whitespace-nowrap"
                  >
                    See all tools →
                  </Link>
                </div>

                <div className="space-y-4">
                  {groupedDesktopMenu.map((group) => (
                    <div key={group.space} className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-subtle px-0.5">
                        {group.space}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {group.items.map((tool) => {
                          const isCurrent = pathname === tool.href;
                          return (
                            <Link
                              key={tool.id}
                              href={tool.href}
                              onClick={closeAllMenus}
                              className={`studio-tile p-3 hover:bg-surface-strong hover:border-edge-strong transition-colors flex items-start justify-between gap-2 group ${
                                isCurrent ? 'border-primary/60 bg-primary-soft' : ''
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[13px] font-semibold text-ink group-hover:text-primary transition-colors">
                                  {tool.title}
                                </p>
                                <p className="text-[11px] text-ink-muted line-clamp-1 mt-0.5">
                                  {tool.shortTitle}
                                </p>
                              </div>
                              {tool.badge && (
                                <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-soft text-primary">
                                  {tool.badge}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Drawer */}
          {mobileOpen && (
            <div className="md:hidden mt-2.5 studio-tray bg-surface-strong/98 backdrop-blur-xl shadow-2xl tab-panel-enter max-h-[78vh] overflow-y-auto">
              <div className="studio-card p-4 space-y-5">
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-primary px-1">
                    Image Tools
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {topImageTools.map((tool) => (
                      <Link
                        key={tool.id}
                        href={tool.href}
                        onClick={closeAllMenus}
                        className={`studio-tile px-3 py-2.5 text-[13px] font-semibold hover:text-primary ${
                          pathname === tool.href ? 'text-primary border-primary/50' : 'text-ink'
                        }`}
                      >
                        {tool.shortTitle}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-primary px-1">
                    PDF Tools
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PDF_TOOLS.map((tool) => (
                      <Link
                        key={tool.id}
                        href={tool.href}
                        onClick={closeAllMenus}
                        className={`studio-tile px-3 py-2.5 text-[13px] font-medium hover:text-primary ${
                          pathname === tool.href ? 'text-primary font-semibold border-primary/50' : 'text-ink'
                        }`}
                      >
                        {tool.title}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-primary px-1">
                    Exam &amp; Portal Tools
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STUDENT_KIT_TOOLS.map((tool) => (
                      <Link
                        key={tool.id}
                        href={tool.href}
                        onClick={closeAllMenus}
                        className={`studio-tile px-3 py-2.5 text-[13px] font-medium hover:text-primary ${
                          pathname === tool.href ? 'text-primary font-semibold border-primary/50' : 'text-ink'
                        }`}
                      >
                        {tool.title}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-edge flex items-center justify-between">
                  <Link
                    href="/learn"
                    onClick={closeAllMenus}
                    className="text-[13px] font-semibold text-ink hover:text-primary px-1 py-1"
                  >
                    Read Study Guides →
                  </Link>
                  <Link
                    href="/about"
                    onClick={closeAllMenus}
                    className="text-[13px] font-medium text-ink-muted px-1 py-1"
                  >
                    About
                  </Link>
                </div>
              </div>
            </div>
          )}
        </nav>
      </header>

      <CommandPaletteModal
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectFormat={onSelectFormat}
        onOpenSettings={onOpenSettings}
      />
    </>
  );
}
