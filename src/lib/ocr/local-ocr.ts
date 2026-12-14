'use client';

import { markModelReady } from '../model-cache';

export interface OcrProgressUpdate {
  phase: 'downloading' | 'preparing' | 'reading';
  percent?: number;
}

/**
 * Runs Tesseract.js using self-hosted worker & WASM files (/workers/tesseract/)
 * so third-party JavaScript never runs from an external CDN under strict CSP.
 * Only the traineddata language pack fetches from cdn.jsdelivr.net once and caches locally.
 */
export async function recognizeTextLocally(
  imageInput: File | Blob,
  lang: string = 'eng',
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<string> {
  const { createWorker } = await import('tesseract.js');

  const worker = await createWorker(lang, 1, {
    workerPath: '/workers/tesseract/worker.min.js',
    corePath: '/workers/tesseract',
    workerBlobURL: false,
    logger: (msg: { status?: string; progress?: number }) => {
      if (!onProgress) return;
      const pct =
        typeof msg.progress === 'number'
          ? Math.max(0, Math.min(100, Math.round(msg.progress * 100)))
          : undefined;
      if (msg.status === 'loading language traineddata') {
        onProgress({ phase: 'downloading', percent: pct });
      } else if (msg.status === 'recognizing text') {
        onProgress({ phase: 'reading', percent: pct });
      } else if (msg.status) {
        onProgress({ phase: 'preparing', percent: pct });
      }
    },
  });

  try {
    const res = await worker.recognize(imageInput);
    markModelReady('tesseract-eng');
    return res.data.text.trim();
  } finally {
    await worker.terminate();
  }
}
