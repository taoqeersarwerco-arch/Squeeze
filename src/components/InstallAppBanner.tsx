'use client';

import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'squeeze-install-dismissed';

/**
 * Surfaces an install prompt only after the user has completed at least one conversion
 * (moment of demonstrated value) rather than nagging on page load.
 */
export function InstallAppBanner({ show }: { show: boolean }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      try {
        if (localStorage.getItem(DISMISS_KEY) === '1') return;
      } catch {}
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (!show || !deferredPrompt || dismissed) {
    return null;
  }

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted' || res.outcome === 'dismissed') {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {}
  };

  return (
    <div className="studio-tile p-3.5 flex items-center justify-between gap-3 text-[12px]">
      <div className="min-w-0">
        <p className="font-bold text-ink">Install Squeeze on this device</p>
        <p className="text-ink-muted">
          Works offline for exam photos, signatures, and PDF tools without using data.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground font-semibold"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="w-7 h-7 rounded-full hover:bg-surface-strong flex items-center justify-center text-ink-muted hover:text-ink"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
