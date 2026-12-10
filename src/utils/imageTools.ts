/**
 * Deterministic & browser-side Image Utilities (Resize, Convert, Compress, Word/PDF Export).
 * Pure geometry and formatting functions are decoupled so Vitest can test them without DOM.
 */

import {
  applyExifOrientationTransform,
  buildConvertedFileName,
  clampResizeDimensions,
  computePdfImagePlacement,
  ExifOrientation,
  formatToMime,
  getOrientedDimensions,
  ImageOutputFormat,
  parseJpegExifOrientation,
  PdfMarginOption,
  PdfOrientationOption,
  PdfPageSizeOption,
  PdfPlacementRect,
} from './imageGeometry';

export {
  applyExifOrientationTransform,
  buildConvertedFileName,
  clampResizeDimensions,
  computePdfImagePlacement,
  formatToMime,
  getOrientedDimensions,
  parseJpegExifOrientation,
};
export type {
  ExifOrientation,
  ImageOutputFormat,
  PdfMarginOption,
  PdfOrientationOption,
  PdfPageSizeOption,
  PdfPlacementRect,
};

export interface OcrLanguageOption {
  code: string;
  label: string;
}

export const OCR_LANGUAGES: OcrLanguageOption[] = [
  { code: 'eng', label: 'English' },
  { code: 'ara', label: 'Arabic (العربية)' },
  { code: 'urd', label: 'Urdu (اردو)' },
  { code: 'spa', label: 'Spanish (Español)' },
  { code: 'fra', label: 'French (Français)' },
  { code: 'deu', label: 'German (Deutsch)' },
  { code: 'ita', label: 'Italian (Italiano)' },
  { code: 'por', label: 'Portuguese (Português)' },
  { code: 'hin', label: 'Hindi (हिन्दी)' },
];



/**
 * Pure RGBA pixel orientation helper matching EXIF tags 1..8 (for Node tests & server pipelines).
 */
export function orientRgbaBuffer(
  rgba: Uint8Array,
  width: number,
  height: number,
  orientation: ExifOrientation
): { data: Uint8Array; width: number; height: number } {
  const { width: outW, height: outH } = getOrientedDimensions(width, height, orientation);
  if (orientation === 1) {
    return { data: new Uint8Array(rgba), width: outW, height: outH };
  }

  const out = new Uint8Array(outW * outH * 4);
  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      let dx = sx;
      let dy = sy;
      switch (orientation) {
        case 2:
          dx = width - 1 - sx;
          dy = sy;
          break;
        case 3:
          dx = width - 1 - sx;
          dy = height - 1 - sy;
          break;
        case 4:
          dx = sx;
          dy = height - 1 - sy;
          break;
        case 5:
          dx = sy;
          dy = sx;
          break;
        case 6:
          dx = height - 1 - sy;
          dy = sx;
          break;
        case 7:
          dx = height - 1 - sy;
          dy = width - 1 - sx;
          break;
        case 8:
          dx = sy;
          dy = width - 1 - sx;
          break;
      }
      const sIdx = (sy * width + sx) * 4;
      const dIdx = (dy * outW + dx) * 4;
      out[dIdx] = rgba[sIdx];
      out[dIdx + 1] = rgba[sIdx + 1];
      out[dIdx + 2] = rgba[sIdx + 2];
      out[dIdx + 3] = rgba[sIdx + 3];
    }
  }
  return { data: out, width: outW, height: outH };
}

export const IMAGE_TRANSLATOR_LANGUAGES: string[] = [
  'English',
  'Spanish',
  'French',
  'German',
  'Italian',
  'Portuguese',
  'Arabic',
  'Hindi',
  'Urdu',
  'Japanese',
  'Korean',
  'Chinese (Simplified)',
  'Turkish',
  'Dutch',
];

export const IMAGE_GEN_ASPECT_RATIOS = [
  { id: '1:1', label: '1:1 Square (1024×1024)' },
  { id: '16:9', label: '16:9 Wide Banner' },
  { id: '4:3', label: '4:3 Standard' },
  { id: '3:4', label: '3:4 Portrait' },
  { id: '9:16', label: '9:16 Vertical Story' },
] as const;

export const IMAGE_GEN_STYLES = [
  { id: 'none', label: 'Natural / Default', suffix: '' },
  {
    id: 'photorealistic',
    label: 'Photorealistic',
    suffix: 'photorealistic studio photography, crisp focus, natural lighting, high detail',
  },
  {
    id: 'illustration',
    label: 'Editorial Illustration',
    suffix: 'clean modern editorial digital illustration, balanced color palette, crisp shapes',
  },
  {
    id: 'vector',
    label: 'Minimalist Vector',
    suffix: 'minimalist flat vector artwork, geometric shapes, clean white or subtle backdrop',
  },
  {
    id: 'isometric',
    label: 'Isometric 3D',
    suffix: 'clean isometric 3D render, soft studio shadows, modern tech aesthetic',
  },
  {
    id: 'product',
    label: 'Product Mockup',
    suffix: 'studio product photography, softbox lighting, clean uncluttered background',
  },
] as const;

export interface SocialResizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const SOCIAL_RESIZE_PRESETS: SocialResizePreset[] = [
  { id: 'og', label: 'Open Graph / Blog Share (1200×630)', width: 1200, height: 630 },
  { id: 'yt-thumb', label: 'YouTube Thumbnail (1280×720)', width: 1280, height: 720 },
  { id: 'ig-square', label: 'Instagram Square (1080×1080)', width: 1080, height: 1080 },
  { id: 'ig-portrait', label: 'Instagram Portrait (1080×1350)', width: 1080, height: 1350 },
  { id: 'x-header', label: 'X / Twitter Header (1500×500)', width: 1500, height: 500 },
  { id: 'linkedin', label: 'LinkedIn Share Image (1200×627)', width: 1200, height: 627 },
];

export const PASSPORT_RESIZE_PRESETS: SocialResizePreset[] = [
  { id: 'us-passport', label: 'US Passport (2×2 in · 600×600 px)', width: 600, height: 600 },
  { id: 'uk-passport', label: 'UK Passport (35×45 mm · 413×531 px)', width: 413, height: 531 },
  { id: 'pk-passport', label: 'Pakistan Passport / CNIC (35×45 mm · 413×531 px)', width: 413, height: 531 },
  { id: 'in-passport', label: 'India Passport / OCI (51×51 mm · 600×600 px)', width: 600, height: 600 },
  { id: 'in-visa', label: 'India Visa / PAN (35×45 mm · 413×531 px)', width: 413, height: 531 },
];

export function calculateAspectHeight(origWidth: number, origHeight: number, nextWidth: number): number {
  if (origWidth <= 0 || origHeight <= 0 || nextWidth <= 0) return Math.max(1, Math.round(nextWidth));
  return Math.max(1, Math.round((nextWidth * origHeight) / origWidth));
}

export function calculateAspectWidth(origWidth: number, origHeight: number, nextHeight: number): number {
  if (origWidth <= 0 || origHeight <= 0 || nextHeight <= 0) return Math.max(1, Math.round(nextHeight));
  return Math.max(1, Math.round((nextHeight * origWidth) / origHeight));
}

export function calculatePercentageDimensions(
  origWidth: number,
  origHeight: number,
  percent: number,
  allowUpscale = false
): { width: number; height: number } {
  const maxPct = allowUpscale ? 400 : 100;
  const safePct = Math.min(maxPct, Math.max(5, Number(percent) || 100));
  const factor = safePct / 100;
  return {
    width: Math.max(1, Math.round(origWidth * factor)),
    height: Math.max(1, Math.round(origHeight * factor)),
  };
}

export function computeSavingsPercent(originalBytes: number, compressedBytes: number): number {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) return 0;
  const diff = originalBytes - compressedBytes;
  return Math.round((diff / originalBytes) * 1000) / 10;
}



/**
 * Browser-only: Read EXIF orientation and oriented natural dimensions of an image File.
 */
export async function loadImageElementFromFile(file: File): Promise<{
  img: HTMLImageElement;
  width: number;
  height: number;
  orientation: ExifOrientation;
  revoke: () => void;
}> {
  const headerBuf = await file.slice(0, 65536).arrayBuffer();
  const orientation = parseJpegExifOrientation(new Uint8Array(headerBuf));

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        orientation,
        revoke: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image "${file.name}".`));
    };
    img.src = url;
  });
}

/**
 * Browser-only: Resize and/or convert an image using OffscreenCanvas Web Worker when available
 * (falling back to HTML5 Canvas) with EXIF orientation normalization and no-upscale guard.
 */
export async function processImageViaCanvas(
  file: File,
  options: {
    targetWidth?: number;
    targetHeight?: number;
    format: ImageOutputFormat;
    quality?: number; // 0.1 to 1.0
    backgroundColor?: string;
    allowUpscale?: boolean;
    onProgress?: (pct: number) => void;
  }
): Promise<{ blob: Blob; width: number; height: number; wasClamped: boolean }> {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    try {
      const worker = new Worker(new URL('../workers/imageWorker.ts', import.meta.url), {
        type: 'module',
      });
      const workerOptions = {
        targetWidth: options.targetWidth,
        targetHeight: options.targetHeight,
        format: options.format,
        quality: options.quality,
        backgroundColor: options.backgroundColor,
        allowUpscale: options.allowUpscale,
      };
      return await new Promise<{ blob: Blob; width: number; height: number; wasClamped: boolean }>(
        (resolve, reject) => {
          worker.onmessage = (event: MessageEvent<any>) => {
            const msg = event.data;
            if (msg?.type === 'progress') {
              options.onProgress?.(msg.pct);
              return;
            }
            if (msg?.type === 'result') {
              worker.terminate();
              if (msg.ok && msg.result) {
                options.onProgress?.(100);
                resolve(msg.result);
              } else {
                reject(new Error(msg?.error || 'Image worker failed.'));
              }
            }
          };
          worker.onerror = (err) => {
            worker.terminate();
            reject(err);
          };
          worker.postMessage({ id: 1, file, options: workerOptions });
        }
      );
    } catch {
      // Fallback to main-thread Canvas below if OffscreenCanvas or Worker fails
    }
  }

  options.onProgress?.(20);
  const headerBuf = await file.slice(0, 65536).arrayBuffer();
  const orientation = parseJpegExifOrientation(new Uint8Array(headerBuf));

  let source: CanvasImageSource;
  let naturalW = 1;
  let naturalH = 1;
  let applyManualOrientation = false;
  let cleanup: () => void = () => {};

  if (typeof createImageBitmap === 'function') {
    try {
      // Decode raw orientation so we apply exact EXIF transform deterministically once
      const bitmap = await createImageBitmap(file, { imageOrientation: 'none' });
      const oriented = getOrientedDimensions(bitmap.width, bitmap.height, orientation);
      source = bitmap;
      naturalW = oriented.width;
      naturalH = oriented.height;
      applyManualOrientation = orientation !== 1;
      cleanup = () => bitmap.close?.();
    } catch {
      const loaded = await loadImageElementFromFile(file);
      source = loaded.img;
      naturalW = loaded.width;
      naturalH = loaded.height;
      applyManualOrientation = false;
      cleanup = loaded.revoke;
    }
  } else {
    const loaded = await loadImageElementFromFile(file);
    source = loaded.img;
    naturalW = loaded.width;
    naturalH = loaded.height;
    applyManualOrientation = false;
    cleanup = loaded.revoke;
  }

  try {
    const clamped = clampResizeDimensions(
      naturalW,
      naturalH,
      options.targetWidth || naturalW,
      options.targetHeight || naturalH,
      options.allowUpscale ?? false
    );
    const targetW = clamped.width;
    const targetH = clamped.height;

    options.onProgress?.(60);
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser Canvas 2D context unavailable.');

    if (options.format === 'jpeg' || options.backgroundColor) {
      ctx.fillStyle = options.backgroundColor || '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    if (applyManualOrientation) {
      const { drawW, drawH } = applyExifOrientationTransform(ctx, targetW, targetH, orientation);
      ctx.drawImage(source, 0, 0, drawW, drawH);
    } else {
      ctx.drawImage(source, 0, 0, targetW, targetH);
    }
    ctx.restore();

    const mime = formatToMime(options.format);
    const q = Math.min(1, Math.max(0.1, options.quality ?? 0.9));

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error(`Failed to encode image as ${options.format.toUpperCase()}.`));
        },
        mime,
        options.format === 'png' ? undefined : q
      );
    });

    options.onProgress?.(100);
    return { blob, width: targetW, height: targetH, wasClamped: clamped.wasClamped };
  } finally {
    cleanup();
  }
}

/**
 * Browser-only: Compress image using browser-image-compression (in Web Worker), normalizing EXIF orientation
 * and stepping down quality/format when needed so compressed output stays smaller than original.
 */
export async function compressImageBrowser(
  file: File,
  options: {
    quality: number; // 0.1 - 1.0
    maxWidthOrHeight?: number;
    targetMaxBytes?: number;
    outputFormat?: ImageOutputFormat | 'original';
    onProgress?: (pct: number) => void;
  }
): Promise<{ blob: Blob; format: ImageOutputFormat; width: number; height: number }> {
  options.onProgress?.(5);
  const origFormat: ImageOutputFormat =
    file.type === 'image/jpeg'
      ? 'jpeg'
      : file.type === 'image/webp'
        ? 'webp'
        : 'png';

  let targetFormat: ImageOutputFormat =
    options.outputFormat && options.outputFormat !== 'original'
      ? options.outputFormat
      : origFormat;

  const { width: origW, height: origH, revoke } = await loadImageElementFromFile(file);
  revoke();

  let targetW = origW;
  let targetH = origH;
  if (options.maxWidthOrHeight && options.maxWidthOrHeight > 0) {
    const cap = clampResizeDimensions(
      origW,
      origH,
      origW >= origH ? options.maxWidthOrHeight : calculateAspectWidth(origW, origH, options.maxWidthOrHeight),
      origH > origW ? options.maxWidthOrHeight : calculateAspectHeight(origW, origH, options.maxWidthOrHeight),
      false
    );
    targetW = cap.width;
    targetH = cap.height;
  }

  let bestResult: { blob: Blob; format: ImageOutputFormat; width: number; height: number } | null = null;

  try {
    const targetMime = formatToMime(targetFormat);
    const maxSizeMB = Math.max(0.02, (file.size / (1024 * 1024)) * Math.min(0.92, options.quality));
    const { default: imageCompression } = await import('browser-image-compression');
    const compressedBlob = await imageCompression(file, {
      maxSizeMB,
      maxWidthOrHeight: options.maxWidthOrHeight || undefined,
      useWebWorker: true,
      initialQuality: options.quality,
      fileType: targetMime,
      preserveExif: false,
      onProgress: (p: number) => options.onProgress?.(Math.min(85, Math.max(10, Math.round(p * 0.85)))),
    });
    const compressedFile = new File([compressedBlob], file.name, { type: targetMime });
    const dims = await loadImageElementFromFile(compressedFile);
    dims.revoke();
    bestResult = {
      blob: compressedBlob,
      format: targetFormat,
      width: dims.width,
      height: dims.height,
    };
  } catch {
    bestResult = null;
  }

  // Guarantee smaller output when compressor inflated file (common on lossless PNG -> PNG)
  if (!bestResult || bestResult.blob.size >= file.size) {
    options.onProgress?.(88);
    const qualities = [options.quality, Math.max(0.35, options.quality - 0.2), 0.55, 0.4];
    for (const q of qualities) {
      const candidate = await processImageViaCanvas(file, {
        targetWidth: targetW,
        targetHeight: targetH,
        format: targetFormat,
        quality: q,
        allowUpscale: false,
      });
      if (!bestResult || candidate.blob.size < bestResult.blob.size) {
        bestResult = {
          blob: candidate.blob,
          format: targetFormat,
          width: candidate.width,
          height: candidate.height,
        };
      }
      if (bestResult.blob.size < file.size) break;
    }

    // If PNG stayed larger even at reduced size and outputFormat was 'original', switch to WebP/JPEG
    if (bestResult && bestResult.blob.size >= file.size && targetFormat === 'png' && options.outputFormat === 'original') {
      const webpAttempt = await processImageViaCanvas(file, {
        targetWidth: targetW,
        targetHeight: targetH,
        format: 'webp',
        quality: Math.min(0.85, options.quality),
        allowUpscale: false,
      });
      if (webpAttempt.blob.size < bestResult.blob.size) {
        bestResult = {
          blob: webpAttempt.blob,
          format: 'webp',
          width: webpAttempt.width,
          height: webpAttempt.height,
        };
      }
    }
  }

  // Iterative target-KB compression when targetMaxBytes is configured
  if (options.targetMaxBytes && options.targetMaxBytes > 0 && (!bestResult || bestResult.blob.size > options.targetMaxBytes)) {
    const capBytes = options.targetMaxBytes;
    const lossyFormat: ImageOutputFormat = targetFormat === 'png' && (!options.outputFormat || options.outputFormat === 'original')
      ? 'jpeg'
      : targetFormat === 'png'
        ? 'webp'
        : targetFormat;

    const qualitySteps = [Math.min(0.88, options.quality), 0.72, 0.56, 0.42, 0.3, 0.2, 0.12];
    const scaleSteps = [1.0, 0.8, 0.65, 0.5, 0.35, 0.25];

    for (const scale of scaleSteps) {
      const scaledW = Math.max(80, Math.round(targetW * scale));
      const scaledH = Math.max(80, Math.round(targetH * scale));
      for (const q of qualitySteps) {
        const candidate = await processImageViaCanvas(file, {
          targetWidth: scaledW,
          targetHeight: scaledH,
          format: lossyFormat,
          quality: q,
          allowUpscale: false,
        });
        if (!bestResult || candidate.blob.size < bestResult.blob.size || (bestResult.blob.size > capBytes && candidate.blob.size <= capBytes)) {
          bestResult = {
            blob: candidate.blob,
            format: lossyFormat,
            width: candidate.width,
            height: candidate.height,
          };
        }
        if (bestResult.blob.size <= capBytes) break;
      }
      if (bestResult && bestResult.blob.size <= capBytes) break;
    }
  }

  options.onProgress?.(100);
  return bestResult!;
}

/**
 * Browser-only: Convert any image file (including WebP) into raw PNG bytes + dimensions.
 */
async function fileToPngBytesAndDims(
  file: File
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const { blob, width, height } = await processImageViaCanvas(file, { format: 'png' });
  const buf = await blob.arrayBuffer();
  return { bytes: new Uint8Array(buf), width, height };
}

/**
 * Browser-only: Assemble 1..20 images into a downloadable multi-page PDF using pdf-lib inside Web Worker.
 */
export async function buildImagesToPdf(
  files: File[],
  options: {
    pageSize: PdfPageSizeOption;
    orientation: PdfOrientationOption;
    margin: PdfMarginOption;
  },
  onProgress?: (pct: number, label?: string) => void
): Promise<Uint8Array> {
  if (typeof Worker !== 'undefined') {
    try {
      const images: Array<{
        mime: 'jpeg' | 'png';
        buffer: ArrayBuffer;
        width?: number;
        height?: number;
      }> = [];
      const transfer: ArrayBuffer[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        onProgress?.(
          Math.round(((i + 1) / Math.max(1, files.length)) * 30),
          `Preparing image ${i + 1} of ${files.length}...`
        );
        if (file.type === 'image/jpeg') {
          const buf = await file.arrayBuffer();
          images.push({ mime: 'jpeg', buffer: buf });
          transfer.push(buf);
        } else if (file.type === 'image/png') {
          const buf = await file.arrayBuffer();
          images.push({ mime: 'png', buffer: buf });
          transfer.push(buf);
        } else {
          const converted = await fileToPngBytesAndDims(file);
          const buf = converted.bytes.slice().buffer;
          images.push({
            mime: 'png',
            buffer: buf,
            width: converted.width,
            height: converted.height,
          });
          transfer.push(buf);
        }
      }

      const { runPdfWorkerTask } = await import('./pdfTools');
      const res = await runPdfWorkerTask<{ buffer: ArrayBuffer }>(
        {
          action: 'imagesToPdf',
          images,
          pageSize: options.pageSize,
          orientation: options.orientation,
          margin: options.margin,
        },
        transfer,
        (pct, label) => onProgress?.(30 + Math.round(pct * 0.7), label)
      );
      return new Uint8Array(res.buffer);
    } catch {
      // Fallback below
    }
  }

  const { PDFDocument } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(Math.round(((i + 1) / Math.max(1, files.length)) * 90));
    let embeddedImage;
    let imgW = 1;
    let imgH = 1;

    if (file.type === 'image/jpeg') {
      const rawBytes = new Uint8Array(await file.arrayBuffer());
      embeddedImage = await pdfDoc.embedJpg(rawBytes);
      imgW = embeddedImage.width;
      imgH = embeddedImage.height;
    } else if (file.type === 'image/png') {
      const rawBytes = new Uint8Array(await file.arrayBuffer());
      embeddedImage = await pdfDoc.embedPng(rawBytes);
      imgW = embeddedImage.width;
      imgH = embeddedImage.height;
    } else {
      // WebP or other raster decoded safely to PNG bytes via Canvas
      const converted = await fileToPngBytesAndDims(file);
      embeddedImage = await pdfDoc.embedPng(converted.bytes);
      imgW = converted.width;
      imgH = converted.height;
    }

    const rect = computePdfImagePlacement(
      imgW,
      imgH,
      options.pageSize,
      options.orientation,
      options.margin
    );

    const page = pdfDoc.addPage([rect.pageWidth, rect.pageHeight]);
    page.drawImage(embeddedImage, {
      x: rect.drawX,
      y: rect.drawY,
      width: rect.drawWidth,
      height: rect.drawHeight,
    });
  }

  onProgress?.(100, 'Complete');
  return pdfDoc.save();
}

export interface ImageToWordEntry {
  file: File;
  ocrText: string;
}

export type ImageToWordMode = 'both' | 'text-only' | 'images-only';

/**
 * Browser-only: Generate a Microsoft Word (.docx) document containing OCR text and/or images via Web Worker.
 */
export async function buildImagesToWordBlob(
  entries: ImageToWordEntry[],
  mode: ImageToWordMode,
  onProgress?: (pct: number, label?: string) => void
): Promise<Blob> {
  if (typeof Worker !== 'undefined') {
    try {
      const payloadEntries: Array<{
        name: string;
        ocrText: string;
        pngBuffer?: ArrayBuffer;
        width?: number;
        height?: number;
      }> = [];
      const transfer: ArrayBuffer[] = [];

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (mode === 'both' || mode === 'images-only') {
          const { bytes, width, height } = await fileToPngBytesAndDims(entry.file);
          const buf = bytes.slice().buffer;
          payloadEntries.push({
            name: entry.file.name,
            ocrText: entry.ocrText,
            pngBuffer: buf,
            width,
            height,
          });
          transfer.push(buf);
        } else {
          payloadEntries.push({ name: entry.file.name, ocrText: entry.ocrText });
        }
      }

      const { runPdfWorkerTask } = await import('./pdfTools');
      const res = await runPdfWorkerTask<{ buffer: ArrayBuffer }>(
        { action: 'imagesToWord', entries: payloadEntries, mode },
        transfer,
        onProgress
      );
      return new Blob([res.buffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
    } catch {
      // Fallback below
    }
  }

  const { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } = await import('docx');
  const children: any[] = [
    new Paragraph({
      text: 'Converted Document',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 200 },
    }),
  ];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    children.push(
      new Paragraph({
        text: `${i + 1}. ${entry.file.name}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 120 },
      })
    );

    if (mode === 'both' || mode === 'images-only') {
      const { bytes, width, height } = await fileToPngBytesAndDims(entry.file);
      const maxDocWidthPx = 560;
      const scale = width > maxDocWidthPx ? maxDocWidthPx / width : 1;
      const drawW = Math.max(40, Math.round(width * scale));
      const drawH = Math.max(40, Math.round(height * scale));

      children.push(
        new Paragraph({
          children: [
            new ImageRun({
              type: 'png',
              data: bytes,
              transformation: {
                width: drawW,
                height: drawH,
              },
            }),
          ],
          spacing: { after: 160 },
        })
      );
    }

    if (mode === 'both' || mode === 'text-only') {
      const lines = (entry.ocrText || '').split(/\r?\n/);
      const hasContent = lines.some((l) => l.trim().length > 0);
      if (!hasContent) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: '[No readable text detected in this image.]',
                italics: true,
              }),
            ],
            spacing: { after: 120 },
          })
        );
      } else {
        for (const line of lines) {
          children.push(
            new Paragraph({
              children: [new TextRun(line)],
              spacing: { after: 80 },
            })
          );
        }
      }
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  return Packer.toBlob(doc);
}

/**
 * Trigger a browser download for a Blob.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Bundle multiple processed blobs into a ZIP archive and download.
 */
export async function downloadFilesAsZip(
  items: Array<{ filename: string; blob: Blob }>,
  zipFilename: string
): Promise<void> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const item of items) {
    let finalName = item.filename;
    const count = usedNames.get(finalName) || 0;
    if (count > 0) {
      const dot = finalName.lastIndexOf('.');
      finalName =
        dot > 0
          ? `${finalName.slice(0, dot)}-${count + 1}${finalName.slice(dot)}`
          : `${finalName}-${count + 1}`;
    }
    usedNames.set(item.filename, count + 1);
    zip.file(finalName, item.blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(zipBlob, zipFilename);
}
