export type PdfCompressionQuality = 'low' | 'medium' | 'high';

export interface PdfCompressionResult {
  bytes: Uint8Array;
  originalBytes: number;
  compressedBytes: number;
  savingsBytes: number;
  savingsPercent: number;
  imagesInspected: number;
  imagesReencoded: number;
  cannotCompressFurther: boolean;
  reason?: 'no-compressible-images' | 'already-optimized';
}

export const PDF_COMPRESSION_PRESETS: Record<
  PdfCompressionQuality,
  { label: string; jpegQuality: number; maxScale: number; description: string }
> = {
  low: {
    label: 'Strong Compression (Smallest File)',
    jpegQuality: 0.42,
    maxScale: 0.65,
    description: 'Re-encodes images at 42% JPEG quality and downscales large scans.',
  },
  medium: {
    label: 'Balanced (Recommended)',
    jpegQuality: 0.65,
    maxScale: 0.85,
    description: 'Re-encodes embedded photos at 65% JPEG quality for clean readability.',
  },
  high: {
    label: 'Light Compression (High Quality)',
    jpegQuality: 0.82,
    maxScale: 1.0,
    description: 'Re-encodes heavy images at 82% JPEG quality with original dimensions.',
  },
};

/**
 * Pure compression summary metrics calculator.
 */
export function computePdfCompressionSummary(
  originalBytes: number,
  candidateBytes: number,
  imagesInspected: number,
  imagesReencoded: number
): Omit<PdfCompressionResult, 'bytes'> {
  const cannotCompressFurther = candidateBytes >= originalBytes;
  const finalSize = cannotCompressFurther ? originalBytes : candidateBytes;
  const savingsBytes = Math.max(0, originalBytes - finalSize);
  const savingsPercent =
    originalBytes > 0 ? Number(((savingsBytes / originalBytes) * 100).toFixed(1)) : 0;

  let reason: PdfCompressionResult['reason'];
  if (cannotCompressFurther) {
    reason = imagesInspected === 0 ? 'no-compressible-images' : 'already-optimized';
  }

  return {
    originalBytes,
    compressedBytes: finalSize,
    savingsBytes,
    savingsPercent,
    imagesInspected,
    imagesReencoded,
    cannotCompressFurther,
    reason,
  };
}

/**
 * Re-encode an image Uint8Array to compressed JPEG bytes using OffscreenCanvas or Canvas.
 */
async function reencodeRasterBlobToJpeg(
  blob: Blob,
  jpegQuality: number,
  maxScale: number
): Promise<{ jpegBytes: Uint8Array; width: number; height: number } | null> {
  if (typeof createImageBitmap !== 'function') return null;
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob);
    const outW = Math.max(1, Math.round(bitmap.width * maxScale));
    const outH = Math.max(1, Math.round(bitmap.height * maxScale));

    if (typeof OffscreenCanvas !== 'undefined') {
      const canvas = new OffscreenCanvas(outW, outH);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(bitmap, 0, 0, outW, outH);
      const outBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: jpegQuality });
      return {
        jpegBytes: new Uint8Array(await outBlob.arrayBuffer()),
        width: outW,
        height: outH,
      };
    }

    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(bitmap, 0, 0, outW, outH);
      const outBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', jpegQuality)
      );
      if (!outBlob) return null;
      return {
        jpegBytes: new Uint8Array(await outBlob.arrayBuffer()),
        width: outW,
        height: outH,
      };
    }

    return null;
  } catch {
    return null;
  } finally {
    bitmap?.close();
  }
}

async function decodeFlateRawImageToBlob(
  compressed: Uint8Array,
  width: number,
  height: number,
  channels: 1 | 3
): Promise<Blob | null> {
  if (typeof DecompressionStream === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    return null;
  }
  try {
    const ds = new DecompressionStream('deflate');
    const decompressedStream = new Blob([compressed as unknown as BlobPart]).stream().pipeThrough(ds);
    const raw = new Uint8Array(await new Response(decompressedStream).arrayBuffer());
    const expectedLen = width * height * channels;
    if (raw.length < expectedLen) return null;

    const rgba = new Uint8ClampedArray(width * height * 4);
    if (channels === 3) {
      for (let i = 0, p = 0; i < width * height; i++, p += 3) {
        const q = i * 4;
        rgba[q] = raw[p];
        rgba[q + 1] = raw[p + 1];
        rgba[q + 2] = raw[p + 2];
        rgba[q + 3] = 255;
      }
    } else {
      for (let i = 0; i < width * height; i++) {
        const q = i * 4;
        const g = raw[i];
        rgba[q] = g;
        rgba[q + 1] = g;
        rgba[q + 2] = g;
        rgba[q + 3] = 255;
      }
    }

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
    return await canvas.convertToBlob({ type: 'image/png' });
  } catch {
    return null;
  }
}

/**
 * Core PDF image stream re-compressor runnable inside Web Worker or main thread.
 */
export async function compressPdfBuffer(
  buffer: ArrayBuffer,
  quality: PdfCompressionQuality,
  onProgress?: (pct: number, label?: string) => void
): Promise<PdfCompressionResult> {
  const originalBytes = buffer.byteLength;
  const preset = PDF_COMPRESSION_PRESETS[quality] || PDF_COMPRESSION_PRESETS.medium;
  const { PDFDocument, PDFName, PDFNumber, PDFRawStream } = await import('pdf-lib');

  onProgress?.(10, 'Inspecting PDF streams...');
  const pdfDoc = await PDFDocument.load(buffer, { updateMetadata: false });
  const objects = pdfDoc.context.enumerateIndirectObjects();

  let imagesInspected = 0;
  let imagesReencoded = 0;

  const imageCandidates: Array<[any, any]> = [];
  for (const [ref, obj] of objects) {
    if (obj instanceof PDFRawStream) {
      const subtype = obj.dict.get(PDFName.of('Subtype'));
      if (subtype === PDFName.of('Image')) {
        imageCandidates.push([ref, obj]);
      }
    }
  }

  imagesInspected = imageCandidates.length;

  for (let i = 0; i < imageCandidates.length; i++) {
    const [ref, stream] = imageCandidates[i];
    onProgress?.(
      Math.min(88, 15 + Math.round(((i + 1) / Math.max(1, imageCandidates.length)) * 72)),
      `Compressing embedded image ${i + 1} of ${imageCandidates.length}...`
    );

    const filter = stream.dict.get(PDFName.of('Filter'));
    const widthObj = stream.dict.get(PDFName.of('Width'));
    const heightObj = stream.dict.get(PDFName.of('Height'));
    const colorSpace = stream.dict.get(PDFName.of('ColorSpace'));
    const smask = stream.dict.get(PDFName.of('SMask'));
    const mask = stream.dict.get(PDFName.of('Mask'));
    const decodeParms = stream.dict.get(PDFName.of('DecodeParms'));

    // Skip soft masks or stencil masks to preserve transparency cleanly
    if (smask || mask) continue;

    let srcBlob: Blob | null = null;
    if (filter === PDFName.of('DCTDecode')) {
      srcBlob = new Blob([stream.contents as unknown as BlobPart], { type: 'image/jpeg' });
    } else if (
      filter === PDFName.of('FlateDecode') &&
      !decodeParms &&
      widthObj instanceof PDFNumber &&
      heightObj instanceof PDFNumber
    ) {
      const w = widthObj.asNumber();
      const h = heightObj.asNumber();
      const channels =
        colorSpace === PDFName.of('DeviceGray')
          ? 1
          : colorSpace === PDFName.of('DeviceRGB')
            ? 3
            : null;
      if (channels && w > 0 && h > 0) {
        srcBlob = await decodeFlateRawImageToBlob(stream.contents, w, h, channels);
      }
    }

    if (!srcBlob) continue;

    const reencoded = await reencodeRasterBlobToJpeg(
      srcBlob,
      preset.jpegQuality,
      preset.maxScale
    );
    if (!reencoded) continue;

    if (reencoded.jpegBytes.length < stream.contents.length) {
      const newDict = pdfDoc.context.obj({
        Type: 'XObject',
        Subtype: 'Image',
        Width: reencoded.width,
        Height: reencoded.height,
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        Filter: 'DCTDecode',
        Length: reencoded.jpegBytes.length,
      });
      const replacement = PDFRawStream.of(newDict, reencoded.jpegBytes);
      pdfDoc.context.assign(ref, replacement);
      imagesReencoded++;
    }
  }

  onProgress?.(92, 'Repacking PDF object streams...');
  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const summary = computePdfCompressionSummary(
    originalBytes,
    savedBytes.length,
    imagesInspected,
    imagesReencoded
  );

  onProgress?.(100, 'Complete');
  return {
    bytes: summary.cannotCompressFurther ? new Uint8Array(buffer) : savedBytes,
    ...summary,
  };
}

/**
 * Browser wrapper running PDF compression inside our Web Worker with clean fallback.
 */
export async function compressPdfFile(
  file: File,
  quality: PdfCompressionQuality,
  onProgress?: (pct: number, label?: string) => void
): Promise<PdfCompressionResult> {
  const buffer = await file.arrayBuffer();
  if (typeof Worker !== 'undefined') {
    try {
      const copyBuf = buffer.slice(0);
      const { runPdfWorkerTask } = await import('./pdfTools');
      const res = await runPdfWorkerTask<{
        buffer: ArrayBuffer;
        originalBytes: number;
        compressedBytes: number;
        savingsBytes: number;
        savingsPercent: number;
        imagesInspected: number;
        imagesReencoded: number;
        cannotCompressFurther: boolean;
        reason?: 'no-compressible-images' | 'already-optimized';
      }>({ action: 'compressPdf', buffer: copyBuf, quality }, [copyBuf], onProgress);

      return {
        bytes: new Uint8Array(res.buffer),
        originalBytes: res.originalBytes,
        compressedBytes: res.compressedBytes,
        savingsBytes: res.savingsBytes,
        savingsPercent: res.savingsPercent,
        imagesInspected: res.imagesInspected,
        imagesReencoded: res.imagesReencoded,
        cannotCompressFurther: res.cannotCompressFurther,
        reason: res.reason,
      };
    } catch {
      // Fall back to in-thread processing below
    }
  }
  return compressPdfBuffer(buffer, quality, onProgress);
}
