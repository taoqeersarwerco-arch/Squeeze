import { FormatMeta, SupportedFormat, ConversionSettings } from './types';

export const FORMATS: Record<SupportedFormat, FormatMeta> = {
  jpg: {
    id: 'jpg',
    name: 'JPEG / JPG',
    ext: '.jpg',
    mime: 'image/jpeg',
    desc: 'Standard camera photos and portal uploads in small file sizes.',
    supportsTransparency: false,
    isVector: false,
    color: '#3B82F6',
  },
  png: {
    id: 'png',
    name: 'PNG',
    ext: '.png',
    mime: 'image/png',
    desc: 'Crisp screenshots and diagrams with clear backgrounds.',
    supportsTransparency: true,
    isVector: false,
    color: '#10B981',
  },
  webp: {
    id: 'webp',
    name: 'WebP',
    ext: '.webp',
    mime: 'image/webp',
    desc: 'Modern lightweight format—much smaller files with clear backgrounds.',
    supportsTransparency: true,
    isVector: false,
    color: '#8B5CF6',
  },
  ico: {
    id: 'ico',
    name: 'ICO',
    ext: '.ico',
    mime: 'image/x-icon',
    desc: 'Multi-size website favicon and Windows icon package.',
    supportsTransparency: true,
    isVector: false,
    color: '#F59E0B',
  },
  svg: {
    id: 'svg',
    name: 'SVG',
    ext: '.svg',
    mime: 'image/svg+xml',
    desc: 'Sharp icons and logos that stay clear at any zoom size.',
    supportsTransparency: true,
    isVector: true,
    color: '#EC4899',
  },
};

export const DEFAULT_SETTINGS: ConversionSettings = {
  targetFormat: 'webp',
  goal: 'quality',
  targetRatio: 5,
  targetQuality: 0.85,
  targetSsim: 0.95,
  maxEdge: 0,
  matteColor: '#FFFFFF',
  icoSizes: [16, 32, 48, 64, 128, 256],
  svgTraceDetail: 'medium',
  slugifyNames: true,
};

export const SEO_CONVERSION_PAIRS = [
  { from: 'png', to: 'ico', title: 'Convert PNG to ICO Icon', desc: 'Turn PNG pictures into browser favicons and Windows icons with clear backgrounds.' },
  { from: 'jpg', to: 'png', title: 'Convert JPG to PNG', desc: 'Save JPG photos as crisp PNG files that stay clear when edited.' },
  { from: 'png', to: 'jpg', title: 'Convert PNG to JPG', desc: 'Turn heavy PNG screenshots into smaller JPG photos accepted by every portal.' },
  { from: 'svg', to: 'png', title: 'Convert SVG to PNG', desc: 'Export sharp SVG diagrams and logos into clear PNGs for slides and docs.' },
  { from: 'png', to: 'svg', title: 'Convert PNG to SVG', desc: 'Trace simple PNG logos and icons into sharp SVG shapes that never pixelate.' },
  { from: 'webp', to: 'jpg', title: 'Convert WebP to JPG', desc: 'Change saved WebP images into standard JPG files any upload form accepts.' },
  { from: 'webp', to: 'png', title: 'Convert WebP to PNG', desc: 'Switch WebP downloads into crisp PNG graphics with clear backgrounds.' },
  { from: 'jpg', to: 'webp', title: 'Convert JPG to WebP', desc: 'Shrink JPG photos up to 80% smaller into WebP without looking blurry.' },
  { from: 'png', to: 'webp', title: 'Convert PNG to WebP', desc: 'Make heavy transparent PNGs dramatically smaller in modern WebP format.' },
  { from: 'svg', to: 'ico', title: 'Convert SVG to ICO Icon', desc: 'Turn your SVG logo into a ready-to-use browser favicon.ico file.' },
  { from: 'ico', to: 'png', title: 'Convert ICO to PNG', desc: 'Extract a crisp PNG picture out of a website favicon or .ico file.' },
  { from: 'jpg', to: 'ico', title: 'Convert JPG to ICO Icon', desc: 'Turn JPG pictures or avatars into standard website favicon icons.' },
  { from: 'jpg', to: 'svg', title: 'Convert JPG to SVG', desc: 'Trace high-contrast JPG sketches and artwork into clean scalable outlines.' },
  { from: 'svg', to: 'jpg', title: 'Convert SVG to JPG', desc: 'Export SVG illustrations onto a solid white JPG image for easy sharing.' },
  { from: 'svg', to: 'webp', title: 'Convert SVG to WebP', desc: 'Save SVG graphics as super-light WebP images for fast loading pages.' },
] as const;

export const SEO_COMPRESS_FORMATS = [
  { format: 'jpg', name: 'JPEG', title: 'Shrink JPG Photos Online', desc: 'Make JPG photos much smaller while keeping faces, notes, and details clear.' },
  { format: 'png', name: 'PNG', title: 'Shrink PNG Graphics Online', desc: 'Reduce screenshot and diagram sizes without losing clear backgrounds.' },
  { format: 'webp', name: 'WebP', title: 'Shrink WebP Images Online', desc: 'Make WebP graphics even lighter for class websites and portfolios.' },
] as const;
