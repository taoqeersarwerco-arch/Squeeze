import type { VisualDnaProfile } from './image-analyzer';

export type PromptGeneratorTarget = 'chatgpt' | 'midjourney' | 'gemini' | 'json';

export type PromptDetailLevel = 'concise' | 'balanced' | 'detailed';

export type SceneTypeHint =
  | 'auto'
  | 'photo'
  | 'product'
  | 'portrait'
  | 'illustration'
  | 'ui'
  | 'architecture';

export interface PromptCompileInput {
  dna: VisualDnaProfile;
  target: PromptGeneratorTarget;
  detailLevel: PromptDetailLevel;
  subject: string;
  sceneType: SceneTypeHint;
  extractedText: string;
  includeHexColors: boolean;
  cleanBackdrop: boolean;
  avoidArtifacts: boolean;
  includeLighting: boolean;
  includeComposition: boolean;
  includePalette: boolean;
  includeMedium: boolean;
}

const SCENE_PHRASES: Record<SceneTypeHint, string> = {
  auto: '',
  photo: 'natural real-world candid photography',
  product: 'clean studio product photography, sharp focus on hero object',
  portrait: 'expressive portrait framing, crisp eye/subject clarity, natural skin or surface tone',
  illustration: 'cohesive editorial illustration, intentional line weight and shading',
  ui: 'crisp modern digital interface / graphic layout mockup, sharp legible alignment',
  architecture: 'clean architectural framing with straight verticals and balanced perspective',
};

function formatPalettePhrase(
  dna: VisualDnaProfile,
  includeHex: boolean,
  maxColors: number
): string {
  const picks = dna.palette.slice(0, maxColors);
  if (picks.length === 0) return 'balanced natural colors';
  const list = picks
    .map((sw) => (includeHex ? `${sw.name} (${sw.hex})` : sw.name))
    .join(', ');
  const temp =
    dna.overallTemperature === 'warm'
      ? 'warm overall tone'
      : dna.overallTemperature === 'cool'
      ? 'cool crisp atmosphere'
      : 'neutral balanced tone';
  return `${list} — ${temp}, ${dna.saturationLabel}`;
}

export function compileDetailedPrompt(input: PromptCompileInput): string {
  const { dna } = input;
  const cleanSubject = input.subject.trim();
  const cleanText = input.extractedText.trim().replace(/\s+/g, ' ');
  const sceneHint = SCENE_PHRASES[input.sceneType];

  const subjectLine = cleanSubject
    ? cleanSubject
    : 'Recreate the primary subject from the reference scene cleanly and accurately';

  const maxSwatches =
    input.detailLevel === 'concise' ? 3 : input.detailLevel === 'balanced' ? 4 : 5;
  const paletteStr = formatPalettePhrase(dna, input.includeHexColors, maxSwatches);

  const mediumDescriptor =
    input.sceneType !== 'auto' && sceneHint ? sceneHint : dna.mediumLabel;

  // JSON structured specification export
  if (input.target === 'json') {
    const spec = {
      subject: subjectLine,
      medium: input.includeMedium ? mediumDescriptor : undefined,
      aspect_ratio: dna.aspectRatioLabel,
      framing: input.includeComposition
        ? `${dna.orientationLabel}, ${dna.focalHint}`
        : undefined,
      lighting: input.includeLighting
        ? `${dna.lightingDescription} (${dna.contrastLabel})`
        : undefined,
      color_palette: input.includePalette
        ? dna.palette.slice(0, maxSwatches).map((sw) => ({
            name: sw.name,
            hex: input.includeHexColors ? sw.hex : undefined,
            share_pct: sw.percentage,
          }))
        : undefined,
      visible_text: cleanText || undefined,
      clean_background: input.cleanBackdrop || undefined,
      avoid: input.avoidArtifacts
        ? ['blur', 'watermarks', 'extra distorted text', 'visual artifacts']
        : undefined,
    };
    return JSON.stringify(spec, null, 2);
  }

  // Midjourney comma-dense token syntax + parameters
  if (input.target === 'midjourney') {
    const tokens: string[] = [subjectLine];
    if (input.includeMedium) tokens.push(mediumDescriptor);
    if (input.includeComposition) tokens.push(dna.orientationLabel, dna.focalHint);
    if (input.includeLighting) tokens.push(dna.lightingDescription, dna.contrastLabel);
    if (input.includePalette) tokens.push(`color palette of ${paletteStr}`);
    if (input.cleanBackdrop) tokens.push('uncluttered clean background');
    if (cleanText) tokens.push(`clean typography reading "${cleanText}"`);

    if (input.detailLevel === 'detailed') {
      tokens.push('crisp surface texture', 'refined depth separation', 'high detail fidelity');
    }

    const flags: string[] = [`--ar ${dna.aspectRatioLabel}`];
    if (dna.mediumGuess === 'photo' || dna.mediumGuess === 'render-3d') {
      flags.push('--style raw');
    }
    if (input.avoidArtifacts) {
      flags.push('--no blur, watermark, cluttered artifacts, garbled text');
    }

    return `${tokens.join(', ')} ${flags.join(' ')}`;
  }

  // Gemini / Imagen / Flux spatial-layer art direction prompt
  if (input.target === 'gemini') {
    const parts: string[] = [];
    parts.push(
      input.includeMedium
        ? `Create ${mediumDescriptor.toLowerCase()} featuring ${subjectLine}.`
        : `Create an image featuring ${subjectLine}.`
    );

    if (input.includeComposition) {
      parts.push(
        `Composition uses ${dna.orientationLabel} (${dna.aspectRatioLabel} aspect ratio) with ${dna.focalHint}.`
      );
    }

    if (input.cleanBackdrop) {
      parts.push('Keep the surrounding background clean, uncluttered, and cohesive.');
    }

    if (input.includeLighting) {
      parts.push(`Lighting is ${dna.lightingDescription} with ${dna.contrastLabel}.`);
    }

    if (input.includePalette) {
      parts.push(`Use a color palette led by ${paletteStr}.`);
    }

    if (cleanText) {
      parts.push(`Render visible text accurately and cleanly: "${cleanText}".`);
    }

    if (input.detailLevel === 'detailed') {
      parts.push(
        'Maintain crisp material realism, intentional surface texture, and accurate edge definition throughout.'
      );
    }

    if (input.avoidArtifacts) {
      parts.push('Avoid watermarks, accidental blur, or extra distorted elements.');
    }

    return parts.join(' ');
  }

  // Default: ChatGPT / GPT Image structured brief
  if (input.detailLevel === 'concise') {
    const lineParts: string[] = [
      `Generate an image (${dna.aspectRatioLabel}) of ${subjectLine}.`,
    ];
    if (input.includeMedium) lineParts.push(`Style: ${mediumDescriptor}.`);
    if (input.includeLighting) lineParts.push(`Lighting: ${dna.lightingDescription}.`);
    if (input.includePalette) lineParts.push(`Colors: ${paletteStr}.`);
    if (cleanText) lineParts.push(`Visible text: "${cleanText}".`);
    if (input.avoidArtifacts) lineParts.push('Avoid watermarks, blur, or garbled text.');
    return lineParts.join(' ');
  }

  const lines: string[] = [];
  lines.push(`Create an image in ${dna.aspectRatioLabel} (${dna.orientationLabel}) matching these visual details:`);
  lines.push(`- Subject: ${subjectLine}`);
  if (input.includeMedium) {
    lines.push(`- Medium & Style: ${mediumDescriptor}`);
  }
  if (input.includeComposition) {
    lines.push(
      `- Composition: ${dna.focalHint}${input.cleanBackdrop ? ', clean uncluttered background' : ''}`
    );
  }
  if (input.includeLighting) {
    lines.push(`- Lighting & Contrast: ${dna.lightingDescription} with ${dna.contrastLabel}`);
  }
  if (input.includePalette) {
    lines.push(`- Color Palette: ${paletteStr}`);
  }
  if (cleanText) {
    lines.push(`- Exact Visible Text: "${cleanText}"`);
  }
  if (input.detailLevel === 'detailed') {
    lines.push(
      '- Quality & Fidelity: Crisp surface details, natural depth and shading, clean edge separation without muddy artifacts.'
    );
  }
  if (input.avoidArtifacts) {
    lines.push('- Avoid: Watermarks, low-resolution blur, extra distorted text, or cluttered background noise.');
  }

  return lines.join('\n');
}
