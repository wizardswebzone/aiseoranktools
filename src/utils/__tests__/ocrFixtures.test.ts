import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createWorker } from 'tesseract.js';
import { preprocessRgbaForOcr } from '../ocrPreprocess';
import { decodeImageFileToRgba, encodeRgbaToPngBuffer } from '../../../tests/helpers/nodePng';
import { computeCerPercent } from '../../../tests/helpers/ocrEval';

interface OcrManifestItem {
  id: string;
  filename: string;
  category: 'clean-printed' | 'screenshot' | 'skewed-photo' | 'low-light' | 'arabic' | 'urdu' | 'table';
  lang: 'eng' | 'ara' | 'urd';
  width: number;
  height: number;
  groundTruth: string;
}

const MANIFEST_PATH = path.resolve(process.cwd(), 'tests/fixtures/ocr/manifest.json');

describe('OCR Accuracy & Pre-processing Suite (20 Fixture Images)', () => {
  it('measures CER across all 20 images and meets < 3% CER target on clean printed English text', async () => {
    const manifest: OcrManifestItem[] = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
    expect(manifest).toHaveLength(20);

    const cachePath = os.tmpdir();
    const engWorker = await createWorker('eng', 1, { cachePath, logger: () => {} });
    const araWorker = await createWorker('ara', 1, { cachePath, logger: () => {} });
    const urdWorker = await createWorker('urd', 1, { cachePath, logger: () => {} });

    const workers = { eng: engWorker, ara: araWorker, urd: urdWorker };
    const results: Array<{
      id: string;
      category: string;
      lang: string;
      cerPercent: number;
      confidence: number;
      detectedSkewDeg: number;
      invertedDarkBackground: boolean;
      scaleFactor: number;
    }> = [];

    try {
      for (const item of manifest) {
        const imgPath = path.resolve(process.cwd(), 'tests/fixtures/ocr', item.filename);
        const decoded = decodeImageFileToRgba(imgPath);
        const pre = preprocessRgbaForOcr(decoded.rgba, decoded.width, decoded.height);
        const pngBuffer = encodeRgbaToPngBuffer(pre.rgba, pre.width, pre.height);

        const worker = workers[item.lang];
        const ocr = await worker.recognize(pngBuffer);
        const { cerPercent } = computeCerPercent(item.groundTruth, ocr.data.text || '');

        results.push({
          id: item.id,
          category: item.category,
          lang: item.lang,
          cerPercent,
          confidence: Math.round(ocr.data.confidence || 0),
          detectedSkewDeg: pre.detectedSkewDeg,
          invertedDarkBackground: pre.invertedDarkBackground,
          scaleFactor: pre.scaleFactor,
        });
      }
    } finally {
      await engWorker.terminate();
      await araWorker.terminate();
      await urdWorker.terminate();
    }

    const cleanPrinted = results.filter((r) => r.category === 'clean-printed');
    const avgCleanCer =
      cleanPrinted.reduce((sum, r) => sum + r.cerPercent, 0) / cleanPrinted.length;
    expect(cleanPrinted).toHaveLength(5);
    expect(avgCleanCer).toBeLessThan(3);
    for (const r of cleanPrinted) {
      expect(r.cerPercent).toBeLessThan(3);
    }

    // Dark UI screenshot should auto-invert and achieve near-zero CER
    const darkShot = results.find((r) => r.id === 'ocr-07')!;
    expect(darkShot.invertedDarkBackground).toBe(true);
    expect(darkShot.cerPercent).toBeLessThan(3);

    // Skewed photos should detect tilt and deskew cleanly
    const skewed = results.filter((r) => r.category === 'skewed-photo');
    expect(skewed.every((s) => Math.abs(s.detectedSkewDeg) >= 2)).toBe(true);
    expect(skewed.every((s) => s.cerPercent < 3)).toBe(true);

    // Low-light & table images should achieve < 3% CER
    const lowLight = results.filter((r) => r.category === 'low-light');
    expect(lowLight.every((l) => l.cerPercent < 3)).toBe(true);
    const tableItem = results.find((r) => r.category === 'table')!;
    expect(tableItem.cerPercent).toBeLessThan(3);

    // Arabic & Urdu should produce usable recognition (and low-confidence Urdu < 70 triggers AI fallback option in UI)
    const arabicItems = results.filter((r) => r.category === 'arabic');
    expect(arabicItems.every((a) => a.cerPercent < 5)).toBe(true);
    const urduItem = results.find((r) => r.category === 'urdu')!;
    expect(urduItem.cerPercent).toBeLessThan(20);
  }, 60000);
});
