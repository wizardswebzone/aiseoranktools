/**
 * Pure & browser-side OCR Image Pre-processing Pipeline:
 * 1. Upscale low-res images toward ~300 DPI equivalent (bilinear interpolation)
 * 2. Grayscale conversion & automatic dark-background inversion
 * 3. Local illumination normalization (low-light / shadow recovery) & percentile auto-contrast
 * 4. Horizontal-projection-variance deskew detection & correction (-10 deg .. +10 deg)
 * 5. Gentle unsharp-mask edge crispness before Tesseract OCR
 */

import { preprocessRgbaForOcr, type PreprocessedOcrRgbaResult } from './ocrPreprocessCore';

export { preprocessRgbaForOcr };
export type { PreprocessedOcrRgbaResult };

export interface PreprocessedOcrFileResult {
  blob: Blob;
  width: number;
  height: number;
  scaleFactor: number;
  detectedSkewDeg: number;
  invertedDarkBackground: boolean;
  contrastStretched: boolean;
}

async function runOcrPreprocessAsync(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number
): Promise<PreprocessedOcrRgbaResult> {
  if (typeof Worker !== 'undefined') {
    try {
      const worker = new Worker(
        new URL('../workers/ocrPreprocessWorker.ts', import.meta.url),
        { type: 'module' }
      );
      const copy = new Uint8ClampedArray(rgba);
      return await new Promise<PreprocessedOcrRgbaResult>((resolve, reject) => {
        worker.onmessage = (event: MessageEvent<any>) => {
          const msg = event.data;
          worker.terminate();
          if (msg?.ok && msg.result) {
            resolve({
              rgba: new Uint8Array(msg.result.rgbaBuffer),
              width: msg.result.width,
              height: msg.result.height,
              scaleFactor: msg.result.scaleFactor,
              detectedSkewDeg: msg.result.detectedSkewDeg,
              invertedDarkBackground: msg.result.invertedDarkBackground,
              contrastStretched: msg.result.contrastStretched,
            });
          } else {
            reject(new Error(msg?.error || 'OCR worker preprocessing failed.'));
          }
        };
        worker.onerror = (err) => {
          worker.terminate();
          reject(err);
        };
        worker.postMessage(
          { id: 1, rgbaBuffer: copy.buffer, width, height },
          [copy.buffer]
        );
      });
    } catch {
      // Fallback safely to synchronous main-thread preprocessing if worker creation fails
    }
  }
  return preprocessRgbaForOcr(rgba, width, height);
}

/**
 * Browser-only: Decode an image File (with EXIF orientation correction), run OCR pre-processing,
 * and return an enhanced PNG Blob ready for Tesseract.js or PDF OCR.
 */
export async function preprocessFileForOcr(file: File): Promise<PreprocessedOcrFileResult> {
  const { loadImageElementFromFile, applyExifOrientationTransform, getOrientedDimensions } =
    await import('./imageTools');

  const loaded = await loadImageElementFromFile(file);
  try {
    let rawW = loaded.width;
    let rawH = loaded.height;
    let src: CanvasImageSource = loaded.img;
    let manualOrientation = false;
    let cleanupBitmap: (() => void) | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'none' });
        const oriented = getOrientedDimensions(bitmap.width, bitmap.height, loaded.orientation);
        src = bitmap;
        rawW = oriented.width;
        rawH = oriented.height;
        manualOrientation = loaded.orientation !== 1;
        cleanupBitmap = () => bitmap.close?.();
      } catch {
        // Fallback to HTMLImageElement loaded above
      }
    }

    const workCanvas = document.createElement('canvas');
    workCanvas.width = Math.max(1, rawW);
    workCanvas.height = Math.max(1, rawH);
    const wCtx = workCanvas.getContext('2d');
    if (!wCtx) throw new Error('Canvas 2D context unavailable for OCR preprocessing.');

    wCtx.fillStyle = '#FFFFFF';
    wCtx.fillRect(0, 0, workCanvas.width, workCanvas.height);
    if (manualOrientation) {
      wCtx.save();
      const { drawW, drawH } = applyExifOrientationTransform(
        wCtx,
        workCanvas.width,
        workCanvas.height,
        loaded.orientation
      );
      wCtx.drawImage(src, 0, 0, drawW, drawH);
      wCtx.restore();
    } else {
      wCtx.drawImage(src, 0, 0, workCanvas.width, workCanvas.height);
    }
    cleanupBitmap?.();

    const imgData = wCtx.getImageData(0, 0, workCanvas.width, workCanvas.height);
    const enhanced = await runOcrPreprocessAsync(imgData.data, workCanvas.width, workCanvas.height);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = enhanced.width;
    outCanvas.height = enhanced.height;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) throw new Error('Canvas 2D context unavailable for OCR output.');

    const outImgData = new ImageData(
      new Uint8ClampedArray(enhanced.rgba),
      enhanced.width,
      enhanced.height
    );
    oCtx.putImageData(outImgData, 0, 0);

    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode preprocessed OCR PNG.'))),
        'image/png'
      );
    });

    return {
      blob,
      width: enhanced.width,
      height: enhanced.height,
      scaleFactor: enhanced.scaleFactor,
      detectedSkewDeg: enhanced.detectedSkewDeg,
      invertedDarkBackground: enhanced.invertedDarkBackground,
      contrastStretched: enhanced.contrastStretched,
    };
  } finally {
    loaded.revoke();
  }
}

/**
 * Helper for browser canvas snapshots (e.g., scanned PDF pages rendered onto canvas):
 * runs preprocessRgbaForOcr inside a Web Worker and returns a crisp PNG Blob.
 */
export async function preprocessCanvasForOcr(canvas: HTMLCanvasElement): Promise<PreprocessedOcrFileResult> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const enhanced = await runOcrPreprocessAsync(imgData.data, canvas.width, canvas.height);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = enhanced.width;
  outCanvas.height = enhanced.height;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) throw new Error('Canvas 2D context unavailable.');
  oCtx.putImageData(
    new ImageData(new Uint8ClampedArray(enhanced.rgba), enhanced.width, enhanced.height),
    0,
    0
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode preprocessed OCR canvas PNG.'))),
      'image/png'
    );
  });

  return {
    blob,
    width: enhanced.width,
    height: enhanced.height,
    scaleFactor: enhanced.scaleFactor,
    detectedSkewDeg: enhanced.detectedSkewDeg,
    invertedDarkBackground: enhanced.invertedDarkBackground,
    contrastStretched: enhanced.contrastStretched,
  };
}
