export type ImageOutputFormat = 'png' | 'jpeg' | 'webp';
export type PdfPageSizeOption = 'fit' | 'a4' | 'letter';
export type PdfOrientationOption = 'auto' | 'portrait' | 'landscape';
export type PdfMarginOption = 'none' | 'small' | 'medium';
export type ExifOrientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface PdfPlacementRect {
  pageWidth: number;
  pageHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

export function parseJpegExifOrientation(bytes: Uint8Array): ExifOrientation {
  if (!bytes || bytes.length < 12) return 1;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;

  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;

    const segLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (segLength < 2) break;

    if (marker === 0xe1 && offset + 10 <= bytes.length) {
      if (
        bytes[offset + 4] === 0x45 &&
        bytes[offset + 5] === 0x78 &&
        bytes[offset + 6] === 0x69 &&
        bytes[offset + 7] === 0x66 &&
        bytes[offset + 8] === 0x00 &&
        bytes[offset + 9] === 0x00
      ) {
        const tiffStart = offset + 10;
        if (tiffStart + 8 > bytes.length) return 1;

        const byteOrder = (bytes[tiffStart] << 8) | bytes[tiffStart + 1];
        const little = byteOrder === 0x4949;
        const big = byteOrder === 0x4d4d;
        if (!little && !big) return 1;

        const readU16 = (pos: number): number => {
          if (pos + 2 > bytes.length) return 0;
          return little
            ? bytes[pos] | (bytes[pos + 1] << 8)
            : (bytes[pos] << 8) | bytes[pos + 1];
        };
        const readU32 = (pos: number): number => {
          if (pos + 4 > bytes.length) return 0;
          return little
            ? (bytes[pos] |
                (bytes[pos + 1] << 8) |
                (bytes[pos + 2] << 16) |
                (bytes[pos + 3] << 24)) >>>
                0
            : ((bytes[pos] << 24) |
                (bytes[pos + 1] << 16) |
                (bytes[pos + 2] << 8) |
                bytes[pos + 3]) >>>
                0;
        };

        if (readU16(tiffStart + 2) !== 0x002a) return 1;
        const ifdOffset = readU32(tiffStart + 4);
        const ifdStart = tiffStart + ifdOffset;
        if (ifdStart + 2 > bytes.length) return 1;

        const entries = readU16(ifdStart);
        for (let i = 0; i < entries; i++) {
          const entryPos = ifdStart + 2 + i * 12;
          if (entryPos + 12 > bytes.length) break;
          const tag = readU16(entryPos);
          if (tag === 0x0112) {
            const val = readU16(entryPos + 8);
            if (val >= 1 && val <= 8) return val as ExifOrientation;
            return 1;
          }
        }
        return 1;
      }
    }

    offset += 2 + segLength;
  }

  return 1;
}

export function getOrientedDimensions(
  width: number,
  height: number,
  orientation: ExifOrientation
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  if (orientation >= 5 && orientation <= 8) {
    return { width: safeH, height: safeW };
  }
  return { width: safeW, height: safeH };
}

export function clampResizeDimensions(
  origWidth: number,
  origHeight: number,
  targetWidth: number,
  targetHeight: number,
  allowUpscale = false
): { width: number; height: number; wasClamped: boolean } {
  const safeOrigW = Math.max(1, Math.round(origWidth));
  const safeOrigH = Math.max(1, Math.round(origHeight));
  const safeTargetW = Math.max(1, Math.round(targetWidth));
  const safeTargetH = Math.max(1, Math.round(targetHeight));

  if (allowUpscale) {
    return { width: safeTargetW, height: safeTargetH, wasClamped: false };
  }

  if (safeTargetW <= safeOrigW && safeTargetH <= safeOrigH) {
    return { width: safeTargetW, height: safeTargetH, wasClamped: false };
  }

  const scale = Math.min(safeOrigW / safeTargetW, safeOrigH / safeTargetH);
  return {
    width: Math.max(1, Math.round(safeTargetW * scale)),
    height: Math.max(1, Math.round(safeTargetH * scale)),
    wasClamped: true,
  };
}

export function applyExifOrientationTransform(
  ctx: CanvasRenderingContext2D,
  destW: number,
  destH: number,
  orientation: ExifOrientation
): { drawW: number; drawH: number } {
  switch (orientation) {
    case 2:
      ctx.transform(-1, 0, 0, 1, destW, 0);
      return { drawW: destW, drawH: destH };
    case 3:
      ctx.transform(-1, 0, 0, -1, destW, destH);
      return { drawW: destW, drawH: destH };
    case 4:
      ctx.transform(1, 0, 0, -1, 0, destH);
      return { drawW: destW, drawH: destH };
    case 5:
      ctx.transform(0, 1, 1, 0, 0, 0);
      return { drawW: destH, drawH: destW };
    case 6:
      ctx.transform(0, 1, -1, 0, destW, 0);
      return { drawW: destH, drawH: destW };
    case 7:
      ctx.transform(0, -1, -1, 0, destW, destH);
      return { drawW: destH, drawH: destW };
    case 8:
      ctx.transform(0, -1, 1, 0, 0, destH);
      return { drawW: destH, drawH: destW };
    case 1:
    default:
      return { drawW: destW, drawH: destH };
  }
}

export function formatToMime(format: ImageOutputFormat): string {
  if (format === 'jpeg') return 'image/jpeg';
  if (format === 'webp') return 'image/webp';
  return 'image/png';
}

export function buildConvertedFileName(
  originalName: string,
  targetFormat: ImageOutputFormat | 'pdf' | 'docx' | 'txt',
  suffix = ''
): string {
  const cleanName = (originalName || 'image').trim();
  const dotIdx = cleanName.lastIndexOf('.');
  const base = dotIdx > 0 ? cleanName.slice(0, dotIdx) : cleanName;
  const safeBase = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
  const ext = targetFormat === 'jpeg' ? 'jpg' : targetFormat;
  return `${safeBase}${suffix}.${ext}`;
}

export function computePdfImagePlacement(
  imgWidth: number,
  imgHeight: number,
  pageSize: PdfPageSizeOption,
  orientation: PdfOrientationOption,
  margin: PdfMarginOption
): PdfPlacementRect {
  const marginPt = margin === 'medium' ? 36 : margin === 'small' ? 18 : 0;
  const safeW = Math.max(1, imgWidth);
  const safeH = Math.max(1, imgHeight);

  if (pageSize === 'fit') {
    const pageWidth = safeW + marginPt * 2;
    const pageHeight = safeH + marginPt * 2;
    return {
      pageWidth,
      pageHeight,
      drawX: marginPt,
      drawY: marginPt,
      drawWidth: safeW,
      drawHeight: safeH,
    };
  }

  const basePortrait = pageSize === 'a4' ? { w: 595.28, h: 841.89 } : { w: 612, h: 792 };
  const useLandscape =
    orientation === 'landscape' || (orientation === 'auto' && safeW > safeH);

  const pageWidth = useLandscape ? basePortrait.h : basePortrait.w;
  const pageHeight = useLandscape ? basePortrait.w : basePortrait.h;

  const availW = Math.max(10, pageWidth - marginPt * 2);
  const availH = Math.max(10, pageHeight - marginPt * 2);
  const scale = Math.min(availW / safeW, availH / safeH);

  const drawWidth = Math.round(safeW * scale * 100) / 100;
  const drawHeight = Math.round(safeH * scale * 100) / 100;
  const drawX = Math.round(((pageWidth - drawWidth) / 2) * 100) / 100;
  const drawY = Math.round(((pageHeight - drawHeight) / 2) * 100) / 100;

  return { pageWidth, pageHeight, drawX, drawY, drawWidth, drawHeight };
}
