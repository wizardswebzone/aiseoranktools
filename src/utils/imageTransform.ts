import { formatToMime, ImageOutputFormat } from './imageGeometry';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Clamp a crop rectangle strictly inside [0, imgWidth] x [0, imgHeight]
 * with a minimum crop dimension of 1 px.
 */
export function clampCropRect(
  rect: CropRect,
  imgWidth: number,
  imgHeight: number
): CropRect {
  const maxW = Math.max(1, Math.round(imgWidth));
  const maxH = Math.max(1, Math.round(imgHeight));
  const x = Math.max(0, Math.min(maxW - 1, Math.round(rect.x)));
  const y = Math.max(0, Math.min(maxH - 1, Math.round(rect.y)));
  const width = Math.max(1, Math.min(maxW - x, Math.round(rect.width)));
  const height = Math.max(1, Math.min(maxH - y, Math.round(rect.height)));
  return { x, y, width, height };
}

/**
 * Compute an initial centered crop rectangle matching an aspect ratio (width/height).
 */
export function computeAspectCropRect(
  imgWidth: number,
  imgHeight: number,
  aspectRatio: number | null
): CropRect {
  const w = Math.max(1, Math.round(imgWidth));
  const h = Math.max(1, Math.round(imgHeight));
  if (!aspectRatio || aspectRatio <= 0) {
    const cw = Math.max(1, Math.round(w * 0.8));
    const ch = Math.max(1, Math.round(h * 0.8));
    return clampCropRect(
      {
        x: Math.round((w - cw) / 2),
        y: Math.round((h - ch) / 2),
        width: cw,
        height: ch,
      },
      w,
      h
    );
  }

  let targetW = w;
  let targetH = Math.round(targetW / aspectRatio);
  if (targetH > h) {
    targetH = h;
    targetW = Math.round(targetH * aspectRatio);
  }
  return clampCropRect(
    {
      x: Math.round((w - targetW) / 2),
      y: Math.round((h - targetH) / 2),
      width: targetW,
      height: targetH,
    },
    w,
    h
  );
}

/**
 * Exact bounding-box canvas dimensions when rotating a w x h image by arbitrary angleDeg.
 */
export function computeRotatedCanvasSize(
  width: number,
  height: number,
  angleDeg: number
): { width: number; height: number } {
  const norm = ((angleDeg % 360) + 360) % 360;
  if (norm === 0 || norm === 180) {
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
  }
  if (norm === 90 || norm === 270) {
    return { width: Math.max(1, Math.round(height)), height: Math.max(1, Math.round(width)) };
  }
  const rad = (norm * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  return {
    width: Math.max(1, Math.round(width * cos + height * sin)),
    height: Math.max(1, Math.round(width * sin + height * cos)),
  };
}

async function loadBitmapOrImage(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx) => ctx.drawImage(bitmap, 0, 0),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback below
    }
  }
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Unable to decode "${file.name}".`));
    el.src = url;
  });
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx) => ctx.drawImage(img, 0, 0),
    cleanup: () => URL.revokeObjectURL(url),
  };
}

export async function cropImageFile(
  file: File,
  rect: CropRect,
  options: { format: ImageOutputFormat; quality?: number }
): Promise<{ blob: Blob; width: number; height: number }> {
  const src = await loadBitmapOrImage(file);
  try {
    const safeRect = clampCropRect(rect, src.width, src.height);
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = src.width;
    srcCanvas.height = src.height;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) throw new Error('Canvas 2D context unavailable.');
    src.draw(srcCtx);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = safeRect.width;
    outCanvas.height = safeRect.height;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('Canvas 2D context unavailable.');

    if (options.format === 'jpeg') {
      outCtx.fillStyle = '#FFFFFF';
      outCtx.fillRect(0, 0, safeRect.width, safeRect.height);
    }

    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(
      srcCanvas,
      safeRect.x,
      safeRect.y,
      safeRect.width,
      safeRect.height,
      0,
      0,
      safeRect.width,
      safeRect.height
    );

    const mime = formatToMime(options.format);
    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode cropped image.'))),
        mime,
        options.format === 'png' ? undefined : options.quality ?? 0.92
      );
    });

    return { blob, width: safeRect.width, height: safeRect.height };
  } finally {
    src.cleanup();
  }
}

export async function rotateFlipImageFile(
  file: File,
  options: {
    angleDeg: number;
    flipHorizontal: boolean;
    flipVertical: boolean;
    format: ImageOutputFormat;
    quality?: number;
    backgroundFill?: string;
  }
): Promise<{ blob: Blob; width: number; height: number }> {
  const src = await loadBitmapOrImage(file);
  try {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = src.width;
    srcCanvas.height = src.height;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) throw new Error('Canvas 2D context unavailable.');
    src.draw(srcCtx);

    const dims = computeRotatedCanvasSize(src.width, src.height, options.angleDeg);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = dims.width;
    outCanvas.height = dims.height;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('Canvas 2D context unavailable.');

    if (options.format === 'jpeg' || options.backgroundFill) {
      outCtx.fillStyle = options.backgroundFill || '#FFFFFF';
      outCtx.fillRect(0, 0, dims.width, dims.height);
    }

    outCtx.save();
    outCtx.translate(dims.width / 2, dims.height / 2);
    outCtx.rotate((options.angleDeg * Math.PI) / 180);
    outCtx.scale(options.flipHorizontal ? -1 : 1, options.flipVertical ? -1 : 1);
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(srcCanvas, -src.width / 2, -src.height / 2);
    outCtx.restore();

    const mime = formatToMime(options.format);
    const blob = await new Promise<Blob>((resolve, reject) => {
      outCanvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode transformed image.'))),
        mime,
        options.format === 'png' ? undefined : options.quality ?? 0.92
      );
    });

    return { blob, width: dims.width, height: dims.height };
  } finally {
    src.cleanup();
  }
}
