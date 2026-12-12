import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, HeartHandshake } from 'lucide-react';
import { SqueezeLogo } from './SqueezeLogo';
import { GithubIcon, XTwitterIcon } from './SocialIcons';

export function Footer() {
  return (
    <footer className="section-band-soft pt-14 pb-10 px-4 mt-8">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Trust Chips Row */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {[
            { icon: Lock, label: 'Stays 100% on your device' },
            { icon: ShieldCheck, label: 'Never uploaded to a server' },
            { icon: HeartHandshake, label: 'Free & Open Source' },
          ].map(({ icon: Icon, label }) => (
            <span
              key={label}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full studio-card text-[12px] font-semibold text-ink-muted"
            >
              <Icon className="w-3.5 h-3.5 text-accent" />
              <span>{label}</span>
            </span>
          ))}
        </div>

        {/* Streamlined 3-Column Student Directory */}
        <div className="studio-tray">
          <div className="studio-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Brand Summary */}
            <div className="md:col-span-5 space-y-3">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <SqueezeLogo className="w-7 h-7" />
                <span className="font-display font-bold text-[16px] text-ink tracking-tight">
                  Squeeze
                </span>
              </Link>
              <p className="text-[13px] text-ink-muted leading-relaxed max-w-xs">
                A calm, private file toolkit built for students and everyday work—no sign-ups, no watermarks, and no server uploads.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Squeeze on GitHub"
                  className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
                >
                  <GithubIcon className="w-4 h-4" />
                </a>
                <a
                  href="https://x.com/trysqueeze"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Squeeze on X"
                  className="w-8 h-8 rounded-full bg-surface border border-edge flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
                >
                  <XTwitterIcon className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* 3 Balanced Navigation Columns */}
            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-[13px]">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
                  Tools
                </p>
                <ul className="space-y-2 text-ink-muted">
                  <li>
                    <Link href="/compress/jpg" className="hover:text-ink transition-colors">
                      Shrink JPG Photos
                    </Link>
                  </li>
                  <li>
                    <Link href="/compress/png" className="hover:text-ink transition-colors">
                      Shrink PNG Graphics
                    </Link>
                  </li>
                  <li>
                    <Link href="/convert/webp-to-jpg" className="hover:text-ink transition-colors">
                      WebP to JPG
                    </Link>
                  </li>
                  <li>
                    <Link href="/#tools" className="hover:text-ink transition-colors">
                      All PDF &amp; Image Tools
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
                  Study Guides
                </p>
                <ul className="space-y-2 text-ink-muted">
                  <li>
                    <Link href="/learn" className="hover:text-ink transition-colors">
                      All Guides
                    </Link>
                  </li>
                  <li>
                    <Link href="/learn/best-image-format-guide" className="hover:text-ink transition-colors">
                      JPG vs PNG vs WebP
                    </Link>
                  </li>
                  <li>
                    <Link href="/learn/how-to-reduce-image-size-without-losing-quality" className="hover:text-ink transition-colors">
                      Shrink Files Cleanly
                    </Link>
                  </li>
                  <li>
                    <Link href="/learn/browser-image-security" className="hover:text-ink transition-colors">
                      Device Privacy Explained
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
                  Project
                </p>
                <ul className="space-y-2 text-ink-muted">
                  <li>
                    <Link href="/about" className="hover:text-ink transition-colors">
                      About Squeeze
                    </Link>
                  </li>
                  <li>
                    <Link href="/security" className="hover:text-ink transition-colors">
                      Security
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy" className="hover:text-ink transition-colors">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="hover:text-ink transition-colors">
                      Terms &amp; Contact
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center text-[12px] text-ink-subtle">
          <p>Squeeze runs right inside your browser on desktop, tablet, or phone.</p>
        </div>
      </div>
    </footer>
  );
}
