export type SlideLayoutPreset = '2-up' | '4-up' | '6-up';

export interface NUpSlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
  noteArea?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface NUpSheetSpec {
  sheetWidth: number;
  sheetHeight: number;
  slots: NUpSlotRect[];
}

/**
 * Pure geometry calculator for 2-up, 4-up, and 6-up lecture slide handouts on A4 paper.
 */
export function computeNUpSheetSpec(
  preset: SlideLayoutPreset,
  includeNoteLines = false
): NUpSheetSpec {
  const A4_PORTRAIT_W = 595.28;
  const A4_PORTRAIT_H = 841.89;
  const A4_LANDSCAPE_W = 841.89;
  const A4_LANDSCAPE_H = 595.28;
  const MARGIN = 28;
  const GAP = 18;

  if (preset === '2-up') {
    const W = A4_PORTRAIT_W;
    const H = A4_PORTRAIT_H;
    const innerW = W - MARGIN * 2;
    const innerH = H - MARGIN * 2 - GAP;
    const rowH = innerH / 2;

    if (includeNoteLines) {
      const slideW = innerW * 0.56;
      const noteW = innerW - slideW - GAP;
      return {
        sheetWidth: W,
        sheetHeight: H,
        slots: [
          {
            x: MARGIN,
            y: H - MARGIN - rowH,
            width: slideW,
            height: rowH,
            noteArea: {
              x: MARGIN + slideW + GAP,
              y: H - MARGIN - rowH,
              width: noteW,
              height: rowH,
            },
          },
          {
            x: MARGIN,
            y: MARGIN,
            width: slideW,
            height: rowH,
            noteArea: {
              x: MARGIN + slideW + GAP,
              y: MARGIN,
              width: noteW,
              height: rowH,
            },
          },
        ],
      };
    }

    return {
      sheetWidth: W,
      sheetHeight: H,
      slots: [
        { x: MARGIN, y: H - MARGIN - rowH, width: innerW, height: rowH },
        { x: MARGIN, y: MARGIN, width: innerW, height: rowH },
      ],
    };
  }

  const cols = preset === '4-up' ? 2 : 3;
  const rows = 2;
  const W = A4_LANDSCAPE_W;
  const H = A4_LANDSCAPE_H;
  const cellW = (W - MARGIN * 2 - GAP * (cols - 1)) / cols;
  const cellH = (H - MARGIN * 2 - GAP * (rows - 1)) / rows;
  const slots: NUpSlotRect[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({
        x: MARGIN + c * (cellW + GAP),
        y: H - MARGIN - (r + 1) * cellH - r * GAP,
        width: cellW,
        height: cellH,
      });
    }
  }

  return { sheetWidth: W, sheetHeight: H, slots };
}

export interface CreateHandoutOptions {
  preset: SlideLayoutPreset;
  includeBorders?: boolean;
  includeNoteLines?: boolean;
}

export async function createSlideHandoutPdf(
  sourceBytes: ArrayBuffer | Uint8Array,
  options: CreateHandoutOptions
): Promise<{ bytes: Uint8Array; sourcePages: number; handoutPages: number }> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const srcDoc = await PDFDocument.load(sourceBytes, { ignoreEncryption: false });
  const srcCount = srcDoc.getPageCount();
  if (srcCount === 0) {
    throw new Error('This PDF has no slides.');
  }

  const outDoc = await PDFDocument.create();
  const embeddedPages = await outDoc.embedPdf(srcDoc, srcDoc.getPageIndices());
  const useNotes = options.preset === '2-up' && Boolean(options.includeNoteLines);
  const spec = computeNUpSheetSpec(options.preset, useNotes);
  const perSheet = spec.slots.length;

  for (let start = 0; start < embeddedPages.length; start += perSheet) {
    const sheet = outDoc.addPage([spec.sheetWidth, spec.sheetHeight]);

    for (let slotIdx = 0; slotIdx < perSheet; slotIdx++) {
      const slideIdx = start + slotIdx;
      if (slideIdx >= embeddedPages.length) break;

      const embedded = embeddedPages[slideIdx];
      const slot = spec.slots[slotIdx];
      const scale = Math.min(
        slot.width / Math.max(1, embedded.width),
        slot.height / Math.max(1, embedded.height)
      );
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      const drawX = slot.x + (slot.width - drawW) / 2;
      const drawY = slot.y + (slot.height - drawH) / 2;

      sheet.drawPage(embedded, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      if (options.includeBorders ?? true) {
        sheet.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.75, 0.77, 0.82),
          borderWidth: 0.75,
        });
      }

      if (slot.noteArea) {
        const lineSpacing = 22;
        const count = Math.floor(slot.noteArea.height / lineSpacing);
        for (let l = 1; l <= count; l++) {
          const lineY = slot.noteArea.y + slot.noteArea.height - l * lineSpacing;
          sheet.drawLine({
            start: { x: slot.noteArea.x, y: lineY },
            end: { x: slot.noteArea.x + slot.noteArea.width, y: lineY },
            thickness: 0.5,
            color: rgb(0.8, 0.82, 0.86),
          });
        }
      }
    }
  }

  return {
    bytes: await outDoc.save({ useObjectStreams: true }),
    sourcePages: srcCount,
    handoutPages: outDoc.getPageCount(),
  };
}
