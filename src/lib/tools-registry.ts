import type { SupportedFormat } from './types';

export type ToolCategoryId = 'pdf' | 'student' | 'image';

export type ToolStatus = 'live' | 'phase-4';

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  accentLabel: string;
}

export type ToolGroupId =
  | 'pdf-edit'
  | 'pdf-convert'
  | 'student-scans'
  | 'student-study'
  | 'compress'
  | 'convert'
  | 'prompt';

export interface StudentToolEntry {
  id: string;
  category: ToolCategoryId;
  group: ToolGroupId;
  spaceLabel: string;
  title: string;
  shortTitle: string;
  desc: string;
  href: string;
  status: ToolStatus;
  badge?: string;
  keywords: string[];
  targetFormat?: SupportedFormat;
  fromFormat?: SupportedFormat;
}

export interface StudentPresetTile {
  id: string;
  title: string;
  subtitle: string;
  format: SupportedFormat;
  quality: number;
  badge?: string;
}

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  {
    id: 'pdf',
    label: 'PDF Tools',
    shortLabel: 'PDF',
    tagline: 'Shrink, combine & clean PDFs',
    description: 'Edit, compress, combine, and convert study PDFs right in one space.',
    accentLabel: '7 PDF tools',
  },
  {
    id: 'student',
    label: 'Student Kit',
    shortLabel: 'Student Kit',
    tagline: 'Forms, lecture slides & notes',
    description: 'Built for exam uploads, 4-up slide handouts, whiteboard photos, and ZIP folders.',
    accentLabel: '6 student helpers',
  },
  {
    id: 'image',
    label: 'Image Tools',
    shortLabel: 'Images',
    tagline: 'Resize, shrink, swap formats & prompts',
    description: 'Convert photos cleanly, shrink file sizes, or turn any reference image into a prompt.',
    accentLabel: 'Resize, convert & prompt',
  },
];

/** Plain-English cockpit quick presets (all live today on `/`). */
export const STUDENT_PRESET_TILES: StudentPresetTile[] = [
  {
    id: 'smallest',
    title: 'Smallest File',
    subtitle: 'Shrinks photos without blurring',
    format: 'webp',
    quality: 0.78,
    badge: 'Recommended',
  },
  {
    id: 'clear-bg',
    title: 'Clear Background',
    subtitle: 'Crisp diagrams & logos (PNG)',
    format: 'png',
    quality: 1.0,
  },
  {
    id: 'portal-jpg',
    title: 'Exam / Portal Photo',
    subtitle: 'Works on every upload form',
    format: 'jpg',
    quality: 0.85,
  },
  {
    id: 'site-icon',
    title: 'Website Icon',
    subtitle: 'Turns art into favicon.ico',
    format: 'ico',
    quality: 1.0,
  },
];

export const PDF_TOOLS: StudentToolEntry[] = [
  {
    id: 'pdf-compress',
    category: 'pdf',
    group: 'pdf-edit',
    spaceLabel: 'Edit & Organize',
    title: 'Compress PDF',
    shortTitle: 'Compress',
    desc: 'Make bulky PDFs fit under 200 KB, 500 KB, 1 MB, or 2 MB assignment limits.',
    href: '/pdf/compress',
    status: 'live',
    keywords: ['compress pdf', 'shrink pdf', 'reduce pdf size', 'under 1mb', 'portal limit'],
  },
  {
    id: 'pdf-merge',
    category: 'pdf',
    group: 'pdf-edit',
    spaceLabel: 'Edit & Organize',
    title: 'Merge PDFs',
    shortTitle: 'Merge',
    desc: 'Join multiple PDFs or photos into one clean file in the exact order you want.',
    href: '/pdf/merge',
    status: 'live',
    keywords: ['merge pdf', 'combine pdf', 'join pdf pages', 'append'],
  },
  {
    id: 'pdf-split',
    category: 'pdf',
    group: 'pdf-edit',
    spaceLabel: 'Edit & Organize',
    title: 'Split PDF',
    shortTitle: 'Split',
    desc: 'Pull out just the pages or chapter you need from a long reading.',
    href: '/pdf/split',
    status: 'live',
    keywords: ['split pdf', 'extract pages', 'cut pdf', 'chapter'],
  },
  {
    id: 'pdf-organize',
    category: 'pdf',
    group: 'pdf-edit',
    spaceLabel: 'Edit & Organize',
    title: 'Reorder & Rotate',
    shortTitle: 'Rotate & Order',
    desc: 'Flip sideways scans upright, remove blank sheets, and drag pages into order.',
    href: '/pdf/organize',
    status: 'live',
    keywords: ['rotate pdf', 'reorder pages', 'delete blank page', 'sideways'],
  },
  {
    id: 'pdf-edit',
    category: 'pdf',
    group: 'pdf-edit',
    spaceLabel: 'Edit & Organize',
    title: 'Edit & Sign PDF',
    shortTitle: 'Edit & Sign',
    desc: 'Add typed answers, highlight key lines, cover mistakes, or draw your signature.',
    href: '/pdf/edit',
    status: 'live',
    keywords: ['edit pdf', 'sign pdf', 'signature', 'highlight', 'fill form'],
  },
  {
    id: 'pdf-to-image',
    category: 'pdf',
    group: 'pdf-convert',
    spaceLabel: 'Convert PDF',
    title: 'PDF to Images',
    shortTitle: 'PDF to Images',
    desc: 'Save PDF pages as crisp PNG, JPG, or WebP pictures individually or in a ZIP.',
    href: '/pdf/to-image',
    status: 'live',
    keywords: ['pdf to jpg', 'pdf to png', 'pdf to images', 'export slides'],
  },
  {
    id: 'image-to-pdf',
    category: 'pdf',
    group: 'pdf-convert',
    spaceLabel: 'Convert PDF',
    title: 'Images to PDF',
    shortTitle: 'Images to PDF',
    desc: 'Turn phone photos or scans into one clean A4 or Letter PDF.',
    href: '/tools/image-to-pdf',
    status: 'live',
    keywords: ['images to pdf', 'photos to pdf', 'a4 pdf', 'scan to pdf'],
  },
];

export const STUDENT_KIT_TOOLS: StudentToolEntry[] = [
  {
    id: 'student-portal',
    category: 'student',
    group: 'student-scans',
    spaceLabel: 'Exams & Scans',
    title: 'Exam & Form Squeezer',
    shortTitle: 'Form Squeezer',
    desc: 'One-click targets for passport photos, signatures, and strict portal size caps.',
    href: '/student/portal-squeezer',
    status: 'live',
    keywords: ['exam photo', 'passport size', 'signature size', 'kb limit', 'form upload'],
  },
  {
    id: 'student-scan',
    category: 'student',
    group: 'student-scans',
    spaceLabel: 'Exams & Scans',
    title: 'Clean Note Scans',
    shortTitle: 'Clean Notes',
    desc: 'Remove gray shadows from notebook or whiteboard photos and save as PDF.',
    href: '/student/scan-notes',
    status: 'live',
    keywords: ['scan notes', 'whiteboard photo', 'clean shadows', 'notebook'],
  },
  {
    id: 'student-ocr',
    category: 'student',
    group: 'student-scans',
    spaceLabel: 'Exams & Scans',
    title: 'Copy Text from Photo',
    shortTitle: 'Copy Text',
    desc: 'Pull typed words out of screenshots or textbook photos right in your browser.',
    href: '/student/ocr',
    status: 'live',
    keywords: ['ocr', 'copy text from image', 'scan to text', 'screenshot text'],
  },
  {
    id: 'student-slides',
    category: 'student',
    group: 'student-study',
    spaceLabel: 'Slides, Notes & Folders',
    title: 'Slide Handout Maker',
    shortTitle: 'Slide Handouts',
    desc: 'Place 2, 4, or 6 lecture slides onto a single page to save ink and paper.',
    href: '/student/slides-handout',
    status: 'live',
    keywords: ['lecture slides', '4 slides per page', 'handout', 'n-up', 'print'],
  },
  {
    id: 'student-notes',
    category: 'student',
    group: 'student-study',
    spaceLabel: 'Slides, Notes & Folders',
    title: 'Notes to PDF',
    shortTitle: 'Notes to PDF',
    desc: 'Turn typed study notes and checklists into a clean, print-ready PDF handout.',
    href: '/student/markdown-to-pdf',
    status: 'live',
    keywords: ['markdown to pdf', 'notes to pdf', 'math notes', 'print assignment'],
  },
  {
    id: 'student-zip',
    category: 'student',
    group: 'student-study',
    spaceLabel: 'Slides, Notes & Folders',
    title: 'Zip Folder Maker',
    shortTitle: 'ZIP Folder',
    desc: 'Bundle project files into one ZIP archive or inspect a ZIP without leaving the browser.',
    href: '/tools/zip',
    status: 'live',
    keywords: ['zip', 'create zip', 'unzip', 'bundle assignment'],
  },
];

export const IMAGE_TOOLS: StudentToolEntry[] = [
  {
    id: 'image-to-prompt',
    category: 'image',
    group: 'prompt',
    spaceLabel: 'Shrink & Create',
    title: 'Image to Prompt',
    shortTitle: 'Image to Prompt',
    desc: 'Turn any reference picture or artwork into a clear prompt for ChatGPT, Gemini, or Midjourney.',
    href: '/tools/image-to-prompt',
    status: 'live',
    badge: 'Popular',
    keywords: ['image to prompt', 'describe image', 'chatgpt prompt', 'midjourney prompt', 'recreate image'],
  },
  // Compressors (live)
  {
    id: 'compress-jpg',
    category: 'image',
    group: 'compress',
    spaceLabel: 'Shrink & Create',
    title: 'Shrink JPG Photos',
    shortTitle: 'Shrink JPG',
    desc: 'Make camera photos and scans much smaller without looking blurry.',
    href: '/compress/jpg',
    status: 'live',
    targetFormat: 'jpg',
    keywords: ['compress jpg', 'shrink jpeg', 'reduce photo size', 'smaller jpg'],
  },
  {
    id: 'compress-png',
    category: 'image',
    group: 'compress',
    spaceLabel: 'Shrink & Create',
    title: 'Shrink PNG Graphics',
    shortTitle: 'Shrink PNG',
    desc: 'Reduce screenshot and diagram file size while keeping backgrounds clear.',
    href: '/compress/png',
    status: 'live',
    targetFormat: 'png',
    keywords: ['compress png', 'shrink screenshot', 'transparent png', 'smaller png'],
  },
  {
    id: 'compress-webp',
    category: 'image',
    group: 'compress',
    spaceLabel: 'Shrink & Create',
    title: 'Shrink WebP Images',
    shortTitle: 'Shrink WebP',
    desc: 'Make web graphics even lighter so pages and portfolios load faster.',
    href: '/compress/webp',
    status: 'live',
    targetFormat: 'webp',
    keywords: ['compress webp', 'shrink webp', 'smaller image'],
  },
  // Converters (live — matches all 15 SEO_CONVERSION_PAIRS)
  {
    id: 'convert-jpg-to-webp',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'JPG to WebP',
    shortTitle: 'JPG -> WebP',
    desc: 'Shrink standard photos up to 80% for class sites and portfolios.',
    href: '/convert/jpg-to-webp',
    status: 'live',
    fromFormat: 'jpg',
    targetFormat: 'webp',
    keywords: ['jpg to webp', 'jpeg to webp', 'smaller web photo'],
  },
  {
    id: 'convert-png-to-webp',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'PNG to WebP',
    shortTitle: 'PNG -> WebP',
    desc: 'Keep clear backgrounds while making heavy PNG graphics much smaller.',
    href: '/convert/png-to-webp',
    status: 'live',
    fromFormat: 'png',
    targetFormat: 'webp',
    keywords: ['png to webp', 'transparent webp'],
  },
  {
    id: 'convert-webp-to-jpg',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'WebP to JPG',
    shortTitle: 'WebP -> JPG',
    desc: 'Change saved WebP images into universal JPGs that any upload form accepts.',
    href: '/convert/webp-to-jpg',
    status: 'live',
    fromFormat: 'webp',
    targetFormat: 'jpg',
    keywords: ['webp to jpg', 'open webp', 'portal upload'],
  },
  {
    id: 'convert-webp-to-png',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'WebP to PNG',
    shortTitle: 'WebP -> PNG',
    desc: 'Switch WebP files into crisp PNGs for Word, Google Docs, or Canva.',
    href: '/convert/webp-to-png',
    status: 'live',
    fromFormat: 'webp',
    targetFormat: 'png',
    keywords: ['webp to png', 'webp for slides'],
  },
  {
    id: 'convert-png-to-jpg',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'PNG to JPG',
    shortTitle: 'PNG -> JPG',
    desc: 'Turn heavy screenshots into lighter JPG files for emails and forms.',
    href: '/convert/png-to-jpg',
    status: 'live',
    fromFormat: 'png',
    targetFormat: 'jpg',
    keywords: ['png to jpg', 'screenshot to jpg'],
  },
  {
    id: 'convert-jpg-to-png',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'JPG to PNG',
    shortTitle: 'JPG -> PNG',
    desc: 'Save photos as clean PNGs that never get fuzzier when edited again.',
    href: '/convert/jpg-to-png',
    status: 'live',
    fromFormat: 'jpg',
    targetFormat: 'png',
    keywords: ['jpg to png', 'jpeg to png'],
  },
  {
    id: 'convert-svg-to-png',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'SVG to PNG',
    shortTitle: 'SVG -> PNG',
    desc: 'Export crisp diagrams and icons from SVG into clear PNGs for slides.',
    href: '/convert/svg-to-png',
    status: 'live',
    fromFormat: 'svg',
    targetFormat: 'png',
    keywords: ['svg to png', 'logo to png'],
  },
  {
    id: 'convert-png-to-svg',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'PNG to SVG',
    shortTitle: 'PNG -> SVG',
    desc: 'Trace flat logos and icons into sharp graphics that never pixelate.',
    href: '/convert/png-to-svg',
    status: 'live',
    fromFormat: 'png',
    targetFormat: 'svg',
    keywords: ['png to svg', 'trace logo', 'crisp icon'],
  },
  {
    id: 'convert-png-to-ico',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'PNG to ICO',
    shortTitle: 'PNG -> ICO',
    desc: 'Turn any PNG picture into a multi-size browser or Windows icon.',
    href: '/convert/png-to-ico',
    status: 'live',
    fromFormat: 'png',
    targetFormat: 'ico',
    keywords: ['png to ico', 'favicon', 'website icon'],
  },
  {
    id: 'convert-svg-to-ico',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'SVG to ICO',
    shortTitle: 'SVG -> ICO',
    desc: 'Turn your SVG project logo into a ready-to-use favicon.ico file.',
    href: '/convert/svg-to-ico',
    status: 'live',
    fromFormat: 'svg',
    targetFormat: 'ico',
    keywords: ['svg to ico', 'favicon', 'app icon'],
  },
  {
    id: 'convert-ico-to-png',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'ICO to PNG',
    shortTitle: 'ICO -> PNG',
    desc: 'Pull a clean PNG picture out of a website favicon or `.ico` file.',
    href: '/convert/ico-to-png',
    status: 'live',
    fromFormat: 'ico',
    targetFormat: 'png',
    keywords: ['ico to png', 'extract icon'],
  },
  {
    id: 'convert-jpg-to-ico',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'JPG to ICO',
    shortTitle: 'JPG -> ICO',
    desc: 'Turn a JPG avatar or logo into a standard website icon.',
    href: '/convert/jpg-to-ico',
    status: 'live',
    fromFormat: 'jpg',
    targetFormat: 'ico',
    keywords: ['jpg to ico', 'favicon'],
  },
  {
    id: 'convert-jpg-to-svg',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'JPG to SVG',
    shortTitle: 'JPG -> SVG',
    desc: 'Trace high-contrast JPG artwork or sketches into clean scalable outlines.',
    href: '/convert/jpg-to-svg',
    status: 'live',
    fromFormat: 'jpg',
    targetFormat: 'svg',
    keywords: ['jpg to svg', 'sketch to svg'],
  },
  {
    id: 'convert-svg-to-jpg',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'SVG to JPG',
    shortTitle: 'SVG -> JPG',
    desc: 'Export an SVG chart or illustration onto a solid white JPG page.',
    href: '/convert/svg-to-jpg',
    status: 'live',
    fromFormat: 'svg',
    targetFormat: 'jpg',
    keywords: ['svg to jpg', 'chart to jpg'],
  },
  {
    id: 'convert-svg-to-webp',
    category: 'image',
    group: 'convert',
    spaceLabel: 'Change Format',
    title: 'SVG to WebP',
    shortTitle: 'SVG -> WebP',
    desc: 'Turn SVG graphics into lightweight WebP images for fast pages.',
    href: '/convert/svg-to-webp',
    status: 'live',
    fromFormat: 'svg',
    targetFormat: 'webp',
    keywords: ['svg to webp'],
  },
];

export const ALL_TOOLS: StudentToolEntry[] = [
  ...PDF_TOOLS,
  ...STUDENT_KIT_TOOLS,
  ...IMAGE_TOOLS,
];

export function getToolsByCategory(category: ToolCategoryId): StudentToolEntry[] {
  return ALL_TOOLS.filter((tool) => tool.category === category);
}

export function groupToolsBySpace(tools: StudentToolEntry[]): { space: string; items: StudentToolEntry[] }[] {
  const map = new Map<string, StudentToolEntry[]>();
  for (const tool of tools) {
    const existing = map.get(tool.spaceLabel);
    if (existing) {
      existing.push(tool);
    } else {
      map.set(tool.spaceLabel, [tool]);
    }
  }
  return Array.from(map.entries()).map(([space, items]) => ({ space, items }));
}

export function getSiblingTools(currentHref: string, limit = 6): StudentToolEntry[] {
  const liveImages = IMAGE_TOOLS.filter((tool) => tool.href !== currentHref);
  return liveImages.slice(0, limit);
}
