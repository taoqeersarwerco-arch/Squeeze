'use client';

import {
  extractPreflightNotices,
  type PdfPreflightNoticesState,
} from '@/components/pdf/PdfUnlockCard';
import { preflightPdf, unlockPdfWithPassword } from './pdf-preflight';

export type PreparedPdfOutcome =
  | {
      status: 'ready';
      file: File;
      pageCount: number;
      notices: PdfPreflightNoticesState;
    }
  | {
      status: 'needs-password';
      fileName: string;
      encryptedBytes: Uint8Array;
      hasDigitalSignatures: boolean;
    }
  | {
      status: 'corrupt';
      reason: string;
    };

/**
 * Runs P0-2 PDF preflight on a dropped File:
 * - Corrupt / non-PDF fails fast with plain reason.
 * - User-password encrypted returns 'needs-password' so UI renders inline unlock.
 * - Owner-password-restricted PDF is unlocked transparently in-browser so pdf-lib never writes ciphertext.
 * - Signed PDFs (/SigFlags) and large PDFs (>40 pages) populate clear UI warnings.
 */
export async function inspectAndPreparePdf(
  picked: File,
  options?: { softPageLimit?: number }
): Promise<PreparedPdfOutcome> {
  const pre = await preflightPdf(picked, options);

  if (pre.kind === 'corrupt') {
    return { status: 'corrupt', reason: pre.reason };
  }

  if (pre.kind === 'encrypted') {
    return {
      status: 'needs-password',
      fileName: picked.name,
      encryptedBytes: pre.bytes,
      hasDigitalSignatures: pre.hasDigitalSignatures,
    };
  }

  const notices = extractPreflightNotices(pre);

  if (pre.hadOwnerRestrictionsDropped) {
    // Rebuild clean unencrypted PDF from unlocked empty-password render so pdf-lib never copies ciphertext streams
    const unlocked = await unlockPdfWithPassword(pre.bytes, '');
    const unlockedFile = new File([new Uint8Array(unlocked.bytes)], picked.name, {
      type: 'application/pdf',
    });
    return {
      status: 'ready',
      file: unlockedFile,
      pageCount: unlocked.pageCount,
      notices,
    };
  }

  return {
    status: 'ready',
    file: picked,
    pageCount: pre.pageCount,
    notices,
  };
}
