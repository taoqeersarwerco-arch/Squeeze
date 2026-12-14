import fs from 'node:fs';
import path from 'node:path';

const indexHtmlPath = path.join(process.cwd(), '.next', 'server', 'app', 'index.html');
const chunksDir = path.join(process.cwd(), '.next', 'static', 'chunks');

if (!fs.existsSync(indexHtmlPath)) {
  console.error('Missing .next/server/app/index.html — run `npm run build` first.');
  process.exit(1);
}

const html = fs.readFileSync(indexHtmlPath, 'utf8');
const matches = [...html.matchAll(/\/_next\/static\/chunks\/([^"]+\.js)/g)].map((m) => m[1]);
const uniqueChunks = [...new Set(matches)];

// Uncompressed ceiling across initial JS chunks (Next + React runtime + UI)
const MAX_UNCOMPRESSED_HOME_JS_BYTES = 1050 * 1024;
const FORBIDDEN_MARKERS = [
  '@huggingface/transformers',
  'Florence2ForConditionalGeneration',
  'tesseract.js-core',
  'Stuk/jszip',
  'PDFJS',
];

let totalJsBytes = 0;
const report = [];

for (const chunkName of uniqueChunks) {
  const fullPath = path.join(chunksDir, chunkName);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, 'utf8');
  const sizeBytes = Buffer.byteLength(content, 'utf8');
  totalJsBytes += sizeBytes;

  for (const marker of FORBIDDEN_MARKERS) {
    if (content.includes(marker)) {
      console.error(
        `Bundle budget failure: Homepage chunk "${chunkName}" unexpectedly contains "${marker}".`
      );
      process.exit(1);
    }
  }

  report.push({ chunk: chunkName, kb: Number((sizeBytes / 1024).toFixed(1)) });
}

const totalKb = Number((totalJsBytes / 1024).toFixed(1));
console.log(
  `Homepage initial JS chunks (${uniqueChunks.length} files): ${totalKb} KB raw (budget <= ${(
    MAX_UNCOMPRESSED_HOME_JS_BYTES / 1024
  ).toFixed(0)} KB). Heavy deps absent: OK`
);

if (totalJsBytes > MAX_UNCOMPRESSED_HOME_JS_BYTES) {
  console.error(
    `Bundle budget failure: ${totalKb} KB exceeds limit ${(
      MAX_UNCOMPRESSED_HOME_JS_BYTES / 1024
    ).toFixed(0)} KB.`
  );
  process.exit(1);
}
