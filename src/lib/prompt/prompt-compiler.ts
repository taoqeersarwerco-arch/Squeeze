import type { VisualDnaProfile } from './image-analyzer';

export type PromptGeneratorTarget = 'chatgpt' | 'midjourney' | 'gemini' | 'structured';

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
  photo: 'natural real-world photography with crisp authentic detail',
  product: 'clean studio product photography with sharp hero focus',
  portrait: 'expressive portrait framing with natural facial and material detail',
  illustration: 'expressive digital painting and concept art with rich brushwork',
  ui: 'clean modern graphic design layout with crisp legible alignment',
  architecture: 'crisp architectural framing with balanced straight verticals',
};

function inferMediumFromText(rawSubject: string, dna: VisualDnaProfile, sceneType: SceneTypeHint): string {
  if (sceneType !== 'auto' && SCENE_PHRASES[sceneType]) {
    return SCENE_PHRASES[sceneType];
  }
  const lower = rawSubject.toLowerCase();
  if (/(painting|painted|fantasy art|oil painting|watercolor|concept art)/.test(lower)) {
    return 'expressive digital painting with visible painterly texture, atmospheric depth, and dramatic lighting';
  }
  if (/(illustration|drawing|sketch|anime|cartoon)/.test(lower)) {
    return 'detailed stylized illustration with cohesive shading and expressive composition';
  }
  if (/(3d render|blender|cgi|clay)/.test(lower)) {
    return 'polished 3D render with realistic surface materials and soft global lighting';
  }
  if (/(photograph|photo of|shot of|portrait photo|camera)/.test(lower)) {
    return 'crisp realistic photograph with natural lens depth and true-to-life textures';
  }
  return dna.mediumLabel.charAt(0).toLowerCase() + dna.mediumLabel.slice(1);
}

function polishSubjectSentence(rawSubject: string): string {
  return rawSubject
    .trim()
    .replace(/^(the image shows|this image shows|an image of)\s+/i, '')
    .trim();
}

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
    dna.overallTemperature === 'mixed'
      ? 'balancing warm highlights with cool shadows'
      : dna.overallTemperature === 'warm'
      ? 'with a warm overall glow'
      : dna.overallTemperature === 'cool'
      ? 'with cool atmospheric tones'
      : 'with neutral balanced tones';
  return `${list} (${temp})`;
}

export function compileDetailedPrompt(input: PromptCompileInput): string {
  const { dna } = input;
  const cleanSubject = polishSubjectSentence(input.subject);
  const cleanText = input.extractedText.trim().replace(/\s+/g, ' ');
  const mediumDescriptor = inferMediumFromText(cleanSubject, dna, input.sceneType);

  const maxSwatches =
    input.detailLevel === 'concise' ? 3 : input.detailLevel === 'balanced' ? 4 : 5;
  const paletteStr = formatPalettePhrase(dna, input.includeHexColors, maxSwatches);

  if (input.target === 'structured') {
    const spec = {
      subject: cleanSubject || 'Describe the main subject here',
      style: input.includeMedium ? mediumDescriptor : undefined,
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
            role: sw.role ?? 'dominant',
          }))
        : undefined,
      visible_text: cleanText || undefined,
      clean_background: input.cleanBackdrop || undefined,
      avoid: input.avoidArtifacts
        ? ['blur', 'watermarks', 'extra distorted text', 'muddy artifacts']
        : undefined,
    };
    return JSON.stringify(spec, null, 2);
  }

  if (input.target === 'midjourney') {
    const tokens: string[] = [];
    if (cleanSubject) tokens.push(cleanSubject);
    if (input.includeMedium) tokens.push(mediumDescriptor);
    if (input.includeComposition) tokens.push(dna.orientationLabel, dna.focalHint);
    if (input.includeLighting) tokens.push(dna.lightingDescription, dna.contrastLabel);
    if (input.includePalette) tokens.push(`color palette of ${paletteStr}`);
    if (input.cleanBackdrop) tokens.push('clean uncluttered background');
    if (cleanText) tokens.push(`clean lettering reading "${cleanText}"`);

    if (input.detailLevel === 'detailed') {
      tokens.push(
        'rich atmospheric glow',
        'crisp silhouette separation',
        'refined surface detail'
      );
    }

    const flags: string[] = [`--ar ${dna.aspectRatioLabel}`];
    if (
      dna.mediumGuess === 'photo-or-art' &&
      !/(painting|illustration|watercolor|sketch|anime|cartoon)/i.test(cleanSubject)
    ) {
      flags.push('--style raw');
    }
    if (input.avoidArtifacts) {
      flags.push('--no blur, watermark, cluttered artifacts, garbled text');
    }

    return `${tokens.join(', ')} ${flags.join(' ')}`.trim();
  }

  // Cohesive natural-language prose for ChatGPT & Gemini / Flux
  const sentences: string[] = [];

  if (cleanSubject) {
    sentences.push(
      input.target === 'gemini'
        ? `Create ${mediumDescriptor} in ${dna.aspectRatioLabel} (${dna.orientationLabel}): ${cleanSubject}`
        : `Create ${mediumDescriptor} in ${dna.aspectRatioLabel} (${dna.orientationLabel}) depicting: ${cleanSubject}`
    );
  } else {
    sentences.push(
      `Create ${mediumDescriptor} in ${dna.aspectRatioLabel} (${dna.orientationLabel}).`
    );
  }

  if (input.includeComposition) {
    sentences.push(
      `Compose the scene using ${dna.focalHint}${
        input.cleanBackdrop ? ', with a clean and uncluttered background' : ''
      }.`
    );
  } else if (input.cleanBackdrop) {
    sentences.push('Keep the background clean and uncluttered.');
  }

  if (input.includeLighting) {
    sentences.push(
      `Light the scene with ${dna.lightingDescription}, maintaining ${dna.contrastLabel} and clear depth separation.`
    );
  }

  if (input.includePalette) {
    sentences.push(`Use a cohesive color palette featuring ${paletteStr}.`);
  }

  if (cleanText) {
    sentences.push(`Render any visible wording clearly as "${cleanText}".`);
  }

  if (input.detailLevel === 'detailed') {
    sentences.push(
      'Emphasize tactile surface textures, natural reflections and atmospheric depth, crisp edges around the hero focal point, and polished overall finish.'
    );
  }

  if (input.avoidArtifacts) {
    sentences.push(
      'Avoid blurry details, extra unwanted objects, watermarks, or garbled text.'
    );
  }

  if (input.detailLevel === 'concise') {
    return sentences.slice(0, 4).join(' ');
  }

  return sentences.join('\n\n');
}
