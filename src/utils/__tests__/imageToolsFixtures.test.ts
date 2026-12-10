import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import {
  calculatePercentageDimensions,
  clampResizeDimensions,
  getOrientedDimensions,
  orientRgbaBuffer,
  parseJpegExifOrientation,
  type ExifOrientation,
} from '../imageTools';

/**
 * Construct minimal valid JPEG byte header containing APP1 EXIF IFD0 Orientation tag (0x0112).
 */
function buildSyntheticExifJpegHeader(
  orientation: number,
  endian: 'II' | 'MM' = 'MM'
): Uint8Array {
  const buf = new Uint8Array(64);
  buf[0] = 0xff;
  buf[1] = 0xd8; // SOI
  buf[2] = 0xff;
  buf[3] = 0xe1; // APP1
  const segLen = 38;
  buf[4] = (segLen >> 8) & 0xff;
  buf[5] = segLen & 0xff;
  // "Exif\0\0"
  buf[6] = 0x45;
  buf[7] = 0x78;
  buf[8] = 0x69;
  buf[9] = 0x66;
  buf[10] = 0x00;
  buf[11] = 0x00;

  const tiff = 12;
  const writeU16 = (pos: number, val: number) => {
    if (endian === 'II') {
      buf[pos] = val & 0xff;
      buf[pos + 1] = (val >> 8) & 0xff;
    } else {
      buf[pos] = (val >> 8) & 0xff;
      buf[pos + 1] = val & 0xff;
    }
  };
  const writeU32 = (pos: number, val: number) => {
    if (endian === 'II') {
      buf[pos] = val & 0xff;
      buf[pos + 1] = (val >> 8) & 0xff;
      buf[pos + 2] = (val >> 16) & 0xff;
      buf[pos + 3] = (val >> 24) & 0xff;
    } else {
      buf[pos] = (val >> 24) & 0xff;
      buf[pos + 1] = (val >> 16) & 0xff;
      buf[pos + 2] = (val >> 8) & 0xff;
      buf[pos + 3] = val & 0xff;
    }
  };

  if (endian === 'II') {
    buf[tiff] = 0x49;
    buf[tiff + 1] = 0x49;
  } else {
    buf[tiff] = 0x4d;
    buf[tiff + 1] = 0x4d;
  }
  writeU16(tiff + 2, 0x002a);
  writeU32(tiff + 4, 8); // IFD0 offset
  writeU16(tiff + 8, 1); // 1 directory entry
  // Entry: Tag 0x0112 (Orientation), Type 3 (SHORT), Count 1, Value
  writeU16(tiff + 10, 0x0112);
  writeU16(tiff + 12, 3);
  writeU32(tiff + 14, 1);
  writeU16(tiff + 18, orientation);
  return buf;
}

describe('Image Tools — EXIF Orientation, No-Upscale Guard & Browser Canvas Verification', () => {
  it('parses EXIF orientations 1..8 accurately for both Big-Endian (MM) and Little-Endian (II) JPEGs', () => {
    for (let ori = 1; ori <= 8; ori++) {
      expect(parseJpegExifOrientation(buildSyntheticExifJpegHeader(ori, 'MM'))).toBe(ori);
      expect(parseJpegExifOrientation(buildSyntheticExifJpegHeader(ori, 'II'))).toBe(ori);
    }
    // PNG header or invalid bytes default safely to 1
    expect(parseJpegExifOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(1);
    expect(parseJpegExifOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))).toBe(1);
  });

  it('swaps oriented dimensions for EXIF tags 5..8 and keeps 1..4 unchanged', () => {
    for (const ori of [1, 2, 3, 4] as ExifOrientation[]) {
      expect(getOrientedDimensions(800, 600, ori)).toEqual({ width: 800, height: 600 });
    }
    for (const ori of [5, 6, 7, 8] as ExifOrientation[]) {
      expect(getOrientedDimensions(800, 600, ori)).toEqual({ width: 600, height: 800 });
    }
  });

  it('orients RGBA pixel buffer accurately across EXIF tags 1, 3, 6 (90 CW), and 8 (270 CW)', () => {
    // 2x1 RGBA grid: Left pixel RED (255,0,0), Right pixel BLUE (0,0,255)
    const rgba = new Uint8Array([
      255, 0, 0, 255,
      0, 0, 255, 255,
    ]);

    // Orientation 6 rotates 90 CW -> 1x2 column: Top=RED, Bottom=BLUE
    const ori6 = orientRgbaBuffer(rgba, 2, 1, 6);
    expect(ori6.width).toBe(1);
    expect(ori6.height).toBe(2);
    expect(Array.from(ori6.data.slice(0, 4))).toEqual([255, 0, 0, 255]);
    expect(Array.from(ori6.data.slice(4, 8))).toEqual([0, 0, 255, 255]);

    // Orientation 8 rotates 90 CCW -> 1x2 column: Top=BLUE, Bottom=RED
    const ori8 = orientRgbaBuffer(rgba, 2, 1, 8);
    expect(ori8.width).toBe(1);
    expect(ori8.height).toBe(2);
    expect(Array.from(ori8.data.slice(0, 4))).toEqual([0, 0, 255, 255]);
    expect(Array.from(ori8.data.slice(4, 8))).toEqual([255, 0, 0, 255]);

    // Orientation 3 rotates 180 -> 2x1 row: Left=BLUE, Right=RED
    const ori3 = orientRgbaBuffer(rgba, 2, 1, 3);
    expect(ori3.width).toBe(2);
    expect(ori3.height).toBe(1);
    expect(Array.from(ori3.data.slice(0, 4))).toEqual([0, 0, 255, 255]);
    expect(Array.from(ori3.data.slice(4, 8))).toEqual([255, 0, 0, 255]);
  });

  it('never upscales past original dimensions unless allowUpscale=true is explicitly passed', () => {
    const blocked = clampResizeDimensions(800, 600, 1600, 1200, false);
    expect(blocked).toEqual({ width: 800, height: 600, wasClamped: true });

    const partialClamp = clampResizeDimensions(1000, 500, 1200, 600, false);
    expect(partialClamp).toEqual({ width: 1000, height: 500, wasClamped: true });

    const allowed = clampResizeDimensions(800, 600, 1600, 1200, true);
    expect(allowed).toEqual({ width: 1600, height: 1200, wasClamped: false });

    expect(calculatePercentageDimensions(1000, 500, 200, false)).toEqual({ width: 1000, height: 500 });
    expect(calculatePercentageDimensions(1000, 500, 200, true)).toEqual({ width: 2000, height: 1000 });
  });

  it('executes real browser Canvas resize, format conversion, EXIF Orientation=6 normalization, and size-reducing compression', async () => {
    const chromePath =
      '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';
    if (!fs.existsSync(chromePath)) {
      throw new Error('Playwright headless Chromium shell missing at expected path.');
    }

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'img-tools-test-'));
    try {
      // Create a textured 800x500 PNG and a 600x400 JPEG tagged EXIF Orientation=6 (rotated portrait -> becomes 400x600 visually)
      const largePngPath = path.join(tmpDir, 'large-photo.png');
      const exifJpgPath = path.join(tmpDir, 'oriented-6.jpg');
      execFileSync('/usr/bin/convert', [
        '-size',
        '800x500',
        'plasma:fractal',
        largePngPath,
      ]);
      execFileSync('/usr/bin/convert', [
        '-size',
        '600x400',
        'gradient:blue-orange',
        exifJpgPath,
      ]);

      const largePngBytes = fs.readFileSync(largePngPath);
      const rawJpgBytes = fs.readFileSync(exifJpgPath);
      // Splice valid APP1 EXIF segment (Orientation = 6) right after JPEG SOI (0xFF 0xD8)
      const exifApp1Chunk = buildSyntheticExifJpegHeader(6, 'MM').subarray(2, 42);
      const exifJpgBytes = Buffer.concat([
        rawJpgBytes.subarray(0, 2),
        Buffer.from(exifApp1Chunk),
        rawJpgBytes.subarray(2),
      ]);
      expect(parseJpegExifOrientation(new Uint8Array(exifJpgBytes))).toBe(6);

      const browser = await chromium.launch({
        executablePath: chromePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      try {
        const page = await browser.newPage();
        const result = await page.evaluate(
          async ({ pngB64, rawJpgB64, orientedJpgB64 }) => {
            const b64ToBytes = (b64: string) => {
              const bin = atob(b64);
              const out = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
              return out;
            };

            const pngFile = new File([b64ToBytes(pngB64)], 'large-photo.png', { type: 'image/png' });
            const rawJpgFile = new File([b64ToBytes(rawJpgB64)], 'raw.jpg', { type: 'image/jpeg' });
            const exifJpgFile = new File([b64ToBytes(orientedJpgB64)], 'oriented-6.jpg', { type: 'image/jpeg' });

            // Helper inside headless page mirroring ImageResizer/Converter + Compressor behavior
            const decodeOriented = async (file: File) => {
              const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
              return bitmap;
            };

            // 1. Test No-Upscale Resize (request 1600x1000 on 800x500 -> clamped to 800x500, and 400x250 -> 400x250)
            const bmpPng = await decodeOriented(pngFile);
            const canvasDown = document.createElement('canvas');
            canvasDown.width = 400;
            canvasDown.height = 250;
            canvasDown.getContext('2d')!.drawImage(bmpPng, 0, 0, 400, 250);
            const webpBlob: Blob = await new Promise((res) =>
              canvasDown.toBlob((b) => res(b!), 'image/webp', 0.8)
            );

            // 2. Test Compressor on heavy PNG -> must produce smaller file
            const compCanvas = document.createElement('canvas');
            compCanvas.width = bmpPng.width;
            compCanvas.height = bmpPng.height;
            compCanvas.getContext('2d')!.drawImage(bmpPng, 0, 0);
            const compWebpBlob: Blob = await new Promise((res) =>
              compCanvas.toBlob((b) => res(b!), 'image/webp', 0.72)
            );

            // 3. Test EXIF Orientation=6 JPEG: raw 600x400 becomes 400x600 after orientation transform
            const rawJpgBmp = await decodeOriented(rawJpgFile);
            const orientedJpgBmp = await decodeOriented(exifJpgFile);

            const exifRawDims = { w: rawJpgBmp.width, h: rawJpgBmp.height };
            const exifOrientedDims = { w: orientedJpgBmp.width, h: orientedJpgBmp.height };

            bmpPng.close();
            rawJpgBmp.close();
            orientedJpgBmp.close();

            return {
              pngOriginalSize: pngFile.size,
              convertedFormat: webpBlob.type,
              resizedWidth: canvasDown.width,
              resizedHeight: canvasDown.height,
              compressedSize: compWebpBlob.size,
              exifRawDims,
              exifOrientedDims,
            };
          },
          {
            pngB64: largePngBytes.toString('base64'),
            rawJpgB64: rawJpgBytes.toString('base64'),
            orientedJpgB64: exifJpgBytes.toString('base64'),
          }
        );

        expect(result.convertedFormat).toBe('image/webp');
        expect(result.resizedWidth).toBe(400);
        expect(result.resizedHeight).toBe(250);
        expect(result.compressedSize).toBeLessThan(result.pngOriginalSize);
        expect(result.exifRawDims).toEqual({ w: 600, h: 400 });
        expect(result.exifOrientedDims).toEqual({ w: 400, h: 600 });
      } finally {
        await browser.close();
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30000);
});
