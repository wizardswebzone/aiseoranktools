import { describe, expect, it } from 'vitest';
import {
  computeRemainingPagesAfterDelete,
  normalizeRotationDegrees,
  parseDocxHtmlToBlocks,
  parsePageSelection,
  parseSplitChunks,
  sanitizeTextForWinAnsi,
} from '../pdfTools';

describe('pdfTools deterministic helpers', () => {
  it('parses single pages and ranges cleanly and sorts ascending', () => {
    const res = parsePageSelection('5, 1-3, 3, 7-8', 10);
    expect(res.error).toBeUndefined();
    expect(res.pages).toEqual([1, 2, 3, 5, 7, 8]);
  });

  it('rejects out-of-range page numbers cleanly', () => {
    const res = parsePageSelection('1, 12', 8);
    expect(res.error).toMatch(/out of range/i);
    expect(res.pages).toEqual([]);
  });

  it('splits into every single page or custom multi-page chunks', () => {
    const every = parseSplitChunks('every', '', 4);
    expect(every.chunks).toEqual([[1], [2], [3], [4]]);

    const ranged = parseSplitChunks('ranges', '1-3, 4-5, 6', 6);
    expect(ranged.error).toBeUndefined();
    expect(ranged.chunks).toEqual([[1, 2, 3], [4, 5], [6]]);
  });

  it('prevents deleting all pages in a PDF', () => {
    const fail = computeRemainingPagesAfterDelete(3, [1, 2, 3]);
    expect(fail.error).toMatch(/at least 1 page/i);

    const ok = computeRemainingPagesAfterDelete(5, [2, 4]);
    expect(ok.error).toBeUndefined();
    expect(ok.kept).toEqual([1, 3, 5]);
  });

  it('normalizes rotation degrees cleanly and sanitizes Unicode typography for WinAnsi PDF fonts', () => {
    expect(normalizeRotationDegrees(450)).toBe(90);
    expect(normalizeRotationDegrees(-90)).toBe(270);
    expect(sanitizeTextForWinAnsi('“SEO” — 100% • Ready')).toBe('"SEO" - 100% * Ready');
  });

  it('extracts headings, paragraphs, and list items from mammoth HTML output', () => {
    const blocks = parseDocxHtmlToBlocks(
      '<h1>Quarterly SEO Report</h1><p>Traffic grew cleanly.</p><ul><li>Fix canonical tags</li></ul>'
    );
    expect(blocks).toEqual([
      { text: 'Quarterly SEO Report', isHeading: true, isList: false },
      { text: 'Traffic grew cleanly.', isHeading: false, isList: false },
      { text: 'Fix canonical tags', isHeading: false, isList: true },
    ]);
  });
});
