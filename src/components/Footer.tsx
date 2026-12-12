'use client';

import React from 'react';
import Link from 'next/link';
import { SEO_COMPRESS_FORMATS } from '@/lib/constants';
import { SqueezeLogo } from './SqueezeLogo';
import { GithubIcon } from './SocialIcons';

export function Footer() {
  return (
    <footer className="w-full border-t border-edge bg-surface-raised/60 backdrop-blur-md pt-14 pb-16 text-xs text-ink-subtle">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Trust Chips */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-10 border-b border-edge">
          <Link
            href="/security"
            className="group rounded-xl border border-edge bg-[var(--glass-surface)] p-4 hover:border-secondary-border hover:bg-secondary-soft transition-all block"
          >
            <p className="font-medium text-ink text-sm group-hover:text-secondary transition-colors">
              Private &amp; open source &rarr;
            </p>
            <p className="mt-1 text-ink-muted text-xs leading-relaxed">
              Files process 100% on your device with zero uploads. Read our security guarantee.
            </p>
          </Link>
          <div className="rounded-xl border border-edge bg-[var(--glass-surface)] p-4">
            <p className="font-medium text-ink text-sm">Fast processing</p>
            <p className="mt-1 text-ink-muted text-xs leading-relaxed">
              Runs on your browser&apos;s built-in capabilities. Multiple files at once.
            </p>
          </div>
          <div className="rounded-xl border border-edge bg-[var(--glass-surface)] p-4">
            <p className="font-medium text-ink text-sm">Completely free</p>
            <p className="mt-1 text-ink-muted text-xs leading-relaxed">
              No account needed. No file size limits. No watermarks.
            </p>
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 py-10 border-b border-edge">
          {/* Col 1: Popular Converters */}
          <div>
            <p className="font-medium text-ink text-[11px] uppercase tracking-wider mb-3">
              Converters
            </p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/convert/png-to-ico" className="hover:text-primary transition-colors">
                  PNG to ICO
                </Link>
              </li>
              <li>
                <Link href="/convert/svg-to-png" className="hover:text-primary transition-colors">
                  SVG to PNG
                </Link>
              </li>
              <li>
                <Link href="/convert/jpg-to-webp" className="hover:text-primary transition-colors">
                  JPG to WebP
                </Link>
              </li>
              <li>
                <Link href="/convert/png-to-svg" className="hover:text-primary transition-colors">
                  PNG to SVG
                </Link>
              </li>
              <li>
                <Link href="/convert/webp-to-jpg" className="hover:text-primary transition-colors">
                  WebP to JPG
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 2: Compressors */}
          <div>
            <p className="font-medium text-ink text-[11px] uppercase tracking-wider mb-3">
              Compression
            </p>
            <ul className="space-y-2 text-ink-muted">
              {SEO_COMPRESS_FORMATS.map((cf) => (
                <li key={cf.format}>
                  <Link href={`/compress/${cf.format}`} className="hover:text-primary transition-colors">
                    Compress {cf.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Resources & Guides */}
          <div>
            <p className="font-medium text-ink text-[11px] uppercase tracking-wider mb-3">
              Guides &amp; Specs
            </p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/learn" className="hover:text-primary transition-colors">
                  Learn Hub
                </Link>
              </li>
              <li>
                <Link href="/learn/what-is-webp" className="hover:text-primary transition-colors">
                  What is WebP?
                </Link>
              </li>
              <li>
                <Link href="/learn/what-is-png" className="hover:text-primary transition-colors">
                  What is PNG?
                </Link>
              </li>
              <li>
                <Link href="/learn/what-is-ico" className="hover:text-primary transition-colors">
                  Favicon.ico Guide
                </Link>
              </li>
              <li>
                <Link href="/learn/what-is-ssim-image-quality" className="hover:text-primary transition-colors">
                  SSIM Compression
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Open Source & Community */}
          <div>
            <p className="font-medium text-ink text-[11px] uppercase tracking-wider mb-3">
              Open Source
            </p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors inline-flex items-center gap-1.5"
                >
                  <GithubIcon className="h-3 w-3" />
                  <span>GitHub Repository</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Report an Issue
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze/pulls"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Contribute Code
                </a>
              </li>
              <li>
                <a
                  href="https://www.npmjs.com/package/trysqueeze"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors inline-flex items-center gap-1.5"
                >
                  <span className="font-mono text-[10px] text-secondary font-bold">npm</span>
                  <span>trysqueeze Package</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze/blob/main/LICENSE"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  MIT License
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Trust & Legal */}
          <div>
            <p className="font-medium text-ink text-[11px] uppercase tracking-wider mb-3">
              Trust &amp; Legal
            </p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/about" className="hover:text-primary transition-colors">
                  About Squeeze
                </Link>
              </li>
              <li>
                <Link href="/security" className="hover:text-secondary transition-colors text-secondary font-medium">
                  Security Guarantee
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-primary transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright & brand signature */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-ink-subtle">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <SqueezeLogo size={13} />
            </div>
            <span className="font-semibold text-ink">Squeeze</span>
            <span className="text-ink-subtle">&bull;</span>
            <span className="text-ink-subtle">&copy; 2026 Squeeze. In-Browser Processing Studio.</span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/taoqeersarwerco-arch/Squeeze"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-edge bg-surface-subtle hover:bg-surface-hover hover:border-edge-strong text-ink-muted hover:text-ink transition"
              title="Star and view Squeeze source on GitHub"
            >
              <GithubIcon className="h-3.5 w-3.5" />
              <span className="text-[11px] font-medium">GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
