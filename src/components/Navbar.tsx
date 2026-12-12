'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Sliders, Menu, X, ChevronDown, ArrowRight, Sun, Moon, Command } from 'lucide-react';
import { SEO_CONVERSION_PAIRS, SEO_COMPRESS_FORMATS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';
import { SqueezeLogo } from './SqueezeLogo';
import { GithubIcon } from './SocialIcons';
import { useTheme } from './ThemeProvider';
import { CommandPaletteModal } from './CommandPaletteModal';

interface NavbarProps {
  onOpenSettings?: () => void;
  onSelectFormat?: (format: SupportedFormat) => void;
}

export function Navbar({ onOpenSettings, onSelectFormat }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'convert' | 'compress' | null>(null);
  const [activeMenu, setActiveMenu] = useState<'convert' | 'compress' | null>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const navContainerRef = useRef<HTMLElement | null>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { theme, toggleTheme, mounted } = useTheme();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handlePointerDownOutside = (e: MouseEvent | TouchEvent) => {
      if (navContainerRef.current && !navContainerRef.current.contains(e.target as Node)) {
        setIsPinned(false);
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDownOutside);
    document.addEventListener('touchstart', handlePointerDownOutside);
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
      document.removeEventListener('touchstart', handlePointerDownOutside);
    };
  }, []);

  const handleMouseEnter = (menu: 'convert' | 'compress') => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsPinned(false);
    setActiveMenu(menu);
  };

  const handleMouseLeave = () => {
    if (isPinned) return;
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 220);
  };

  const toggleDropdownClick = (menu: 'convert' | 'compress') => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    if (activeMenu === menu && isPinned) {
      setIsPinned(false);
      setActiveMenu(null);
    } else {
      setIsPinned(true);
      setActiveMenu(menu);
    }
  };

  const closeDropdown = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    setIsPinned(false);
    setActiveMenu(null);
    setMobileOpen(false);
  };

  return (
    <>
      <header className="sticky top-4 z-40 w-full px-4 sm:px-6 pointer-events-none">
        <div
          className="relative mx-auto flex h-12 max-w-5xl items-center justify-between rounded-2xl border border-primary-border/60 bg-surface-overlay backdrop-blur-2xl px-3.5 sm:px-5 pointer-events-auto"
          style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
        >
          {/* Specular top edge */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

          {/* Brand + Live Studio Status */}
          <div className="flex items-center gap-2.5">
            <Link href="/" onClick={closeDropdown} className="flex items-center gap-2.5 group">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm group-hover:bg-primary-hover transition-all">
                <SqueezeLogo size={15} />
              </div>
              <span className="font-display font-bold text-[15px] tracking-tight text-ink group-hover:text-primary transition-colors">
                Squeeze
              </span>
            </Link>

            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-secondary-border bg-secondary-soft px-2.5 py-0.5 text-[11px] font-medium text-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              On-Device Studio
            </span>
          </div>

          {/* Desktop Nav */}
          <nav ref={navContainerRef} className="hidden md:flex items-center gap-1 text-[13px] font-medium text-ink-muted">
            {/* Convert Flyout */}
            <div
              className="relative group/convert"
              onMouseEnter={() => handleMouseEnter('convert')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                onClick={() => toggleDropdownClick('convert')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                  activeMenu === 'convert'
                    ? 'text-primary bg-primary-soft'
                    : 'hover:text-ink hover:bg-surface-hover group-hover/convert:text-ink group-hover/convert:bg-surface-hover'
                }`}
              >
                <span>Convert</span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-200 group-hover/convert:rotate-180 ${
                    activeMenu === 'convert' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div
                className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-[600px] max-w-[90vw] z-50 transition-all duration-150 ${
                  activeMenu === 'convert'
                    ? 'block opacity-100 pointer-events-auto'
                    : 'hidden group-hover/convert:block group-hover/convert:opacity-100 group-hover/convert:pointer-events-auto'
                }`}
              >
                <div className="absolute -top-2 left-0 right-0 h-4 bg-transparent pointer-events-auto" />
                <div
                  className="rounded-2xl border border-edge-strong bg-surface-overlay backdrop-blur-2xl p-5 space-y-4"
                  style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow-strong)' }}
                >
                  <div className="flex items-center justify-between pb-3 border-b border-edge">
                    <div>
                      <p className="text-xs font-semibold text-ink">Image Conversion Pairs</p>
                      <p className="text-[11px] text-ink-muted">Instant in-browser format conversion</p>
                    </div>
                    <Link
                      href="/"
                      onClick={closeDropdown}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:text-primary-hover transition"
                    >
                      <span>Studio Cockpit</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {SEO_CONVERSION_PAIRS.map((pair) => (
                      <Link
                        key={`${pair.from}-${pair.to}`}
                        href={`/convert/${pair.from}-to-${pair.to}`}
                        onClick={closeDropdown}
                        className="group/item flex items-center justify-between p-2 rounded-lg border border-edge bg-surface-subtle hover:bg-surface-hover hover:border-primary-border transition-all"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-xs font-medium text-ink-muted group-hover/item:text-ink">
                            <span className="uppercase">{pair.from}</span>
                            <span className="text-ink-subtle">&rarr;</span>
                            <span className="uppercase text-primary font-semibold">{pair.to}</span>
                          </div>
                          <p className="text-[10px] text-ink-subtle truncate mt-0.5">
                            {pair.to === 'ico' ? 'Favicon' : pair.to === 'svg' ? 'Vector trace' : 'Convert'}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Compress Flyout */}
            <div
              className="relative group/compress"
              onMouseEnter={() => handleMouseEnter('compress')}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                onClick={() => toggleDropdownClick('compress')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                  activeMenu === 'compress'
                    ? 'text-primary bg-primary-soft'
                    : 'hover:text-ink hover:bg-surface-hover group-hover/compress:text-ink group-hover/compress:bg-surface-hover'
                }`}
              >
                <span>Compress</span>
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-200 group-hover/compress:rotate-180 ${
                    activeMenu === 'compress' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div
                className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-[340px] z-50 transition-all duration-150 ${
                  activeMenu === 'compress'
                    ? 'block opacity-100 pointer-events-auto'
                    : 'hidden group-hover/compress:block group-hover/compress:opacity-100 group-hover/compress:pointer-events-auto'
                }`}
              >
                <div className="absolute -top-2 left-0 right-0 h-4 bg-transparent pointer-events-auto" />
                <div
                  className="rounded-2xl border border-edge-strong bg-surface-overlay backdrop-blur-2xl p-4 space-y-2"
                  style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow-strong)' }}
                >
                  <div className="pb-2 mb-1 border-b border-edge">
                    <p className="text-xs font-semibold text-ink">Lossless &amp; Smart Compression</p>
                    <p className="text-[11px] text-ink-muted">Shrink file size with zero upload</p>
                  </div>

                  {SEO_COMPRESS_FORMATS.map((cf) => (
                    <Link
                      key={cf.format}
                      href={`/compress/${cf.format}`}
                      onClick={closeDropdown}
                      className="group/item flex items-center justify-between p-2.5 rounded-xl border border-edge bg-surface-subtle hover:bg-surface-hover hover:border-primary-border transition-all"
                    >
                      <div>
                        <p className="text-xs font-semibold text-ink group-hover/item:text-primary transition-colors">
                          Compress {cf.name}
                        </p>
                        <p className="text-[10px] text-ink-subtle mt-0.5">
                          {cf.format === 'jpg'
                            ? 'Perceptual photo shrinkage'
                            : cf.format === 'png'
                            ? 'Transparent graphic squeeze'
                            : 'High performance web images'}
                        </p>
                      </div>
                      <ArrowRight className="h-3 w-3 text-ink-subtle group-hover/item:text-primary transition-colors" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Learn */}
            <Link
              href="/learn"
              onClick={closeDropdown}
              className="px-3 py-1.5 rounded-lg hover:text-ink hover:bg-surface-hover transition-colors duration-150"
            >
              Learn
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Command Palette ⌘K Trigger */}
            <button
              type="button"
              onClick={() => setIsPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface-raised px-2.5 py-1 text-xs font-mono text-ink-muted hover:text-ink hover:border-edge-strong transition cursor-pointer"
              aria-label="Open quick command palette"
              title="Quick Jump (Ctrl/Cmd + K)"
            >
              <Command className="h-3 w-3 text-primary" />
              <span>K</span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-center h-8 w-8 rounded-lg border border-edge bg-surface-subtle text-ink-muted hover:bg-surface-hover hover:border-edge-strong hover:text-ink transition-all duration-150 cursor-pointer"
              aria-label={mounted && theme === 'dark' ? 'Switch to Warm Paper theme' : 'Switch to Graphite Dark theme'}
              title={mounted && theme === 'dark' ? 'Switch to Warm Paper theme' : 'Switch to Graphite Dark theme'}
            >
              {mounted && theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>

            {/* GitHub Repo Link */}
            <a
              href="https://github.com/taoqeersarwerco-arch/Squeeze"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-edge bg-surface-subtle px-2.5 py-1.5 text-[13px] font-medium text-ink-muted hover:bg-surface-hover hover:border-edge-strong hover:text-ink transition-all duration-150 cursor-pointer"
              aria-label="View Squeeze repository on GitHub"
              title="Star Squeeze on GitHub"
            >
              <GithubIcon className="h-3.5 w-3.5" />
              <span className="hidden lg:inline text-xs">Star</span>
            </a>

            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                type="button"
                className="flex items-center gap-1.5 rounded-lg border border-edge bg-surface-subtle px-3 py-1.5 text-[13px] font-medium text-ink-muted hover:bg-surface-hover hover:border-edge-strong hover:text-ink transition-all duration-150 cursor-pointer"
                aria-label="Conversion settings"
              >
                <Sliders className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </button>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden flex items-center justify-center h-8 w-8 rounded-lg border border-edge bg-surface-subtle text-ink-muted hover:text-ink transition cursor-pointer"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>

          {/* Mobile dropdown */}
          {mobileOpen && (
            <div
              className="absolute top-full left-0 right-0 mt-2 rounded-2xl border border-edge-strong bg-surface-overlay backdrop-blur-2xl p-3 md:hidden max-h-[80vh] overflow-y-auto space-y-2"
              style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow-strong)' }}
            >
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setIsPaletteOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-edge bg-surface-subtle text-xs font-medium text-ink"
              >
                <span className="flex items-center gap-2">
                  <Command className="h-3.5 w-3.5 text-primary" />
                  Quick Jump Tools
                </span>
                <span className="font-mono text-[11px] text-ink-subtle">⌘K</span>
              </button>

              <div className="rounded-xl border border-edge bg-surface-subtle p-2">
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === 'convert' ? null : 'convert')}
                  className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-semibold text-ink"
                >
                  <span>Convert ({SEO_CONVERSION_PAIRS.length} formats)</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${mobileSection === 'convert' ? 'rotate-180' : ''}`} />
                </button>
                {mobileSection === 'convert' && (
                  <div className="grid grid-cols-2 gap-1.5 pt-2 mt-2 border-t border-edge">
                    {SEO_CONVERSION_PAIRS.map((pair) => (
                      <Link
                        key={`${pair.from}-${pair.to}`}
                        href={`/convert/${pair.from}-to-${pair.to}`}
                        onClick={() => setMobileOpen(false)}
                        className="px-2 py-1.5 rounded-lg text-[11px] text-ink-muted bg-surface hover:text-ink hover:bg-surface-hover border border-edge"
                      >
                        <span className="uppercase font-medium">{pair.from}</span> &rarr;{' '}
                        <span className="uppercase font-bold text-primary">{pair.to}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-edge bg-surface-subtle p-2">
                <button
                  type="button"
                  onClick={() => setMobileSection(mobileSection === 'compress' ? null : 'compress')}
                  className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-semibold text-ink"
                >
                  <span>Compress ({SEO_COMPRESS_FORMATS.length} tools)</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${mobileSection === 'compress' ? 'rotate-180' : ''}`} />
                </button>
                {mobileSection === 'compress' && (
                  <div className="space-y-1 pt-2 mt-2 border-t border-edge">
                    {SEO_COMPRESS_FORMATS.map((cf) => (
                      <Link
                        key={cf.format}
                        href={`/compress/${cf.format}`}
                        onClick={() => setMobileOpen(false)}
                        className="block px-2.5 py-1.5 rounded-lg text-xs text-ink-muted bg-surface hover:text-ink hover:bg-surface-hover border border-edge"
                      >
                        Compress {cf.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/learn"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover"
              >
                Learn
              </Link>

              <a
                href="https://github.com/taoqeersarwerco-arch/Squeeze"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover border-t border-edge pt-2"
              >
                <div className="flex items-center gap-2">
                  <GithubIcon className="h-3.5 w-3.5 text-ink-subtle" />
                  <span>GitHub Repository</span>
                </div>
                <ArrowRight className="h-3 w-3 text-ink-subtle" />
              </a>
            </div>
          )}
        </div>
      </header>

      <CommandPaletteModal
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelectFormat={onSelectFormat}
        onOpenSettings={onOpenSettings}
      />
    </>
  );
}
