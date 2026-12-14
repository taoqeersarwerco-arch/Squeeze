import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME_TOKENS } from './theme';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(parseHexRgb(fgHex));
  const l2 = relativeLuminance(parseHexRgb(bgHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('P1-3 dark mode text & focus tokens satisfy WCAG 2.1 AA across background, surface, and surfaceRaised', () => {
  const d = THEME_TOKENS.dark;
  const surfaces = [d.background, d.surface, d.surfaceRaised];

  for (const bg of surfaces) {
    assert.ok(contrastRatio(d.ink, bg) >= 4.5, `dark.ink on ${bg}`);
    assert.ok(contrastRatio(d.inkMuted, bg) >= 4.5, `dark.inkMuted on ${bg}`);
    assert.ok(
      contrastRatio(d.inkSubtle, bg) >= 4.5,
      `dark.inkSubtle (${d.inkSubtle}) on ${bg} ratio=${contrastRatio(d.inkSubtle, bg).toFixed(2)}`
    );
    assert.ok(
      contrastRatio(d.primaryText, bg) >= 4.5,
      `dark.primaryText on ${bg} ratio=${contrastRatio(d.primaryText, bg).toFixed(2)}`
    );
    assert.ok(
      contrastRatio(d.focusRing, bg) >= 3.0,
      `dark.focusRing on ${bg} ratio=${contrastRatio(d.focusRing, bg).toFixed(2)}`
    );
  }

  assert.ok(
    contrastRatio(d.primaryForeground, d.primary) >= 4.5,
    `dark.primaryForeground on primary ratio=${contrastRatio(d.primaryForeground, d.primary).toFixed(2)}`
  );
  assert.ok(
    contrastRatio(d.secondaryForeground, d.secondary) >= 4.5,
    `dark.secondaryForeground on secondary`
  );
});

test('P1-3 light mode text & focus tokens satisfy WCAG 2.1 AA across background, surface, and surfaceRaised', () => {
  const l = THEME_TOKENS.light;
  const surfaces = [l.background, l.surface, l.surfaceRaised];

  for (const bg of surfaces) {
    assert.ok(contrastRatio(l.ink, bg) >= 4.5, `light.ink on ${bg}`);
    assert.ok(contrastRatio(l.inkMuted, bg) >= 4.5, `light.inkMuted on ${bg}`);
    assert.ok(
      contrastRatio(l.inkSubtle, bg) >= 4.5,
      `light.inkSubtle (${l.inkSubtle}) on ${bg} ratio=${contrastRatio(l.inkSubtle, bg).toFixed(2)}`
    );
    assert.ok(
      contrastRatio(l.primaryText, bg) >= 4.5,
      `light.primaryText (${l.primaryText}) on ${bg} ratio=${contrastRatio(l.primaryText, bg).toFixed(2)}`
    );
    assert.ok(
      contrastRatio(l.focusRing, bg) >= 3.0,
      `light.focusRing on ${bg} ratio=${contrastRatio(l.focusRing, bg).toFixed(2)}`
    );
  }

  assert.ok(
    contrastRatio(l.secondaryForeground, l.secondary) >= 4.5,
    `light.secondaryForeground on secondary`
  );
});
