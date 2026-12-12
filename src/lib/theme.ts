export type ThemeMode = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'squeeze-theme';
export const DEFAULT_THEME_MODE: ThemeMode = 'dark';

/**
 * Centralized Squeeze Studio theme configuration.
 * Dark-mode-first Graphite + Signal Amber + Hardware Olive palette
 * with warm tactile Paper tokens for document previews and optional Light mode.
 */
export const THEME_TOKENS = {
  fonts: {
    display: 'Space Grotesk',
    sans: 'Plus Jakarta Sans',
    mono: 'JetBrains Mono',
  },
  dark: {
    name: 'Graphite Signal Studio',
    background: '#0C0D10',
    surface: '#14171E',
    surfaceRaised: '#1A1E27',
    ink: '#F7F4EC',
    inkMuted: '#A6ABB6',
    inkSubtle: '#6E7482',
    primary: '#E89B3C',
    primaryHover: '#F3B463',
    primaryForeground: '#120F0A',
    secondary: '#97B86E',
    secondaryHover: '#A9CA82',
    secondaryForeground: '#0E1409',
    paperFront: '#F7F3EA',
    paperBack: '#E8E1D3',
    paperInk: '#181A20',
    border: '#262A35',
    borderStrong: '#363C4C',
  },
  light: {
    name: 'Warm Paper Studio',
    background: '#F7F3EA',
    surface: '#FFFDF9',
    surfaceRaised: '#EFE9DB',
    ink: '#181A20',
    inkMuted: '#545966',
    inkSubtle: '#737885',
    primary: '#C8791B',
    primaryHover: '#B06612',
    primaryForeground: '#FFFDF9',
    secondary: '#4E6B2E',
    secondaryHover: '#3F5824',
    secondaryForeground: '#FFFDF9',
    paperFront: '#FFFDF9',
    paperBack: '#EFE9DB',
    paperInk: '#181A20',
    border: 'rgba(24, 26, 32, 0.11)',
    borderStrong: 'rgba(24, 26, 32, 0.20)',
  },
} as const;
