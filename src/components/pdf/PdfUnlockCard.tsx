'use client';

import React, { useState } from 'react';
import { AlertTriangle, KeyRound, Loader2, ShieldAlert } from 'lucide-react';
import { unlockPdfWithPassword, type PdfPreflight } from '@/lib/pdf/pdf-preflight';

export interface PdfPreflightNoticesState {
  ownerRestrictionNote?: string;
  signedWarning?: string;
  largeBatchWarning?: string;
}

export function extractPreflightNotices(pre: PdfPreflight): PdfPreflightNoticesState {
  if (pre.kind === 'corrupt' || pre.kind === 'encrypted') return {};
  return {
    ownerRestrictionNote: pre.hadOwnerRestrictionsDropped
      ? 'This PDF had printing/copying restrictions — the unlocked copy will remove those restrictions.'
      : undefined,
    signedWarning: pre.hasDigitalSignatures
      ? 'This PDF contains a digital signature. Saving edits or re-encoding will invalidate the existing signature.'
      : undefined,
    largeBatchWarning:
      pre.kind === 'too-large'
        ? `Large PDF (${pre.pageCount} pages) — Squeeze will process it sequentially to protect device memory.`
        : undefined,
  };
}

export function PdfPreflightNotices({
  notices,
}: {
  notices: PdfPreflightNoticesState;
}) {
  if (
    !notices.ownerRestrictionNote &&
    !notices.signedWarning &&
    !notices.largeBatchWarning
  ) {
    return null;
  }

  return (
    <div className="space-y-2">
      {notices.signedWarning && (
        <div className="studio-tile p-3.5 border-[var(--warning-border)] bg-[var(--warning-soft)] flex items-start gap-2.5 text-[12px] text-ink">
          <ShieldAlert className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
          <span>{notices.signedWarning}</span>
        </div>
      )}
      {notices.ownerRestrictionNote && (
        <div className="studio-tile p-3.5 border-primary-border bg-primary-soft flex items-start gap-2.5 text-[12px] text-ink">
          <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>{notices.ownerRestrictionNote}</span>
        </div>
      )}
      {notices.largeBatchWarning && (
        <div className="studio-tile p-3.5 border-edge bg-surface flex items-start gap-2.5 text-[12px] text-ink-muted">
          <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>{notices.largeBatchWarning}</span>
        </div>
      )}
    </div>
  );
}

interface PdfPasswordPromptProps {
  fileName: string;
  encryptedBytes: Uint8Array;
  hasDigitalSignatures?: boolean;
  onUnlocked: (unlockedFile: File, notices: PdfPreflightNoticesState) => void;
  onCancel: () => void;
}

export function PdfPasswordPrompt({
  fileName,
  encryptedBytes,
  hasDigitalSignatures,
  onUnlocked,
  onCancel,
}: PdfPasswordPromptProps) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    setErrMsg('');
    setBusy(true);
    setProgress('Unlocking PDF on your device...');
    try {
      const unlocked = await unlockPdfWithPassword(encryptedBytes, password, {
        onProgress: (done, total) => setProgress(`Unlocking page ${done} of ${total}...`),
      });
      const unlockedFile = new File([new Uint8Array(unlocked.bytes)], fileName, {
        type: 'application/pdf',
      });
      onUnlocked(unlockedFile, {
        ownerRestrictionNote:
          'Unlocked cleanly in this tab — the saved PDF will be unencrypted.',
        signedWarning: hasDigitalSignatures
          ? 'This PDF contains a digital signature. Rebuilding an unlocked copy removes or invalidates the existing signature.'
          : undefined,
      });
    } catch {
      setErrMsg("That password didn't match, or this PDF couldn't be unlocked.");
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  return (
    <div className="studio-tray">
      <form onSubmit={handleUnlock} className="studio-card p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary shrink-0">
            <KeyRound className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h3 className="text-[15px] font-bold text-ink">
              &ldquo;{fileName}&rdquo; is password-protected
            </h3>
            <p className="text-[12px] text-ink-muted">
              The password stays in this tab. The unlocked copy is rebuilt on your device.
            </p>
          </div>
        </div>

        {hasDigitalSignatures && (
          <div className="studio-tile p-3 border-[var(--warning-border)] bg-[var(--warning-soft)] text-[12px] text-ink">
            Note: this file has a digital signature. Rebuilding an unlocked copy will invalidate the existing signature.
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter PDF password..."
            aria-label="PDF password"
            autoFocus
            className="flex-1 h-10 px-3.5 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] text-ink focus:outline-none focus:border-primary/60"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy || !password}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold disabled:opacity-50"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{busy ? progress || 'Unlocking...' : 'Unlock PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="h-10 px-4 rounded-full bg-surface border border-edge text-[12px] font-semibold text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </div>

        {errMsg && (
          <p className="text-[12px] font-medium text-[var(--danger)]">{errMsg}</p>
        )}
      </form>
    </div>
  );
}
