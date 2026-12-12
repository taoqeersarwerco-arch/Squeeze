export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'squeeze-theme';
export const DEFAULT_THEME_MODE: ThemeMode = 'light';

/**
 * Centralized brand theme configuration.
 * Keep CSS variables in `src/app/globals.css` aligned with these values;
 * server-rendered assets (icon, apple-icon, opengraph-image, manifest, viewport)
 * import directly from here so the entire app shares one source of truth.
 */
export const THEME_TOKENS = {
  fonts: {
    sans: 'Inter',
    mono: 'JetBrains Mono',
  },
  light: {
    name: 'Paper Academic Studio',
    background: '#FBF9F5',
    surface: '#FFFFFF',
    surfaceRaised: '#F3EFE6',
    ink: '#14171F',
    inkMuted: '#475569',
    inkSubtle: '#64748B',
    primary: '#254EDB',
    primaryHover: '#1D3FB8',
    primaryForeground: '#FFFFFF',
    secondary: '#0F766E',
    secondaryHover: '#0D5E58',
    secondaryForeground: '#FFFFFF',
    border: 'rgba(20, 23, 31, 0.10)',
    borderStrong: 'rgba(20, 23, 31, 0.18)',
  },
  dark: {
    name: 'Obsidian Academic Studio',
    background: '#0B0D12',
    surface: '#12151E',
    surfaceRaised: '#191D29',
    ink: '#F4F5F7',
    inkMuted: '#9AA5B8',
    inkSubtle: '#6B768B',
    primary: '#5B82FF',
    primaryHover: '#7596FF',
    primaryForeground: '#080B14',
    secondary: '#2DD4BF',
    secondaryHover: '#5EEAD4',
    secondaryForeground: '#042F2E',
    border: 'rgba(255, 255, 255, 0.09)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
  },
} as const;
