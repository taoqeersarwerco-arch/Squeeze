'use client';

import { markModelReady, type LocalModelId } from '../model-cache';
import { beginWorkerJob } from '../perf/motion-budget';
import { trackToolEvent } from '../analytics';

export type OcrLanguage = 'eng' | 'hin' | 'ben';

export interface OcrProgressUpdate {
  phase: 'downloading' | 'preparing' | 'reading';
  percent?: number;
}

export interface OcrStructuredResult {
  text: string;
  lowConfidenceWords: string[];
}

export function getOcrModelIdForLanguage(lang: OcrLanguage): LocalModelId {
  if (lang === 'hin') return 'tesseract-hin';
  if (lang === 'ben') return 'tesseract-ben';
  return 'tesseract-eng';
}

function normalizeParagraphs(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Runs Tesseract.js using self-hosted worker & WASM files (/workers/tesseract/)
 * so third-party JavaScript never runs from an external CDN under strict CSP.
 */
export async function recognizeTextWithMeta(
  imageInput: File | Blob,
  lang: OcrLanguage = 'eng',
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<OcrStructuredResult> {
  const endJob = beginWorkerJob();
  const modelId = getOcrModelIdForLanguage(lang);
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
    markModelReady(modelId);
    trackToolEvent({ event: 'model_download_completed', tool: modelId });

    const dataObj = res.data as {
      text: string;
      blocks?: Array<{
        paragraphs?: Array<{
          lines?: Array<{
            words?: Array<{ text?: string; confidence?: number }>;
          }>;
        }>;
      }> | null;
      words?: Array<{ text?: string; confidence?: number }>;
    };

    const collectedWords: Array<{ text?: string; confidence?: number }> = [];
    if (Array.isArray(dataObj.words)) {
      collectedWords.push(...dataObj.words);
    } else if (Array.isArray(dataObj.blocks)) {
      for (const blk of dataObj.blocks) {
        for (const para of blk.paragraphs ?? []) {
          for (const line of para.lines ?? []) {
            collectedWords.push(...(line.words ?? []));
          }
        }
      }
    }

    const unclearSet = new Set<string>();
    for (const w of collectedWords) {
      const cleaned = (w.text || '').trim();
      if (
        cleaned.length >= 2 &&
        typeof w.confidence === 'number' &&
        w.confidence > 0 &&
        w.confidence < 72
      ) {
        unclearSet.add(cleaned);
        if (unclearSet.size >= 12) break;
      }
    }

    return {
      text: normalizeParagraphs(dataObj.text || ''),
      lowConfidenceWords: Array.from(unclearSet),
    };
  } finally {
    await worker.terminate();
    endJob();
  }
}

export async function recognizeTextLocally(
  imageInput: File | Blob,
  lang: OcrLanguage = 'eng',
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<string> {
  const out = await recognizeTextWithMeta(imageInput, lang, onProgress);
  return out.text;
}
