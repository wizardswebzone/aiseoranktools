import { describe, expect, it } from 'vitest';
import {
  IMAGE_GEN_ASPECT_RATIOS,
  IMAGE_GEN_STYLES,
  IMAGE_TRANSLATOR_LANGUAGES,
  OCR_LANGUAGES,
  SOCIAL_RESIZE_PRESETS,
  buildConvertedFileName,
  calculateAspectHeight,
  calculateAspectWidth,
  calculatePercentageDimensions,
  computePdfImagePlacement,
  computeSavingsPercent,
  formatToMime,
} from '../imageTools';

describe('Image Tools Geometry & Formatting Helpers', () => {
  it('provides 9 OCR languages and social media resize presets', () => {
    expect(OCR_LANGUAGES).toHaveLength(9);
    expect(OCR_LANGUAGES.map((l) => l.code)).toContain('eng');
    expect(OCR_LANGUAGES.map((l) => l.code)).toContain('ara');
    expect(OCR_LANGUAGES.map((l) => l.code)).toContain('urd');
    expect(OCR_LANGUAGES.map((l) => l.code)).toContain('hin');
    expect(IMAGE_TRANSLATOR_LANGUAGES.length).toBeGreaterThanOrEqual(10);
    expect(SOCIAL_RESIZE_PRESETS.some((p) => p.width === 1200 && p.height === 630)).toBe(true);
    expect(IMAGE_GEN_ASPECT_RATIOS.map((r) => r.id)).toContain('16:9');
    expect(IMAGE_GEN_STYLES.length).toBeGreaterThanOrEqual(5);
  });

  it('maintains aspect ratio cleanly when locking width/height or scaling percentage', () => {
    expect(calculateAspectHeight(1920, 1080, 960)).toBe(540);
    expect(calculateAspectWidth(1920, 1080, 540)).toBe(960);
    expect(calculatePercentageDimensions(1000, 800, 50)).toEqual({ width: 500, height: 400 });
    expect(calculatePercentageDimensions(1000, 800, 1)).toEqual({ width: 50, height: 40 }); // clamped min 5%
  });

  it('computes file size savings percentage and converted filenames cleanly', () => {
    expect(computeSavingsPercent(1000, 250)).toBe(75);
    expect(computeSavingsPercent(0, 100)).toBe(0);
    expect(buildConvertedFileName('Hero Banner Photo.png', 'jpeg', '-compressed')).toBe(
      'Hero-Banner-Photo-compressed.jpg'
    );
    expect(buildConvertedFileName('scan 01.webp', 'pdf')).toBe('scan-01.pdf');
    expect(buildConvertedFileName('notes.jpg', 'docx')).toBe('notes.docx');
    expect(formatToMime('webp')).toBe('image/webp');
    expect(formatToMime('jpeg')).toBe('image/jpeg');
  });

  it('calculates PDF placement accurately for Fit, A4, Letter, portrait, landscape, and margins', () => {
    const fitRect = computePdfImagePlacement(800, 600, 'fit', 'auto', 'small');
    expect(fitRect).toEqual({
      pageWidth: 836,
      pageHeight: 636,
      drawX: 18,
      drawY: 18,
      drawWidth: 800,
      drawHeight: 600,
    });

    const a4Landscape = computePdfImagePlacement(1600, 900, 'a4', 'auto', 'medium');
    expect(a4Landscape.pageWidth).toBeCloseTo(841.89, 1);
    expect(a4Landscape.pageHeight).toBeCloseTo(595.28, 1);
    expect(a4Landscape.drawWidth).toBeLessThanOrEqual(a4Landscape.pageWidth - 72);
    expect(a4Landscape.drawHeight).toBeLessThanOrEqual(a4Landscape.pageHeight - 72);

    const letterPortrait = computePdfImagePlacement(1200, 1200, 'letter', 'portrait', 'none');
    expect(letterPortrait.pageWidth).toBe(612);
    expect(letterPortrait.pageHeight).toBe(792);
    expect(letterPortrait.drawWidth).toBe(612);
    expect(letterPortrait.drawHeight).toBe(612);
    expect(letterPortrait.drawY).toBe(90);
  });
});
