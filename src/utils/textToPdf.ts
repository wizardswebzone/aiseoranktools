import { sanitizeTextForWinAnsi } from './pdfPureHelpers';

export type TextPdfFontFamily = 'sans' | 'serif' | 'mono';
export type TextPdfPageSize = 'a4' | 'letter' | 'legal';
export type TextPdfMarginPreset = 'none' | 'small' | 'normal' | 'wide';
export type TextPdfDirection = 'auto' | 'ltr' | 'rtl';

export interface TextToPdfOptions {
  text: string;
  fontFamily: TextPdfFontFamily;
  fontSize: number; // 8..28 pt
  pageSize: TextPdfPageSize;
  margin: TextPdfMarginPreset;
  direction?: TextPdfDirection;
  lineSpacing?: number; // 1.2..2.0
}

export const TEXT_PDF_PAGE_DIMS: Record<TextPdfPageSize, { width: number; height: number; label: string }> = {
  a4: { width: 595.28, height: 841.89, label: 'A4' },
  letter: { width: 612, height: 792, label: 'US Letter' },
  legal: { width: 612, height: 1008, label: 'US Legal' },
};

export const TEXT_PDF_MARGINS: Record<TextPdfMarginPreset, number> = {
  none: 18,
  small: 36,
  normal: 54,
  wide: 72,
};

/**
 * Check whether input contains characters outside standard PDF WinAnsi (ISO-8859-1 / cp1252)
 * such as Urdu, Arabic, Hindi, Cyrillic, CJK, or emoji.
 */
export function hasNonWinAnsiCharacters(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0x0a || code === 0x0d || code === 0x09) continue;
    // Outside basic printable ASCII & WinAnsi printable range
    if (code < 0x20 || (code > 0x7e && code < 0xa0) || code > 0xff) {
      // Allow common typographic punctuation mapped cleanly by sanitizeTextForWinAnsi
      if (
        code === 0x2018 ||
        code === 0x2019 ||
        code === 0x201c ||
        code === 0x201d ||
        code === 0x2013 ||
        code === 0x2014 ||
        code === 0x2026 ||
        code === 0x2022 ||
        code === 0x00a0
      ) {
        continue;
      }
      return true;
    }
  }
  return false;
}

/**
 * Detect whether a text sample is predominantly RTL script (Arabic, Urdu, Persian, Hebrew).
 */
export function detectRtlDominantText(text: string): boolean {
  const rtlMatches = text.match(/[\u0590-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g);
  const ltrMatches = text.match(/[A-Za-z\u00C0-\u024F]/g);
  const rtlCount = rtlMatches ? rtlMatches.length : 0;
  const ltrCount = ltrMatches ? ltrMatches.length : 0;
  return rtlCount > 0 && rtlCount >= Math.max(1, ltrCount * 0.25);
}

/**
 * Pure line-wrapper breaking paragraphs cleanly across maxLineWidth.
 */
export function wrapParagraphByWidth(
  paragraph: string,
  measureWidth: (candidate: string) => number,
  maxWidth: number
): string[] {
  const trimmed = paragraph.replace(/\s+/g, ' ').trim();
  if (!trimmed) return [''];

  const words = trimmed.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = '';
      }
      // Break ultra-long unspaced tokens cleanly
      if (measureWidth(word) > maxWidth) {
        let chunk = '';
        for (const ch of Array.from(word)) {
          const next = chunk + ch;
          if (measureWidth(next) <= maxWidth || !chunk) {
            chunk = next;
          } else {
            lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function getCanvasFontStack(family: TextPdfFontFamily, hasArabicOrUrdu: boolean): string {
  if (family === 'mono') {
    return `'Noto Sans Arabic', 'Tahoma', 'Courier New', monospace`;
  }
  if (family === 'serif') {
    return hasArabicOrUrdu
      ? `'Noto Naskh Arabic', 'Noto Nastaliq Urdu', 'Tahoma', Georgia, 'Times New Roman', serif`
      : `Georgia, 'Times New Roman', 'Noto Naskh Arabic', serif`;
  }
  return hasArabicOrUrdu
    ? `'Noto Nastaliq Urdu', 'Noto Naskh Arabic', 'Noto Sans Arabic', 'Tahoma', 'Segoe UI', system-ui, sans-serif`
    : `'Plus Jakarta Sans', system-ui, -apple-system, 'Noto Sans Arabic', 'Tahoma', sans-serif`;
}

/**
 * Generate a multi-page PDF from plain text.
 * Uses crisp vector StandardFonts for WinAnsi LTR copy, and high-DPI shaped Canvas pages
 * for Unicode / Urdu / Arabic / RTL scripts so cursive ligatures and BiDi layout render cleanly.
 */
export async function buildTextToPdf(
  options: TextToPdfOptions,
  onProgress?: (pct: number, label?: string) => void
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  usedUnicodeShaping: boolean;
  isRtl: boolean;
}> {
  const text = (options.text || '').replace(/\r\n/g, '\n');
  if (!text.trim()) {
    throw new Error('Enter or paste text before creating a PDF.');
  }

  const pageDim = TEXT_PDF_PAGE_DIMS[options.pageSize] || TEXT_PDF_PAGE_DIMS.a4;
  const margin = TEXT_PDF_MARGINS[options.margin] ?? TEXT_PDF_MARGINS.normal;
  const fontSize = Math.max(8, Math.min(28, Number(options.fontSize) || 12));
  const lineSpacing = Math.max(1.2, Math.min(2.0, Number(options.lineSpacing) || 1.45));
  const lineHeight = fontSize * lineSpacing;

  const isNonWinAnsi = hasNonWinAnsiCharacters(text);
  const autoRtl = detectRtlDominantText(text);
  const isRtl =
    options.direction === 'rtl' ? true : options.direction === 'ltr' ? false : autoRtl;

  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

  // Vector path for WinAnsi LTR text (and headless fallback when DOM Canvas isn't mounted)
  if ((!isNonWinAnsi && !isRtl) || typeof document === 'undefined') {
    onProgress?.(25, 'Embedding typography and laying out pages...');
    const pdfDoc = await PDFDocument.create();
    const stdFont =
      options.fontFamily === 'serif'
        ? await pdfDoc.embedFont(StandardFonts.TimesRoman)
        : options.fontFamily === 'mono'
          ? await pdfDoc.embedFont(StandardFonts.Courier)
          : await pdfDoc.embedFont(StandardFonts.Helvetica);

    const maxWidth = pageDim.width - margin * 2;
    const paragraphs = text.split('\n');
    let page = pdfDoc.addPage([pageDim.width, pageDim.height]);
    let cursorY = pageDim.height - margin - fontSize;

    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const safePara = sanitizeTextForWinAnsi(paragraphs[pIdx]);
      const wrapped = wrapParagraphByWidth(
        safePara,
        (s) => stdFont.widthOfTextAtSize(s, fontSize),
        maxWidth
      );

      for (const line of wrapped) {
        if (cursorY < margin) {
          page = pdfDoc.addPage([pageDim.width, pageDim.height]);
          cursorY = pageDim.height - margin - fontSize;
        }
        if (line) {
          page.drawText(line, {
            x: margin,
            y: cursorY,
            size: fontSize,
            font: stdFont,
            color: rgb(0.08, 0.1, 0.14),
          });
        }
        cursorY -= lineHeight;
      }

      if (pIdx % 25 === 0) {
        onProgress?.(Math.min(85, 30 + Math.round((pIdx / Math.max(1, paragraphs.length)) * 55)));
      }
    }

    onProgress?.(95, 'Saving PDF...');
    const bytes = await pdfDoc.save();
    onProgress?.(100, 'Complete');
    return {
      bytes,
      pageCount: pdfDoc.getPageCount(),
      usedUnicodeShaping: false,
      isRtl: false,
    };
  }

  // Browser Unicode + RTL/LTR high-DPI Canvas shaping path (supports Urdu, Arabic, Hindi, CJK, emojis)
  onProgress?.(15, 'Preparing Unicode / RTL font shaper...');
  const dpiScale = 2; // 144 DPI equivalent for crisp sharp text without huge PDF size
  const canvasW = Math.round(pageDim.width * dpiScale);
  const canvasH = Math.round(pageDim.height * dpiScale);
  const marginPx = margin * dpiScale;
  const fontSizePx = fontSize * dpiScale;
  const lineHeightPx = lineHeight * dpiScale;
  const maxWidthPx = canvasW - marginPx * 2;
  const hasArabicOrUrdu = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
  const fontStack = getCanvasFontStack(options.fontFamily, hasArabicOrUrdu);

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 64;
  measureCanvas.height = 64;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Browser Canvas 2D context is unavailable.');
  }
  mCtx.font = `${fontSizePx}px ${fontStack}`;

  const rawParagraphs = text.split('\n');
  const allWrappedLines: string[] = [];
  for (const para of rawParagraphs) {
    const lines = wrapParagraphByWidth(para, (s) => mCtx.measureText(s).width, maxWidthPx);
    allWrappedLines.push(...lines);
  }

  const linesPerPage = Math.max(1, Math.floor((canvasH - marginPx * 2) / lineHeightPx));
  const totalPages = Math.max(1, Math.ceil(allWrappedLines.length / linesPerPage));

  const pdfDoc = await PDFDocument.create();
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = canvasW;
  pageCanvas.height = canvasH;
  const ctx = pageCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser Canvas 2D context is unavailable.');
  }

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    onProgress?.(
      Math.min(90, 20 + Math.round(((pageIdx + 1) / totalPages) * 70)),
      `Rendering Unicode page ${pageIdx + 1} of ${totalPages}...`
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.fillStyle = '#0F172A';
    ctx.font = `${fontSizePx}px ${fontStack}`;
    ctx.textBaseline = 'top';

    const startLine = pageIdx * linesPerPage;
    const pageLines = allWrappedLines.slice(startLine, startLine + linesPerPage);

    let y = marginPx;
    for (const line of pageLines) {
      if (line) {
        const lineIsRtl = options.direction === 'auto' ? detectRtlDominantText(line) : isRtl;
        ctx.direction = lineIsRtl ? 'rtl' : 'ltr';
        ctx.textAlign = lineIsRtl ? 'right' : 'left';
        const drawX = lineIsRtl ? canvasW - marginPx : marginPx;
        ctx.fillText(line, drawX, y);
      }
      y += lineHeightPx;
    }

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      pageCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Failed to render text PDF page ${pageIdx + 1}.`))),
        'image/png'
      );
    });
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
    const embedded = await pdfDoc.embedPng(pngBytes);
    const pdfPage = pdfDoc.addPage([pageDim.width, pageDim.height]);
    pdfPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: pageDim.width,
      height: pageDim.height,
    });
  }

  onProgress?.(95, 'Saving PDF...');
  const bytes = await pdfDoc.save();
  onProgress?.(100, 'Complete');
  return {
    bytes,
    pageCount: pdfDoc.getPageCount(),
    usedUnicodeShaping: true,
    isRtl,
  };
}
