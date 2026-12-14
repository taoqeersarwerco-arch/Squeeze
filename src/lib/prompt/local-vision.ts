'use client';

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
 * Loads Microsoft's Florence-2-base-ft inside the browser (cached once in IndexedDB/CacheStorage).
 * Uses <MORE_DETAILED_CAPTION> to extract multi-sentence objects, clothing, pose, setting, and action
 * with zero server uploads and $0 server cost.
 */
export async function describeImageLocally(
  file: File | Blob,
  onProgress?: (label: string, pct?: number) => void
): Promise<string> {
  onProgress?.('Preparing on-device Florence-2 vision engine...', 8);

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

      const processor = await AutoProcessor.from_pretrained(modelId);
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
          progress_callback: (info: {
            status?: string;
            progress?: number;
            file?: string;
          }) => {
            if (typeof info.progress === 'number') {
              onProgress?.(
                `Downloading vision AI to browser cache (${Math.round(info.progress)}%)...`,
                Math.min(92, Math.max(10, Math.round(info.progress)))
              );
            } else if (info.status === 'ready') {
              onProgress?.('Reading objects, clothing & scene details...', 95);
            }
          },
        }
      );

      return {
        model: model as unknown as LoadedFlorenceBundle['model'],
        processor: processor as unknown as LoadedFlorenceBundle['processor'],
        RawImage: RawImage as unknown as LoadedFlorenceBundle['RawImage'],
      };
    })();
  }

  try {
    const bundle = await cachedFlorence;
    onProgress?.('Analyzing scene composition & details...', 96);

    const image = await bundle.RawImage.fromBlob(file);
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
  } catch (err) {
    cachedFlorence = null;
    throw err;
  }
}
