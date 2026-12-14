'use client';

type ImageToTextResult = Array<{ generated_text?: string }>;
type CaptionPipeline = ((
  image: string,
  options?: Record<string, unknown>
) => Promise<ImageToTextResult>) & {
  dispose?: () => Promise<void>;
};

let cachedCaptioner: Promise<CaptionPipeline> | null = null;

/**
 * Loads a compact browser-cached image captioner strictly when explicitly triggered.
 * Caches weights inside the user's browser IndexedDB/CacheStorage — never uploads user photos.
 */
export async function describeImageLocally(
  file: File | Blob,
  onProgress?: (label: string, pct?: number) => void
): Promise<string> {
  onProgress?.('Starting on-device AI engine...', 8);

  if (!cachedCaptioner) {
    cachedCaptioner = (async () => {
      const { env, pipeline } = await import('@huggingface/transformers');
      env.allowLocalModels = false;
      const hasWebGpu =
        typeof navigator !== 'undefined' && 'gpu' in navigator;

      const loader = await pipeline(
        'image-to-text',
        'Xenova/vit-gpt2-image-captioning',
        {
          device: hasWebGpu ? 'webgpu' : 'wasm',
          progress_callback: (info: {
            status?: string;
            progress?: number;
            file?: string;
          }) => {
            if (typeof info.progress === 'number') {
              onProgress?.(
                `Loading model into browser cache (${Math.round(info.progress)}%)...`,
                Math.min(92, Math.max(10, Math.round(info.progress)))
              );
            } else if (info.status === 'ready') {
              onProgress?.('Reading your image locally...', 95);
            }
          },
        }
      );

      return loader as unknown as CaptionPipeline;
    })();
  }

  let objectUrl: string | null = null;
  try {
    const captioner = await cachedCaptioner;
    onProgress?.('Reading subject & scene locally...', 96);
    objectUrl = URL.createObjectURL(file);
    const out = await captioner(objectUrl, { max_new_tokens: 48 });
    const text = out?.[0]?.generated_text?.trim() || '';
    if (!text) {
      throw new Error('On-device model could not describe this image cleanly.');
    }
    return text.charAt(0).toUpperCase() + text.slice(1);
  } catch (err) {
    // Allow retry if initial load failed offline/aborted
    cachedCaptioner = null;
    throw err;
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
