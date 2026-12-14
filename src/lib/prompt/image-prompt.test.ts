import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePixelBuffer,
  computeClosestRatio,
  describeColorName,
} from './image-analyzer';
import { compileDetailedPrompt } from './prompt-compiler';

function makeSolidBuffer(
  w: number,
  h: number,
  topRgb: [number, number, number],
  bottomRgb: [number, number, number]
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const rgb = y < h / 2 ? topRgb : bottomRgb;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }
  return data;
}

test('computeClosestRatio maps standard aspect ratios accurately', () => {
  assert.equal(computeClosestRatio(1920, 1080).aspectRatioLabel, '16:9');
  assert.equal(computeClosestRatio(1080, 1350).aspectRatioLabel, '4:5');
  assert.equal(computeClosestRatio(1000, 1000).aspectRatioLabel, '1:1');
});

test('describeColorName labels dark charcoal, warm amber, and slate blue accurately', () => {
  assert.match(describeColorName(18, 20, 26).name, /charcoal/);
  assert.match(describeColorName(232, 155, 60).name, /amber/);
  assert.equal(describeColorName(232, 155, 60).temperature, 'warm');
  assert.equal(describeColorName(40, 100, 210).temperature, 'cool');
});

test('analyzePixelBuffer captures warm golden + crimson hero accents over blue sky AND upper-left light direction', () => {
  // Simulate cobalt/navy painted sky + dark mountain corners + upper-left warm sunburst + right crimson cape
  const w = 60;
  const h = 60;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let rgb: [number, number, number] = [42, 74, 134]; // dominant cobalt blue
      if (y > 44) {
        rgb = [38, 40, 48]; // dark rock/water base
      }
      if (x >= 4 && x < 16 && y >= 2 && y < 14) {
        rgb = [245, 182, 66]; // bright warm golden sunburst in upper-left
      } else if (x >= 38 && x < 48 && y >= 20 && y < 38) {
        rgb = [184, 52, 42]; // crimson cape focal accent
      }
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  const dna = analyzePixelBuffer(data, w, h, 1672, 941);
  assert.equal(dna.aspectRatioLabel, '16:9');
  assert.equal(dna.lightingProfile, 'warm-cool-split');
  assert.match(dna.lightingDescription, /upper-left/);
  assert.equal(dna.overallTemperature, 'mixed');
  assert.equal(dna.paletteChipLabel, 'Warm & Cool Mix');
  assert.ok(dna.palette.some((p) => p.role === 'accent' && p.temperature === 'warm'));
});

test('compileDetailedPrompt builds cohesive prose for ChatGPT, Midjourney, Gemini, and Structured formats', () => {
  const buf = makeSolidBuffer(40, 40, [245, 240, 230], [220, 140, 60]);
  const dna = analyzePixelBuffer(buf, 40, 40, 1080, 1350);

  const baseInput = {
    dna,
    subject: 'A painting of a mossy stone warrior holding a bell in calm river water',
    sceneType: 'auto' as const,
    extractedText: 'KOTO',
    includeHexColors: true,
    cleanBackdrop: false,
    avoidArtifacts: true,
    includeLighting: true,
    includeComposition: true,
    includePalette: true,
    includeMedium: true,
  };

  const gpt = compileDetailedPrompt({
    ...baseInput,
    target: 'chatgpt',
    detailLevel: 'balanced',
  });
  assert.match(gpt, /digital painting/i);
  assert.match(gpt, /mossy stone warrior/);
  assert.match(gpt, /4:5/);
  assert.doesNotMatch(gpt, /^- Subject:/m);

  const mj = compileDetailedPrompt({
    ...baseInput,
    target: 'midjourney',
    detailLevel: 'detailed',
  });
  assert.match(mj, /--ar 4:5/);
  assert.match(mj, /--no blur/);

  const gem = compileDetailedPrompt({
    ...baseInput,
    target: 'gemini',
    detailLevel: 'balanced',
  });
  assert.match(gem, /digital painting/i);

  const rawStructured = compileDetailedPrompt({
    ...baseInput,
    target: 'structured',
    detailLevel: 'concise',
  });
  const parsed = JSON.parse(rawStructured);
  assert.equal(parsed.aspect_ratio, '4:5');
  assert.equal(parsed.visible_text, 'KOTO');
});
