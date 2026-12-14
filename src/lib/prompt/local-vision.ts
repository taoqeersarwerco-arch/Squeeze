'use client';

import { normalizeImageInputFile } from '../image/heic-decode';
import { markModelReady } from '../model-cache';
import { beginWorkerJob } from '../perf/motion-budget';
import { trackToolEvent } from '../analytics';

export interface VisionProgressUpdate {
  phase: 'downloading' | 'preparing' | 'running';
  loadedBytes?: number;
  totalBytes?: number;
  percent?: number;
}

type LoadedFlorenceBundle = {
  model: {
    generate: (args: Record<string, unknown>) => Promise<unknown>;
  };
  processor: {
    construct_prompts: (text: string | string[]) => string[];
    post_process_generation: (
      text: string,
      task: string,
      imageSize: [number, number]
    ) => Record<string, unknown>;
    tokenizer?: {
      batch_decode: (ids: unknown, opts?: { skip_special_tokens?: boolean }) => string[];
    };
    (image: unknown, prompts: string[]): Promise<Record<string, unknown>>;
  };
  RawImage: {
    fromBlob: (blob: Blob) => Promise<{ size: [number, number] }>;
  };
};

let cachedFlorence: Promise<LoadedFlorenceBundle> | null = null;

/**
 * Loads Microsoft's Florence-2-base-ft inside the browser (cached once in CacheStorage).
 * Reports real file-download progress during initial CDN fetch, then runs silently offline.
 */
export async function describeImageLocally(
  file: File | Blob,
  onProgress?: (update: VisionProgressUpdate) => void
): Promise<string> {
  onProgress?.({ phase: 'preparing' });

  if (!cachedFlorence) {
    cachedFlorence = (async () => {
      const {
        AutoProcessor,
        Florence2ForConditionalGeneration,
        RawImage,
        env,
      } = await import('@huggingface/transformers');

      env.allowLocalModels = false;
      const modelId = 'onnx-community/Florence-2-base-ft';
      const hasWebGpu =
        typeof navigator !== 'undefined' && 'gpu' in navigator;

      const fileProgressMap = new Map<string, { loaded: number; total: number }>();

      const handleProgress = (info: {
        status?: string;
        progress?: number;
        file?: string;
        loaded?: number;
        total?: number;
      }) => {
        if (!info.file) return;
        if (typeof info.total === 'number' && info.total > 0) {
          fileProgressMap.set(info.file, {
            loaded: typeof info.loaded === 'number' ? info.loaded : info.total,
            total: info.total,
          });
        } else if (info.status === 'done') {
          const prev = fileProgressMap.get(info.file);
          if (prev) {
            fileProgressMap.set(info.file, { loaded: prev.total, total: prev.total });
          }
        }

        let totalBytes = 0;
        let loadedBytes = 0;
        fileProgressMap.forEach((entry) => {
          totalBytes += entry.total;
          loadedBytes += Math.min(entry.loaded, entry.total);
        });

        if (totalBytes > 0) {
          const percent = Math.max(
            0,
            Math.min(100, Math.round((loadedBytes / totalBytes) * 100))
          );
          onProgress?.({
            phase: percent >= 100 ? 'preparing' : 'downloading',
            loadedBytes,
            totalBytes,
            percent,
          });
        } else if (typeof info.progress === 'number') {
          onProgress?.({
            phase: 'downloading',
            percent: Math.max(0, Math.min(100, Math.round(info.progress))),
          });
        }
      };

      const processor = await AutoProcessor.from_pretrained(modelId, {
        progress_callback: handleProgress,
      });
      const model = await Florence2ForConditionalGeneration.from_pretrained(
        modelId,
        {
          device: hasWebGpu ? 'webgpu' : 'wasm',
          dtype: {
            embed_tokens: hasWebGpu ? 'fp16' : 'q8',
            vision_encoder: hasWebGpu ? 'fp16' : 'q8',
            encoder_model: 'q4',
            decoder_model_merged: 'q4',
          },
          progress_callback: handleProgress,
        }
      );

      let totalCachedBytes = 0;
      fileProgressMap.forEach((entry) => {
        totalCachedBytes += entry.total;
      });
      markModelReady('florence2', totalCachedBytes || undefined);
      trackToolEvent({ event: 'model_download_completed', tool: 'florence2' });

      return {
        model: model as unknown as LoadedFlorenceBundle['model'],
        processor: processor as unknown as LoadedFlorenceBundle['processor'],
        RawImage: RawImage as unknown as LoadedFlorenceBundle['RawImage'],
      };
    })();
  }

  try {
    const endJob = beginWorkerJob();
    try {
      const bundle = await cachedFlorence;
      onProgress?.({ phase: 'running' });

      const asFile =
        file instanceof File
          ? file
          : new File([file], 'image.png', { type: file.type || 'image/png' });
      const norm = await normalizeImageInputFile(asFile);
      const image = await bundle.RawImage.fromBlob(norm.file);
      const task = '<MORE_DETAILED_CAPTION>';
      const prompts = bundle.processor.construct_prompts(task);
      const inputs = await bundle.processor(image, prompts);

      const generatedIds = await bundle.model.generate({
        ...inputs,
        max_new_tokens: 180,
      });

      const decoded =
        bundle.processor.tokenizer?.batch_decode(generatedIds, {
          skip_special_tokens: false,
        })?.[0] || '';

      const parsed = bundle.processor.post_process_generation(
        decoded,
        task,
        image.size
      );

      const rawCaption = parsed?.[task];
      const text =
        typeof rawCaption === 'string'
          ? rawCaption.trim()
          : decoded.replace(/<[^>]+>/g, '').trim();

      if (!text) {
        throw new Error('On-device vision returned an empty caption.');
      }

      return text.charAt(0).toUpperCase() + text.slice(1);
    } finally {
      endJob();
    }
  } catch (err) {
    cachedFlorence = null;
    throw err;
  }
}
