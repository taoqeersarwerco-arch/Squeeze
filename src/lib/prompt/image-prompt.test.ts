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

test('analyzePixelBuffer extracts dominant background tones AND small vivid hero accents + warm-cool split lighting', () => {
  // 88% deep cobalt blue sky/water + 6% bright upper-left amber sunbeam + 6% crimson cape accent
  const w = 50;
  const h = 50;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let rgb: [number, number, number] = [40, 72, 130]; // cobalt sky
      if (x < 12 && y < 12) {
        rgb = [245, 178, 62]; // bright warm golden sunbeam in upper-left
      } else if (x > 34 && y > 34) {
        rgb = [180, 48, 38]; // crimson cape accent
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
  assert.ok(dna.palette.some((p) => p.role === 'accent'));
  assert.ok(dna.palette.some((p) => p.temperature === 'warm'));
  assert.ok(dna.palette.some((p) => p.temperature === 'cool'));
});

test('compileDetailedPrompt generates ChatGPT, Midjourney, Gemini, and JSON formats cleanly', () => {
  const buf = makeSolidBuffer(40, 40, [245, 240, 230], [220, 140, 60]);
  const dna = analyzePixelBuffer(buf, 40, 40, 1080, 1350);

  const baseInput = {
    dna,
    subject: 'ceramic pour-over coffee dripper on oak counter',
    sceneType: 'product' as const,
    extractedText: 'KOTO',
    includeHexColors: true,
    cleanBackdrop: true,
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
  assert.match(gpt, /Subject: ceramic pour-over coffee dripper/);
  assert.match(gpt, /4:5/);
  assert.match(gpt, /KOTO/);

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
  assert.match(gem, /studio product photography/);

  const rawJson = compileDetailedPrompt({
    ...baseInput,
    target: 'json',
    detailLevel: 'concise',
  });
  const parsed = JSON.parse(rawJson);
  assert.equal(parsed.aspect_ratio, '4:5');
  assert.equal(parsed.visible_text, 'KOTO');
});
