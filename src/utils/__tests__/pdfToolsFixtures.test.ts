import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import {
  buildPdfToWordBlob,
  deletePdfPages,
  extractPdfTextPages,
  mergePdfFiles,
  rotatePdfPages,
  splitPdfFile,
} from '../pdfTools';

async function createMultiPagePdfFile(
  filename: string,
  pageLabels: string[],
  options: { width?: number; height?: number; initialRotations?: number[] } = {}
): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const w = options.width ?? 612;
  const h = options.height ?? 792;

  pageLabels.forEach((label, idx) => {
    const page = doc.addPage([w + idx * 10, h]);
    page.drawText(label, { x: 50, y: h - 60, size: 14, font, color: rgb(0.1, 0.1, 0.1) });
    if (options.initialRotations?.[idx]) {
      page.setRotation(degrees(options.initialRotations[idx]));
    }
  });

  const bytes = new Uint8Array(await doc.save());
  return new File([bytes], filename, { type: 'application/pdf' });
}

describe('PDF Manipulation Tools — Re-open Output with pdf-lib Assertions', () => {
  it('merges 3 PDFs cleanly and preserves exact page count, order, and zero errors', async () => {
    const fileA = await createMultiPagePdfFile('part-a.pdf', ['A-Page-1', 'A-Page-2']);
    const fileB = await createMultiPagePdfFile('part-b.pdf', ['B-Page-1']);
    const fileC = await createMultiPagePdfFile('part-c.pdf', ['C-Page-1', 'C-Page-2', 'C-Page-3']);

    const { bytes, totalPages } = await mergePdfFiles([fileA, fileB, fileC]);
    expect(totalPages).toBe(6);

    const reopened = await PDFDocument.load(bytes);
    expect(reopened.getPageCount()).toBe(6);

    const extracted = await extractPdfTextPages(bytes);
    const orderedText = extracted.pages.map((p) => p.text.trim());
    expect(orderedText).toEqual([
      'A-Page-1',
      'A-Page-2',
      'B-Page-1',
      'C-Page-1',
      'C-Page-2',
      'C-Page-3',
    ]);
  });

  it('splits a 5-page PDF into single pages and custom ranges cleanly', async () => {
    const src = await createMultiPagePdfFile('book.pdf', ['P1', 'P2', 'P3', 'P4', 'P5']);

    const everySplit = await splitPdfFile(src, 'every', '');
    expect(everySplit).toHaveLength(5);
    for (let i = 0; i < everySplit.length; i++) {
      const reopened = await PDFDocument.load(everySplit[i].bytes);
      expect(reopened.getPageCount()).toBe(1);
      const ex = await extractPdfTextPages(everySplit[i].bytes);
      expect(ex.pages[0].text.trim()).toBe(`P${i + 1}`);
    }

    const rangedSplit = await splitPdfFile(src, 'ranges', '1-2, 4-5');
    expect(rangedSplit).toHaveLength(2);

    const part1 = await PDFDocument.load(rangedSplit[0].bytes);
    expect(part1.getPageCount()).toBe(2);
    const part1Text = await extractPdfTextPages(rangedSplit[0].bytes);
    expect(part1Text.pages.map((p) => p.text.trim())).toEqual(['P1', 'P2']);

    const part2 = await PDFDocument.load(rangedSplit[1].bytes);
    expect(part2.getPageCount()).toBe(2);
    const part2Text = await extractPdfTextPages(rangedSplit[1].bytes);
    expect(part2Text.pages.map((p) => p.text.trim())).toEqual(['P4', 'P5']);
  });

  it('rotates specified PDF pages cumulatively and verifies rotation angles via PDFDocument.load', async () => {
    const src = await createMultiPagePdfFile('rotate.pdf', ['R1', 'R2', 'R3', 'R4'], {
      initialRotations: [0, 90, 180, 0],
    });

    const rotatedBytes = await rotatePdfPages(src, {
      1: 90,
      2: 180, // 90 + 180 = 270
      3: 180, // 180 + 180 = 0
      4: 270,
    });

    const reopened = await PDFDocument.load(rotatedBytes);
    expect(reopened.getPageCount()).toBe(4);
    const pages = reopened.getPages();
    expect(pages[0].getRotation().angle).toBe(90);
    expect(pages[1].getRotation().angle).toBe(270);
    expect(pages[2].getRotation().angle).toBe(0);
    expect(pages[3].getRotation().angle).toBe(270);
  });

  it('deletes specified pages and verifies remaining page count and order via PDFDocument.load', async () => {
    const src = await createMultiPagePdfFile('prune.pdf', ['Keep-1', 'Drop-2', 'Keep-3', 'Drop-4', 'Keep-5']);

    const { bytes, keptPages } = await deletePdfPages(src, [2, 4]);
    expect(keptPages).toBe(3);

    const reopened = await PDFDocument.load(bytes);
    expect(reopened.getPageCount()).toBe(3);

    const ex = await extractPdfTextPages(bytes);
    expect(ex.pages.map((p) => p.text.trim())).toEqual(['Keep-1', 'Keep-3', 'Keep-5']);
  });
});

describe('PDF to Word (.docx) — 5 Structured Sample PDF Preservation Tests', () => {
  it('Sample 1: Preserves H1, H2, and H3 headings and body paragraphs cleanly', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const regular = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText('Annual Technical Audit Report', { x: 50, y: 730, size: 22, font: bold });
    page.drawText('Executive Overview', { x: 50, y: 690, size: 15, font: bold });
    page.drawText('Search visibility improved after fixing crawl paths across core templates.', {
      x: 50,
      y: 665,
      size: 11,
      font: regular,
    });
    page.drawText('Detailed Action Items', { x: 50, y: 630, size: 11, font: bold });

    const bytes = await doc.save();
    const extracted = await extractPdfTextPages(bytes);
    expect(extracted.pages[0].blocks?.map((b) => b.kind)).toEqual([
      'heading',
      'heading',
      'paragraph',
      'heading',
    ]);

    const blob = await buildPdfToWordBlob('sample-1-headings.pdf', extracted.pages, false);
    const buf = Buffer.from(await blob.arrayBuffer());
    const html = (await mammoth.convertToHtml({ buffer: buf })).value;

    expect(html).toContain('<h1>');
    expect(html).toContain('Annual Technical Audit Report');
    expect(html).toContain('<h2>');
    expect(html).toContain('Executive Overview');
    expect(html).toContain('<h3>');
    expect(html).toContain('Detailed Action Items');
    expect(html).toContain('<p>');
  });

  it('Sample 2: Preserves inline Bold and Italic text spans inside paragraphs', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    const reg = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const ital = await doc.embedFont(StandardFonts.HelveticaOblique);

    page.drawText('Standard body text discusses ', { x: 50, y: 700, size: 11, font: reg });
    page.drawText('critical metrics', { x: 205, y: 700, size: 11, font: bold });
    page.drawText('and ', { x: 292, y: 700, size: 11, font: reg });
    page.drawText('editorial nuance', { x: 318, y: 700, size: 11, font: ital });
    page.drawText('in detail.', { x: 412, y: 700, size: 11, font: reg });

    const bytes = await doc.save();
    const extracted = await extractPdfTextPages(bytes);
    const paraBlock = extracted.pages[0].blocks?.[0];
    expect(paraBlock?.kind).toBe('paragraph');
    if (paraBlock?.kind === 'paragraph') {
      expect(paraBlock.runs.some((r) => r.bold && r.text.includes('critical metrics'))).toBe(true);
      expect(paraBlock.runs.some((r) => r.italics && r.text.includes('editorial nuance'))).toBe(true);
    }

    const blob = await buildPdfToWordBlob('sample-2-inline-styles.pdf', extracted.pages, false);
    const buf = Buffer.from(await blob.arrayBuffer());
    const html = (await mammoth.convertToHtml({ buffer: buf })).value;

    expect(html).toContain('<strong>critical metrics</strong>');
    expect(html).toContain('<em>editorial nuance</em>');
  });

  it('Sample 3: Preserves unordered bullet lists and numbered ordered lists', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    page.drawText('- Verify sitemap canonical tags', { x: 50, y: 720, size: 11, font: reg });
    page.drawText('- Compress oversized hero PNGs', { x: 50, y: 700, size: 11, font: reg });
    page.drawText('1. Run Lighthouse performance check', { x: 50, y: 660, size: 11, font: reg });
    page.drawText('2. Validate FAQPage JSON-LD syntax', { x: 50, y: 640, size: 11, font: reg });

    const bytes = await doc.save();
    const extracted = await extractPdfTextPages(bytes);
    const kinds = extracted.pages[0].blocks?.map((b) =>
      b.kind === 'list-item' ? (b.ordered ? 'ol' : 'ul') : b.kind
    );
    expect(kinds).toEqual(['ul', 'ul', 'ol', 'ol']);

    const blob = await buildPdfToWordBlob('sample-3-lists.pdf', extracted.pages, false);
    const buf = Buffer.from(await blob.arrayBuffer());
    const html = (await mammoth.convertToHtml({ buffer: buf })).value;

    expect(html).toContain('<ul>');
    expect(html).toContain('<ol>');
    expect(html).toContain('Verify sitemap canonical tags');
    expect(html).toContain('Run Lighthouse performance check');
  });

  it('Sample 4: Preserves aligned multi-column tables cleanly in DOCX', async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([612, 792]);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    // 3 aligned columns
    page.drawText('Quarter', { x: 50, y: 720, size: 11, font: bold });
    page.drawText('Sessions', { x: 220, y: 720, size: 11, font: bold });
    page.drawText('Conversion', { x: 390, y: 720, size: 11, font: bold });

    page.drawText('Q1 2026', { x: 50, y: 698, size: 11, font: reg });
    page.drawText('14,200', { x: 220, y: 698, size: 11, font: reg });
    page.drawText('3.4%', { x: 390, y: 698, size: 11, font: reg });

    page.drawText('Q2 2026', { x: 50, y: 676, size: 11, font: reg });
    page.drawText('19,850', { x: 220, y: 676, size: 11, font: reg });
    page.drawText('4.1%', { x: 390, y: 676, size: 11, font: reg });

    const bytes = await doc.save();
    const extracted = await extractPdfTextPages(bytes);
    const tableBlock = extracted.pages[0].blocks?.find((b) => b.kind === 'table');
    expect(tableBlock?.kind).toBe('table');
    if (tableBlock?.kind === 'table') {
      expect(tableBlock.rows).toHaveLength(3);
      expect(tableBlock.rows[0]).toHaveLength(3);
    }

    const blob = await buildPdfToWordBlob('sample-4-table.pdf', extracted.pages, false);
    const buf = Buffer.from(await blob.arrayBuffer());
    const html = (await mammoth.convertToHtml({ buffer: buf })).value;
    const zip = await JSZip.loadAsync(buf);
    const docXml = await zip.file('word/document.xml')!.async('string');

    expect(docXml).toContain('<w:tbl>');
    expect(html).toContain('<table>');
    expect(html).toContain('19,850');
    expect(html).toContain('4.1%');
  });

  it('Sample 5: Preserves multi-page mixed document (headings + paragraphs + lists + table)', async () => {
    const doc = await PDFDocument.create();
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const reg = await doc.embedFont(StandardFonts.Helvetica);

    const p1 = doc.addPage([612, 792]);
    p1.drawText('Site Migration Plan', { x: 50, y: 730, size: 20, font: bold });
    p1.drawText('Phase one covers redirect mapping and canonical inspection.', { x: 50, y: 695, size: 11, font: reg });
    p1.drawText('* Map legacy URLs cleanly', { x: 50, y: 660, size: 11, font: reg });
    p1.drawText('* Update XML sitemap index', { x: 50, y: 640, size: 11, font: reg });

    const p2 = doc.addPage([612, 792]);
    p2.drawText('Performance Benchmarks', { x: 50, y: 730, size: 15, font: bold });
    p2.drawText('Metric', { x: 50, y: 690, size: 11, font: bold });
    p2.drawText('Score', { x: 260, y: 690, size: 11, font: bold });
    p2.drawText('LCP', { x: 50, y: 668, size: 11, font: reg });
    p2.drawText('1.4s', { x: 260, y: 668, size: 11, font: reg });

    const bytes = await doc.save();
    const extracted = await extractPdfTextPages(bytes);
    expect(extracted.pageCount).toBe(2);

    const blob = await buildPdfToWordBlob('sample-5-mixed.pdf', extracted.pages, true);
    const buf = Buffer.from(await blob.arrayBuffer());
    const html = (await mammoth.convertToHtml({ buffer: buf })).value;

    expect(html).toContain('Site Migration Plan');
    expect(html).toContain('<ul>');
    expect(html).toContain('Performance Benchmarks');
    expect(html).toContain('<table>');
    expect(html).toContain('1.4s');
  });
});
