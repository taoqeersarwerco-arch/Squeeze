'use client';

export type ByokProvider = 'gemini' | 'openai';

const KEY_STORAGE = 'squeeze_byok_vision_key';
const PROVIDER_STORAGE = 'squeeze_byok_vision_provider';

export function loadSavedByokConfig(): {
  provider: ByokProvider;
  apiKey: string;
} {
  if (typeof window === 'undefined') {
    return { provider: 'gemini', apiKey: '' };
  }
  const p = window.sessionStorage.getItem(PROVIDER_STORAGE);
  const k = window.sessionStorage.getItem(KEY_STORAGE) || '';
  return {
    provider: p === 'openai' ? 'openai' : 'gemini',
    apiKey: k,
  };
}

export function saveByokConfig(provider: ByokProvider, apiKey: string): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(PROVIDER_STORAGE, provider);
  if (apiKey.trim()) {
    window.sessionStorage.setItem(KEY_STORAGE, apiKey.trim());
  } else {
    window.sessionStorage.removeItem(KEY_STORAGE);
  }
}

export function clearByokConfig(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(KEY_STORAGE);
}

async function fileToBase64Resized(file: File | Blob): Promise<{
  base64: string;
  mimeType: 'image/jpeg';
}> {
  const bitmap = await createImageBitmap(file);
  try {
    const maxEdge = 1024;
    const scale =
      Math.max(bitmap.width, bitmap.height) > maxEdge
        ? maxEdge / Math.max(bitmap.width, bitmap.height)
        : 1;
    const w = Math.max(64, Math.round(bitmap.width * scale));
    const h = Math.max(64, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize canvas for image encoding.');
    ctx.drawImage(bitmap, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const base64 = dataUrl.split(',')[1] || '';
    return { base64, mimeType: 'image/jpeg' };
  } finally {
    bitmap.close();
  }
}

const VISION_INSTRUCTION =
  'Describe the exact main subject, objects, clothing/materials, poses, action, setting, and camera angle visible in this image in 1 to 2 clear descriptive sentences so someone can recreate it cleanly in an AI image generator. Avoid buzzwords like photorealistic or 8k. Output only the plain description.';

export async function describeImageWithByok(
  file: File | Blob,
  provider: ByokProvider,
  apiKey: string
): Promise<string> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Paste your API key first.');
  }

  const { base64, mimeType } = await fileToBase64Resized(file);

  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${trimmedKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 180,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: VISION_INSTRUCTION },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${base64}` },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `OpenAI request failed (${res.status}). Check your key permissions. ${errText.slice(0, 120)}`
      );
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('OpenAI returned an empty description.');
    return text;
  }

  // Gemini direct REST call
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    trimmedKey
  )}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: VISION_INSTRUCTION },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Gemini request failed (${res.status}). Check your key permissions. ${errText.slice(0, 120)}`
    );
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Gemini returned an empty description.');
  return text;
}
