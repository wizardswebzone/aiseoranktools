import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import * as XLSX from 'xlsx';
import {
  analyzeReadability,
  countSyllables,
} from '../readabilityAnalyzer';
import { analyzeSentences } from '../sentenceCounter';
import {
  buildEmailQrPayload,
  buildTextQrPayload,
  buildUrlQrPayload,
  buildWhatsAppQrPayload,
  buildWifiQrPayload,
  classifyQrPayload,
  renderStyledQrAssets,
} from '../qrHelpers';
import {
  clampCropRect,
  computeAspectCropRect,
  computeRotatedCanvasSize,
} from '../imageTransform';
import {
  buildTextToPdf,
  detectRtlDominantText,
  hasNonWinAnsiCharacters,
  wrapParagraphByWidth,
} from '../textToPdf';
import {
  convertSheetsToPdf,
  exportTablesToXlsxBlob,
  extractPositionedTablesFromItems,
  sanitizeSpreadsheetCellForCsv,
  tableRowsToCsv,
} from '../excelTools';
import {
  compressPdfBuffer,
  computePdfCompressionSummary,
} from '../pdfCompress';
import { validateFileBuffer } from '../fileValidation';

describe('New Batch Tools Deterministic & Document Tests', () => {
  describe('Readability Checker', () => {
    it('counts syllables accurately across simple and polysyllabic English words', () => {
      expect(countSyllables('cat')).toBe(1);
      expect(countSyllables('simple')).toBe(2);
      expect(countSyllables('readability')).toBeGreaterThanOrEqual(4);
      expect(countSyllables('optimization')).toBeGreaterThanOrEqual(4);
    });

    it('computes Flesch Reading Ease, grade level, long sentences, and true passive voice', () => {
      const sample = [
        'Short active sentences help busy readers.',
        'The new privacy audit report was approved by the security board yesterday after weeks of careful review across every department.',
        'The team is ready for launch today.',
      ].join(' ');

      const report = analyzeReadability(sample, 18);
      expect(report.wordCount).toBeGreaterThan(25);
      expect(report.sentenceCount).toBe(3);
      expect(report.fleschReadingEase).toBeGreaterThan(0);
      expect(report.fleschReadingEase).toBeLessThanOrEqual(121);
      expect(report.fleschKincaidGrade).toBeGreaterThan(0);
      expect(report.longSentences).toHaveLength(1);
      expect(report.longSentences[0].wordCount).toBeGreaterThan(18);

      // Should detect "was approved" as passive but NOT flag adjective "is ready"
      expect(report.passiveMatches.length).toBe(1);
      expect(report.passiveMatches[0].phrase.toLowerCase()).toContain('was approved');
    });
  });

  describe('Sentence Counter', () => {
    it('counts statements, questions, and exclamations while ignoring decimals and URLs', () => {
      const text =
        'Sam visited https://example.com and spent $19.99 on coffee! Did he save the receipt? Yes, he uploaded everything cleanly.';
      const res = analyzeSentences(text);

      expect(res.totalSentences).toBe(3);
      expect(res.exclamationCount).toBe(1);
      expect(res.questionCount).toBe(1);
      expect(res.declarativeCount).toBe(1);
      expect(res.shortestSentence?.words).toBeLessThanOrEqual(res.longestSentence?.words || 0);
      expect(res.averageWordsPerSentence).toBeGreaterThan(3);
    });

    it('handles empty text gracefully', () => {
      const res = analyzeSentences('   \n  ');
      expect(res.totalSentences).toBe(0);
      expect(res.sentences).toEqual([]);
      expect(res.shortestSentence).toBeNull();
    });
  });

  describe('QR Code Generator & Scanner Helpers', () => {
    it('builds valid URL, WiFi, WhatsApp, Email, and Text QR payloads', () => {
      expect(buildUrlQrPayload('example.com/sale')).toBe('https://example.com/sale');
      expect(buildTextQrPayload('  Hello World  ')).toBe('Hello World');
      expect(
        buildWifiQrPayload({
          ssid: 'Cafe;Guest',
          password: 'pass:123',
          encryption: 'WPA',
          hidden: true,
        })
      ).toBe('WIFI:T:WPA;S:Cafe\\;Guest;P:pass\\:123;H:true;;');
      expect(
        buildWhatsAppQrPayload({ phone: '+1 (555) 234-5678', message: 'Hi there!' })
      ).toBe('https://wa.me/15552345678?text=Hi%20there!');
      expect(
        buildEmailQrPayload({
          email: 'team@example.com',
          subject: 'Hello',
          body: 'Line 1',
        })
      ).toBe('mailto:team@example.com?subject=Hello&body=Line%201');
    });

    it('classifies decoded QR payloads and unescapes WiFi credentials', () => {
      const wifi = classifyQrPayload('WIFI:T:WPA;S:Office\\;Net;P:sec\\:ret;;');
      expect(wifi.kind).toBe('wifi');
      expect(wifi.wifiInfo?.ssid).toBe('Office;Net');
      expect(wifi.wifiInfo?.password).toBe('sec:ret');

      const wa = classifyQrPayload('https://wa.me/15551234567?text=Hi');
      expect(wa.kind).toBe('whatsapp');
      expect(wa.safeHttpUrl).toBe('https://wa.me/15551234567?text=Hi');

      const badUrl = classifyQrPayload('javascript:alert(1)');
      expect(badUrl.safeHttpUrl).toBeNull();
    });

    it('renders crisp SVG QR markup with optional center logo', async () => {
      const out = await renderStyledQrAssets({
        payload: 'https://example.com',
        fgColor: '#111827',
        bgColor: '#FFFFFF',
        sizePx: 320,
        marginModules: 2,
        logoDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
        logoScalePct: 20,
      });
      expect(out.svgMarkup).toContain('<svg');
      expect(out.svgMarkup).toContain('fill="#111827"');
      expect(out.svgMarkup).toContain('<image href="data:image/png;base64,iVBORw0KGgo="');
    });
  });

  describe('Image Crop & Rotate Geometry', () => {
    it('clamps crop rectangles and computes exact aspect ratios', () => {
      expect(clampCropRect({ x: -10, y: 20, width: 500, height: 400 }, 300, 200)).toEqual({
        x: 0,
        y: 20,
        width: 300,
        height: 180,
      });

      const sq = computeAspectCropRect(1600, 900, 1);
      expect(sq.width).toBe(900);
      expect(sq.height).toBe(900);
      expect(sq.x).toBe(350);

      const wide = computeAspectCropRect(1920, 1440, 16 / 9);
      expect(wide.width).toBe(1920);
      expect(wide.height).toBe(1080);
    });

    it('computes exact rotated bounding box dimensions', () => {
      expect(computeRotatedCanvasSize(800, 600, 90)).toEqual({ width: 600, height: 800 });
      expect(computeRotatedCanvasSize(800, 600, 180)).toEqual({ width: 800, height: 600 });
      const diag = computeRotatedCanvasSize(100, 100, 45);
      expect(diag.width).toBe(141);
      expect(diag.height).toBe(141);
    });
  });

  describe('Text to PDF & Unicode/RTL Detection', () => {
    it('detects non-WinAnsi scripts (Urdu/Arabic) and RTL direction accurately', () => {
      expect(hasNonWinAnsiCharacters('Hello World — 100% “Clean”')).toBe(false);
      expect(hasNonWinAnsiCharacters('یہ اردو عبارت ہے')).toBe(true);
      expect(detectRtlDominantText('السلام علیکم دوستو')).toBe(true);
      expect(detectRtlDominantText('Pure English technical draft')).toBe(false);
    });

    it('wraps paragraphs inside target pixel width cleanly', () => {
      const lines = wrapParagraphByWidth(
        'alpha beta gamma delta epsilon',
        (s) => s.length * 6,
        75
      );
      expect(lines.length).toBeGreaterThanOrEqual(2);
      expect(lines.join(' ')).toBe('alpha beta gamma delta epsilon');
    });

    it('builds valid multi-page WinAnsi PDF readable by pdf-lib', async () => {
      const longDraft = Array.from({ length: 85 }, (_, i) => `Paragraph ${i + 1}: Deterministic layout verification line.`).join('\n');
      const res = await buildTextToPdf({
        text: longDraft,
        fontFamily: 'serif',
        fontSize: 12,
        pageSize: 'a4',
        margin: 'normal',
      });
      const loaded = await PDFDocument.load(res.bytes);
      expect(loaded.getPageCount()).toBe(res.pageCount);
      expect(res.pageCount).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Excel <-> PDF & CSV Formula Neutralization', () => {
    it('neutralizes spreadsheet formula-injection prefixes safely in CSV output', () => {
      expect(sanitizeSpreadsheetCellForCsv('=cmd|calc!A0')).toBe("'=cmd|calc!A0");
      expect(sanitizeSpreadsheetCellForCsv('+2+2')).toBe("'+2+2");
      expect(sanitizeSpreadsheetCellForCsv('hello, "world"')).toBe('"hello, ""world"""');

      const csv = tableRowsToCsv(['Item', 'Formula'], [['Desk', '=SUM(A1:A2)']]);
      expect(csv).toBe("Item,Formula\nDesk,'=SUM(A1:A2)");
    });

    it('clusters positioned PDF text items into aligned table columns', () => {
      const items = [
        { str: 'SKU', transform: [10, 0, 0, 10, 40, 700], width: 24 },
        { str: 'Item', transform: [10, 0, 0, 10, 140, 700], width: 28 },
        { str: 'Price', transform: [10, 0, 0, 10, 280, 700], width: 30 },
        { str: 'A101', transform: [10, 0, 0, 10, 40, 680], width: 28 },
        { str: 'Monitor', transform: [10, 0, 0, 10, 140, 680], width: 42 },
        { str: '$299', transform: [10, 0, 0, 10, 280, 680], width: 26 },
      ];
      const tables = extractPositionedTablesFromItems(items, 1);
      expect(tables).toHaveLength(1);
      expect(tables[0].headers).toEqual(['SKU', 'Item', 'Price']);
      expect(tables[0].rows).toEqual([['A101', 'Monitor', '$299']]);
    });

    it('converts parsed sheets into valid PDF and exports tables to readable .xlsx', async () => {
      const pdfOut = await convertSheetsToPdf(
        [
          {
            name: 'Q4 Ledger',
            rows: [
              ['Date', 'Category', 'Amount'],
              ['2026-10-01', 'Hosting', '$120.00'],
              ['2026-10-02', 'Domain', '$14.99'],
            ],
          },
        ],
        { pageSize: 'a4', orientation: 'landscape', showGridlines: true }
      );
      const loadedPdf = await PDFDocument.load(pdfOut.bytes);
      expect(loadedPdf.getPageCount()).toBe(1);

      const xlsxBlob = await exportTablesToXlsxBlob([
        {
          sheetName: 'Invoice Rows',
          headers: ['Item', 'Qty'],
          rows: [['Keyboard', '4']],
        },
      ]);
      const wb = XLSX.read(await xlsxBlob.arrayBuffer(), { type: 'array' });
      expect(wb.SheetNames).toEqual(['Invoice Rows']);
      const aoa = XLSX.utils.sheet_to_json<string[]>(wb.Sheets['Invoice Rows'], { header: 1 });
      expect(aoa[0]).toEqual(['Item', 'Qty']);
      expect(aoa[1]).toEqual(['Keyboard', '4']);
    });
  });

  describe('Compress PDF & Spreadsheet Magic Validation', () => {
    it('computes compression summaries and warns gracefully on vector-only PDFs', async () => {
      const noImg = computePdfCompressionSummary(50000, 51200, 0, 0);
      expect(noImg.cannotCompressFurther).toBe(true);
      expect(noImg.reason).toBe('no-compressible-images');
      expect(noImg.savingsBytes).toBe(0);

      const shrunk = computePdfCompressionSummary(100000, 40000, 2, 2);
      expect(shrunk.cannotCompressFurther).toBe(false);
      expect(shrunk.savingsPercent).toBe(60);

      const doc = await PDFDocument.create();
      doc.addPage([400, 400]).drawText('Vector PDF text only');
      const rawBytes = await doc.save();
      const result = await compressPdfBuffer(rawBytes.buffer as ArrayBuffer, 'medium');
      expect(result.cannotCompressFurther).toBe(true);
      expect(result.reason).toBe('no-compressible-images');
      const reopened = await PDFDocument.load(result.bytes);
      expect(reopened.getPageCount()).toBe(1);
    });

    it('validates xlsx/csv spreadsheets and blocks plain zip or spoofed xlsx uploads', async () => {
      const fakeZip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...new TextEncoder().encode('hello.txt')]);
      const rejectZipExt = await validateFileBuffer('archive.zip', fakeZip.length, fakeZip, ['xlsx']);
      expect(rejectZipExt.valid).toBe(false);

      const spoofedText = new TextEncoder().encode('This is plain text, not an Excel file');
      const rejectSpoofedXlsx = await validateFileBuffer('spoofed.xlsx', spoofedText.length, spoofedText, ['xlsx']);
      expect(rejectSpoofedXlsx.valid).toBe(false);

      const xlsxBlob = await exportTablesToXlsxBlob([
        { sheetName: 'S1', headers: ['Col'], rows: [['Val']] },
      ]);
      const xlsxBuf = new Uint8Array(await xlsxBlob.arrayBuffer());
      const acceptXlsx = await validateFileBuffer('good.xlsx', xlsxBuf.length, xlsxBuf, ['xlsx']);
      expect(acceptXlsx.valid).toBe(true);
      expect(acceptXlsx.detectedType).toBe('xlsx');

      const csvBytes = new TextEncoder().encode('Name,Score\nAlice,98\n');
      const acceptCsv = await validateFileBuffer('scores.csv', csvBytes.length, csvBytes, ['csv']);
      expect(acceptCsv.valid).toBe(true);
      expect(acceptCsv.detectedType).toBe('csv');
    });
  });
});
