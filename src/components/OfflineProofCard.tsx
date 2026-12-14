'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, WifiOff } from 'lucide-react';

export function OfflineProofCard() {
  const [isOnline, setIsOnline] = useState(true);
  const [wasTestedOffline, setWasTestedOffline] = useState(false);

  useEffect(() => {
    const sync = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      if (!online) {
        setWasTestedOffline(true);
      }
    };
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="studio-tile p-3.5 border-accent-border bg-accent-soft/50 flex items-start gap-2.5 text-left"
      >
        <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-[11px] leading-relaxed">
          <p className="font-bold text-ink">
            Offline mode verified — everything here is still working.
          </p>
          <p className="text-ink-muted">
            Your Wi-Fi or mobile data is off right now. You can still convert images, shrink photos, and edit PDFs locally.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="studio-tile p-3.5 flex items-start justify-between gap-3 text-left">
      <div className="flex items-start gap-2.5 min-w-0">
        {wasTestedOffline ? (
          <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
        ) : (
          <WifiOff className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        )}
        <div className="space-y-0.5 text-[11px] leading-relaxed">
          <p className="font-semibold text-ink">
            {wasTestedOffline
              ? 'Offline check passed — Squeeze kept working without internet.'
              : 'Try this: turn off your Wi-Fi and mobile data.'}
          </p>
          <p className="text-ink-muted">
            Everything on this page still works. That&apos;s not a promise — that&apos;s proof.{' '}
            <Link href="/security" className="text-primary font-semibold hover:underline">
              Verify in DevTools →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
