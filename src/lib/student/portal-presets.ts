export interface PortalPreset {
  id: string;
  portalSlug: string;
  portalName: string;
  requirementSlug: string;
  label: string;
  category: 'photo' | 'signature' | 'document';
  maxBytes: number;
  minBytes?: number;
  dimensions?: { w: number; h: number };
  physicalSizeNote?: string;
  format: 'jpg' | 'png' | 'pdf';
  notes?: string;
  sourceUrl: string;
  verifiedOn: string;
}

export const PORTAL_VERIFICATION_NOTICE =
  'Verified Dec 2026 — always check the current notification. Official exam notices can update file rules at any time.';

export const PORTAL_PRESETS: PortalPreset[] = [
  {
    id: 'ssc-signature-20kb',
    portalSlug: 'ssc',
    portalName: 'SSC CGL / CHSL / MTS',
    requirementSlug: 'signature-20kb',
    label: 'SSC — Signature',
    category: 'signature',
    maxBytes: 20 * 1024,
    minBytes: 10 * 1024,
    dimensions: { w: 360, h: 120 },
    physicalSizeNote: 'Approx. 6.0 cm × 2.0 cm',
    format: 'jpg',
    notes:
      'Running handwriting in dark ink on white paper (do not write in CAPITAL letters). Note: SSC now captures candidate photos live via webcam/phone.',
    sourceUrl: 'https://ssc.gov.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'upsc-photo-200kb',
    portalSlug: 'upsc',
    portalName: 'UPSC CSE / IAS',
    requirementSlug: 'passport-photo',
    label: 'UPSC — Passport Photo',
    category: 'photo',
    maxBytes: 200 * 1024,
    minBytes: 20 * 1024,
    dimensions: { w: 500, h: 500 },
    physicalSizeNote: '350 × 350 px to 1000 × 1000 px',
    format: 'jpg',
    notes:
      'Plain white background with ~75% face coverage and both ears clearly visible.',
    sourceUrl: 'https://upsconline.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'upsc-signature-100kb',
    portalSlug: 'upsc',
    portalName: 'UPSC CSE / IAS',
    requirementSlug: 'signature',
    label: 'UPSC — Signature',
    category: 'signature',
    maxBytes: 100 * 1024,
    minBytes: 20 * 1024,
    dimensions: { w: 450, h: 450 },
    physicalSizeNote: '350 – 500 px range',
    format: 'jpg',
    notes: 'Black ink handwritten signature on plain white unlined paper.',
    sourceUrl: 'https://upsconline.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'jee-main-photo-200kb',
    portalSlug: 'jee-main',
    portalName: 'NTA JEE Main',
    requirementSlug: 'passport-photo',
    label: 'JEE Main — Passport Photo',
    category: 'photo',
    maxBytes: 200 * 1024,
    minBytes: 10 * 1024,
    dimensions: { w: 350, h: 450 },
    physicalSizeNote: '3.5 cm × 4.5 cm',
    format: 'jpg',
    notes:
      'White background with 80% face coverage including ears visible, without mask or tinted glasses.',
    sourceUrl: 'https://jeemain.nta.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'jee-main-signature-100kb',
    portalSlug: 'jee-main',
    portalName: 'NTA JEE Main',
    requirementSlug: 'signature',
    label: 'JEE Main — Signature',
    category: 'signature',
    maxBytes: 100 * 1024,
    minBytes: 10 * 1024,
    dimensions: { w: 350, h: 150 },
    physicalSizeNote: '3.5 cm × 1.5 cm',
    format: 'jpg',
    notes: 'Running signature in black or dark blue ink on plain white paper.',
    sourceUrl: 'https://jeemain.nta.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'jee-main-certificate-300kb',
    portalSlug: 'jee-main',
    portalName: 'NTA JEE Main',
    requirementSlug: 'certificate-pdf',
    label: 'JEE Main — Certificate PDF',
    category: 'document',
    maxBytes: 300 * 1024,
    minBytes: 50 * 1024,
    format: 'pdf',
    notes: 'Class 10 / category / birth certificate upload PDF limit.',
    sourceUrl: 'https://jeemain.nta.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'neet-photo-200kb',
    portalSlug: 'neet',
    portalName: 'NTA NEET (UG)',
    requirementSlug: 'passport-photo',
    label: 'NEET — Passport Photo',
    category: 'photo',
    maxBytes: 200 * 1024,
    minBytes: 10 * 1024,
    dimensions: { w: 350, h: 450 },
    physicalSizeNote: '3.5 cm × 4.5 cm',
    format: 'jpg',
    notes:
      'White background with 80% face visibility including ears. Check active bulletin for name/date caption rules.',
    sourceUrl: 'https://neet.nta.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'neet-signature-30kb',
    portalSlug: 'neet',
    portalName: 'NTA NEET (UG)',
    requirementSlug: 'signature-30kb',
    label: 'NEET — Signature',
    category: 'signature',
    maxBytes: 30 * 1024,
    minBytes: 4 * 1024,
    dimensions: { w: 350, h: 150 },
    physicalSizeNote: 'White paper · running script',
    format: 'jpg',
    notes: 'Black pen running handwriting on white paper (do not sign in CAPITAL letters).',
    sourceUrl: 'https://neet.nta.nic.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'ibps-photo-50kb',
    portalSlug: 'ibps',
    portalName: 'IBPS PO / Clerk / RRB',
    requirementSlug: 'passport-photo-50kb',
    label: 'IBPS — Passport Photo',
    category: 'photo',
    maxBytes: 50 * 1024,
    minBytes: 20 * 1024,
    dimensions: { w: 200, h: 230 },
    physicalSizeNote: '4.5 cm × 3.5 cm (200 × 230 px)',
    format: 'jpg',
    notes:
      'Light/white background passport photo (IBPS forms also capture a live photo during submission).',
    sourceUrl: 'https://www.ibps.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'ibps-signature-20kb',
    portalSlug: 'ibps',
    portalName: 'IBPS PO / Clerk / RRB',
    requirementSlug: 'signature-20kb',
    label: 'IBPS — Signature',
    category: 'signature',
    maxBytes: 20 * 1024,
    minBytes: 10 * 1024,
    dimensions: { w: 140, h: 60 },
    physicalSizeNote: '140 × 60 px',
    format: 'jpg',
    notes: 'Signed with black ink pen on white paper; not in CAPITAL letters.',
    sourceUrl: 'https://www.ibps.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'ibps-thumb-50kb',
    portalSlug: 'ibps',
    portalName: 'IBPS PO / Clerk / RRB',
    requirementSlug: 'left-thumb-50kb',
    label: 'IBPS — Left Thumb Impression',
    category: 'photo',
    maxBytes: 50 * 1024,
    minBytes: 20 * 1024,
    dimensions: { w: 240, h: 240 },
    physicalSizeNote: '3 cm × 3 cm (240 × 240 px)',
    format: 'jpg',
    notes: 'Clear black or blue ink pad impression on white paper.',
    sourceUrl: 'https://www.ibps.in',
    verifiedOn: '2026-12-14',
  },
  {
    id: 'ibps-declaration-100kb',
    portalSlug: 'ibps',
    portalName: 'IBPS PO / Clerk / RRB',
    requirementSlug: 'declaration-100kb',
    label: 'IBPS — Handwritten Declaration',
    category: 'photo',
    maxBytes: 100 * 1024,
    minBytes: 50 * 1024,
    dimensions: { w: 800, h: 400 },
    physicalSizeNote: '10 cm × 5 cm (800 × 400 px)',
    format: 'jpg',
    notes:
      'Written in English in candidate handwriting (not CAPITAL letters) using black ink on white paper.',
    sourceUrl: 'https://www.ibps.in',
    verifiedOn: '2026-12-14',
  },
];

export function findPortalPreset(
  portalSlug: string,
  requirementSlug: string
): PortalPreset | undefined {
  return PORTAL_PRESETS.find(
    (p) =>
      p.portalSlug.toLowerCase() === portalSlug.toLowerCase() &&
      p.requirementSlug.toLowerCase() === requirementSlug.toLowerCase()
  );
}

export function getPortalPresetById(id: string): PortalPreset | undefined {
  return PORTAL_PRESETS.find((p) => p.id === id);
}
