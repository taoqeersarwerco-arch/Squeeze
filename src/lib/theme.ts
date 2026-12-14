export type ThemeMode = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'squeeze-theme';
export const DEFAULT_THEME_MODE: ThemeMode = 'dark';

/**
 * Centralized Squeeze Studio theme configuration.
 * Dark-mode-first Graphite + Signal Amber + Hardware Olive palette
 * with WCAG 2.1 AA verified text & focus contrast across all surfaces.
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
    inkSubtle: '#8B919F', // >= 4.5:1 across background, surface, AND surfaceRaised
    primary: '#E89B3C',
    primaryText: '#E89B3C',
    primaryHover: '#F3B463',
    primaryForeground: '#120F0A',
    secondary: '#97B86E',
    secondaryHover: '#A9CA82',
    secondaryForeground: '#0E1409',
    focusRing: '#E89B3C',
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
    inkSubtle: '#585D6B', // >= 4.5:1 across background, surface, AND surfaceRaised
    primary: '#C8791B', // fills & borders
    primaryText: '#9A5A10', // WCAG AA >= 4.5:1 text & links on light surfaces
    primaryHover: '#B06612',
    primaryForeground: '#FFFDF9',
    secondary: '#4E6B2E',
    secondaryHover: '#3F5824',
    secondaryForeground: '#FFFDF9',
    focusRing: '#9A5A10', // >= 3:1 against both surface & surfaceRaised
    paperFront: '#FFFDF9',
    paperBack: '#EFE9DB',
    paperInk: '#181A20',
    border: 'rgba(24, 26, 32, 0.11)',
    borderStrong: 'rgba(24, 26, 32, 0.20)',
  },
} as const;
