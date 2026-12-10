import {
  applyExifOrientationTransform,
  clampResizeDimensions,
  formatToMime,
  getOrientedDimensions,
  ImageOutputFormat,
  parseJpegExifOrientation,
} from '../utils/imageGeometry';

interface ImageWorkerRequest {
  id: number;
  file: File;
  options: {
    targetWidth?: number;
    targetHeight?: number;
    format: ImageOutputFormat;
    quality?: number;
    backgroundColor?: string;
    allowUpscale?: boolean;
  };
}

const workerScope = self as unknown as Worker;

workerScope.onmessage = async (event: MessageEvent<ImageWorkerRequest>) => {
  const { id, file, options } = event.data;
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function') {
      throw new Error('OFFSCREEN_UNAVAILABLE');
    }

    workerScope.postMessage({ type: 'progress', id, pct: 20 });
    const headerBuf = await file.slice(0, 65536).arrayBuffer();
    const orientation = parseJpegExifOrientation(new Uint8Array(headerBuf));

    const bitmap = await createImageBitmap(file, { imageOrientation: 'none' });
    try {
      const oriented = getOrientedDimensions(bitmap.width, bitmap.height, orientation);
      const clamped = clampResizeDimensions(
        oriented.width,
        oriented.height,
        options.targetWidth || oriented.width,
        options.targetHeight || oriented.height,
        options.allowUpscale ?? false
      );
      const targetW = clamped.width;
      const targetH = clamped.height;

      workerScope.postMessage({ type: 'progress', id, pct: 55 });

      const canvas = new OffscreenCanvas(targetW, targetH);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('OffscreenCanvas 2D context unavailable.');
      }

      if (options.format === 'jpeg' || options.backgroundColor) {
        ctx.fillStyle = options.backgroundColor || '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.save();
      if (orientation !== 1) {
        const { drawW, drawH } = applyExifOrientationTransform(
          ctx as unknown as CanvasRenderingContext2D,
          targetW,
          targetH,
          orientation
        );
        ctx.drawImage(bitmap, 0, 0, drawW, drawH);
      } else {
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      }
      ctx.restore();

      workerScope.postMessage({ type: 'progress', id, pct: 85 });

      const mime = formatToMime(options.format);
      const q = Math.min(1, Math.max(0.1, options.quality ?? 0.9));
      const blob = await canvas.convertToBlob({
        type: mime,
        quality: options.format === 'png' ? undefined : q,
      });

      workerScope.postMessage({
        type: 'result',
        id,
        ok: true,
        result: {
          blob,
          width: targetW,
          height: targetH,
          wasClamped: clamped.wasClamped,
        },
      });
    } finally {
      bitmap.close?.();
    }
  } catch (err: any) {
    workerScope.postMessage({
      type: 'result',
      id,
      ok: false,
      error: err?.message || 'Image worker processing failed.',
    });
  }
};
