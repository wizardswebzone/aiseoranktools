/**
 * Deterministic & browser-side PDF Utilities:
 * - PDF <-> Word (.docx)
 * - Merge PDF, Split PDF, Rotate PDF, Delete PDF Pages
 * - PDF to Images (PNG/JPG) & PDF to Plain Text (.txt)
 * Pure parsing/formatting helpers sit at top so Vitest tests them without DOM.
 */

import { buildConvertedFileName } from './imageGeometry';
import {
  computeRemainingPagesAfterDelete,
  ExtractedPdfPageText,
  normalizeRotationDegrees,
  parseDocxHtmlToBlocks,
  ParsedPageRangeResult,
  ParsedSplitChunksResult,
  parsePageSelection,
  parseSplitChunks,
  PdfStructuredBlock,
  PdfStyledRun,
  sanitizeTextForWinAnsi,
  WordParagraphBlock,
} from './pdfPureHelpers';

export {
  computeRemainingPagesAfterDelete,
  normalizeRotationDegrees,
  parseDocxHtmlToBlocks,
  parsePageSelection,
  parseSplitChunks,
  sanitizeTextForWinAnsi,
};
export type {
  ExtractedPdfPageText,
  ParsedPageRangeResult,
  ParsedSplitChunksResult,
  PdfStructuredBlock,
  PdfStyledRun,
  WordParagraphBlock,
};

// --- Lazy PDF.js initialization using self-hosted static worker ---
let pdfjsConfigured = false;
async function getPdfJs() {
  if (typeof (Promise as any).try !== 'function') {
    (Promise as any).try = function (fn: (...args: any[]) => any, ...args: any[]) {
      return new Promise((resolve, reject) => {
        try {
          resolve(fn(...args));
        } catch (err) {
          reject(err);
        }
      });
    };
  }
  if (typeof window === 'undefined') {
    return import('pdfjs-dist/legacy/build/pdf.mjs');
  }
  const pdfjs = await import('pdfjs-dist');
  if (!pdfjsConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';
    pdfjsConfigured = true;
  }
  return pdfjs;
}

export async function runPdfWorkerTask<T = any>(
  payload: any,
  transfer: Transferable[] = [],
  onProgress?: (pct: number, label?: string) => void
): Promise<T> {
  if (typeof Worker === 'undefined') {
    throw new Error('WEB_WORKER_UNAVAILABLE');
  }
  const worker = new Worker(new URL('../workers/pdfWorker.ts', import.meta.url), {
    type: 'module',
  });
  return await new Promise<T>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<any>) => {
      const msg = event.data;
      if (msg?.type === 'progress') {
        onProgress?.(msg.pct, msg.label);
        return;
      }
      if (msg?.type === 'result') {
        worker.terminate();
        if (msg.ok) {
          resolve(msg.result as T);
        } else {
          reject(new Error(msg.error || 'PDF worker task failed.'));
        }
      }
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(err);
    };
    worker.postMessage({ id: 1, payload }, transfer);
  });
}

export async function inspectPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await import('pdf-lib');
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return doc.getPageCount();
}

export interface RenderedPdfThumbnail {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export async function renderPdfThumbnails(
  file: File,
  options: { maxPages?: number; scale?: number } = {}
): Promise<{ pageCount: number; thumbnails: RenderedPdfThumbnail[] }> {
  const pdfjs = await getPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const doc = await loadingTask.promise;
  try {
    const pageCount = doc.numPages;
    const limit = Math.min(pageCount, options.maxPages ?? 60);
    const scale = options.scale ?? 0.45;
    const thumbnails: RenderedPdfThumbnail[] = [];

    for (let p = 1; p <= limit; p++) {
      const page = await doc.getPage(p);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      thumbnails.push({
        pageNumber: p,
        dataUrl: canvas.toDataURL('image/jpeg', 0.8),
        width: canvas.width,
        height: canvas.height,
      });
    }

    return { pageCount, thumbnails };
  } finally {
    await doc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
  }
}



export interface PdfTextContentLike {
  items: Array<{
    str?: string;
    transform?: number[];
    width?: number;
    height?: number;
    fontName?: string;
    hasEOL?: boolean;
  }>;
  styles?: Record<
    string,
    { fontFamily?: string; name?: string; bold?: boolean; italic?: boolean }
  >;
}

interface PositionedSpan {
  text: string;
  x: number;
  endX: number;
  y: number;
  fontSize: number;
  bold: boolean;
  italics: boolean;
}

interface VisualLine {
  y: number;
  minX: number;
  fontSize: number;
  allBold: boolean;
  cells: PositionedSpan[][];
  runs: PdfStyledRun[];
  plainText: string;
}

function detectFontStyle(
  fontName: string | undefined,
  styles:
    | Record<string, { fontFamily?: string; name?: string; bold?: boolean; italic?: boolean }>
    | undefined
): { bold: boolean; italics: boolean } {
  const style = fontName ? styles?.[fontName] : undefined;
  const family = style?.fontFamily || '';
  const resolvedName = style?.name || '';
  const combined = `${fontName || ''} ${resolvedName} ${family}`;
  const bold =
    Boolean(style?.bold) ||
    /(?:bold|black|heavy|semibold|demibold|extrabold|\b[789]00\b)/i.test(combined);
  const italics =
    Boolean(style?.italic) || /(?:italic|oblique|slanted)/i.test(combined);
  return { bold, italics };
}

function mergeAdjacentRuns(runs: PdfStyledRun[]): PdfStyledRun[] {
  const out: PdfStyledRun[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const prev = out[out.length - 1];
    if (prev && Boolean(prev.bold) === Boolean(r.bold) && Boolean(prev.italics) === Boolean(r.italics)) {
      prev.text += r.text;
    } else {
      out.push({ text: r.text, bold: Boolean(r.bold), italics: Boolean(r.italics) });
    }
  }
  return out;
}

function trimRunsPrefix(runs: PdfStyledRun[], charCount: number): PdfStyledRun[] {
  let remaining = charCount;
  const out: PdfStyledRun[] = [];
  for (const r of runs) {
    if (remaining <= 0) {
      out.push({ ...r });
      continue;
    }
    if (r.text.length <= remaining) {
      remaining -= r.text.length;
    } else {
      out.push({ ...r, text: r.text.slice(remaining) });
      remaining = 0;
    }
  }
  return mergeAdjacentRuns(out);
}

/**
 * Pure structural layout analyzer over PDF.js `getTextContent()` items/styles.
 * Detects H1/H2/H3 headings, inline bold/italic runs, bullet & numbered lists,
 * paragraphs, and multi-column tables.
 */
export function extractStructuredBlocksFromTextContent(
  content: PdfTextContentLike
): { blocks: PdfStructuredBlock[]; plainText: string } {
  const rawSpans: PositionedSpan[] = [];
  const sizeWeights = new Map<number, number>();

  for (const item of content.items || []) {
    if (typeof item.str !== 'string' || !item.str.trim()) continue;
    const t = Array.isArray(item.transform) ? item.transform : [11, 0, 0, 11, 0, 0];
    const fontSize = Math.round((Math.hypot(t[0] || 0, t[1] || 0) || Math.abs(t[3] || 0) || item.height || 11) * 10) / 10;
    const x = Number(t[4] || 0);
    const y = Number(t[5] || 0);
    const estWidth = Math.max(2, Number(item.width || item.str.length * fontSize * 0.48));
    const { bold, italics } = detectFontStyle(item.fontName, content.styles);

    rawSpans.push({
      text: item.str,
      x,
      endX: x + estWidth,
      y,
      fontSize,
      bold,
      italics,
    });

    const bucket = Math.round(fontSize * 2) / 2;
    sizeWeights.set(bucket, (sizeWeights.get(bucket) || 0) + item.str.trim().length);
  }

  if (rawSpans.length === 0) {
    return { blocks: [], plainText: '' };
  }

  // Median/dominant body font size
  let bodyFontSize = 11;
  let maxWeight = -1;
  for (const [sz, w] of sizeWeights.entries()) {
    if (w > maxWeight) {
      maxWeight = w;
      bodyFontSize = sz;
    }
  }

  // Sort spans top-to-bottom (higher Y first in PDF coordinates), then left-to-right
  rawSpans.sort((a, b) => {
    const yTol = Math.max(3, Math.min(a.fontSize, b.fontSize) * 0.45);
    if (Math.abs(a.y - b.y) > yTol) return b.y - a.y;
    return a.x - b.x;
  });

  // Group into visual rows
  const rowGroups: PositionedSpan[][] = [];
  for (const sp of rawSpans) {
    const lastGroup = rowGroups[rowGroups.length - 1];
    if (!lastGroup) {
      rowGroups.push([sp]);
      continue;
    }
    const refY = lastGroup[0].y;
    const yTol = Math.max(3.5, Math.min(lastGroup[0].fontSize, sp.fontSize) * 0.48);
    if (Math.abs(sp.y - refY) <= yTol) {
      lastGroup.push(sp);
    } else {
      rowGroups.push([sp]);
    }
  }

  const lines: VisualLine[] = rowGroups.map((group) => {
    group.sort((a, b) => a.x - b.x);
    const avgSize =
      Math.round(
        (group.reduce((s, g) => s + g.fontSize * g.text.trim().length, 0) /
          Math.max(1, group.reduce((s, g) => s + g.text.trim().length, 0))) *
          10
      ) / 10;

    // Split into column cell groups when horizontal gap exceeds ~1.8 * fontSize
    const cellGapThreshold = Math.max(18, avgSize * 1.85);
    const cells: PositionedSpan[][] = [[group[0]]];
    const lineRuns: PdfStyledRun[] = [{ text: group[0].text, bold: group[0].bold, italics: group[0].italics }];

    for (let i = 1; i < group.length; i++) {
      const prev = group[i - 1];
      const cur = group[i];
      const gap = cur.x - prev.endX;
      if (gap > cellGapThreshold) {
        cells.push([cur]);
      } else {
        cells[cells.length - 1].push(cur);
      }

      const needsSpace =
        gap > Math.max(1.5, avgSize * 0.14) &&
        !lineRuns[lineRuns.length - 1].text.endsWith(' ') &&
        !cur.text.startsWith(' ');
      if (needsSpace) {
        lineRuns.push({
          text: ' ',
          bold: Boolean(prev.bold && cur.bold),
          italics: Boolean(prev.italics && cur.italics),
        });
      }
      lineRuns.push({ text: cur.text, bold: cur.bold, italics: cur.italics });
    }

    const mergedRuns = mergeAdjacentRuns(lineRuns);
    const plainText = mergedRuns.map((r) => r.text).join('').replace(/\s+/g, ' ').trim();
    const allBold = group.every((g) => g.bold || !g.text.trim());

    return {
      y: group[0].y,
      minX: group[0].x,
      fontSize: avgSize || bodyFontSize,
      allBold,
      cells,
      runs: mergedRuns,
      plainText,
    };
  });

  const cellsToRuns = (spans: PositionedSpan[]): PdfStyledRun[] => {
    const runs: PdfStyledRun[] = [];
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i];
      if (i > 0) {
        const gap = s.x - spans[i - 1].endX;
        if (gap > 1.5 && !runs[runs.length - 1].text.endsWith(' ') && !s.text.startsWith(' ')) {
          const prevRun = runs[runs.length - 1];
          runs.push({
            text: ' ',
            bold: Boolean(prevRun.bold && s.bold),
            italics: Boolean(prevRun.italics && s.italics),
          });
        }
      }
      runs.push({ text: s.text, bold: s.bold, italics: s.italics });
    }
    return mergeAdjacentRuns(runs);
  };

  // Detect contiguous table bands (>= 2 rows with >= 2 separated cells & aligned columns)
  const blocks: PdfStructuredBlock[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx];
    if (!line.plainText) {
      idx++;
      continue;
    }

    if (line.cells.length >= 2) {
      let endIdx = idx + 1;
      const baseColXs = line.cells.map((c) => c[0].x);
      while (endIdx < lines.length) {
        const next = lines[endIdx];
        if (next.cells.length < 2) break;
        const nextXs = next.cells.map((c) => c[0].x);
        const alignedCols = nextXs.filter((nx) =>
          baseColXs.some((bx) => Math.abs(nx - bx) <= Math.max(36, bodyFontSize * 3.5))
        ).length;
        if (alignedCols >= 2) {
          endIdx++;
        } else {
          break;
        }
      }

      if (endIdx - idx >= 2) {
        const tableLines = lines.slice(idx, endIdx);
        // Compute shared column anchor positions sorted ascending
        const colAnchors: number[] = [];
        for (const tl of tableLines) {
          for (const cell of tl.cells) {
            const cx = cell[0].x;
            const existing = colAnchors.findIndex((a) => Math.abs(a - cx) <= Math.max(30, bodyFontSize * 3));
            if (existing === -1) colAnchors.push(cx);
          }
        }
        colAnchors.sort((a, b) => a - b);

        const rows: PdfStyledRun[][][] = tableLines.map((tl) => {
          const rowCells: PdfStyledRun[][] = colAnchors.map(() => [{ text: '' }]);
          for (const cell of tl.cells) {
            const cx = cell[0].x;
            let bestCol = 0;
            let bestDist = Infinity;
            for (let c = 0; c < colAnchors.length; c++) {
              const d = Math.abs(colAnchors[c] - cx);
              if (d < bestDist) {
                bestDist = d;
                bestCol = c;
              }
            }
            rowCells[bestCol] = cellsToRuns(cell);
          }
          return rowCells;
        });

        blocks.push({ kind: 'table', rows });
        idx = endIdx;
        continue;
      }
    }

    // Heading detection
    const bulletMatch = /^(?:[\u2022\u25CF\u25AA\u25E6\-*])\s+(.+)$/.exec(line.plainText);
    const orderedMatch = /^(\d+[.)]|\([a-zA-Z0-9]+\))\s+(.+)$/.exec(line.plainText);

    if (!bulletMatch && !orderedMatch && line.plainText.length <= 140) {
      if (line.fontSize >= bodyFontSize * 1.48) {
        blocks.push({ kind: 'heading', level: 1, runs: line.runs });
        idx++;
        continue;
      }
      if (line.fontSize >= bodyFontSize * 1.2) {
        blocks.push({ kind: 'heading', level: 2, runs: line.runs });
        idx++;
        continue;
      }
      if (line.allBold && line.fontSize >= bodyFontSize * 0.98 && !/[.!?]$/.test(line.plainText)) {
        blocks.push({ kind: 'heading', level: 3, runs: line.runs });
        idx++;
        continue;
      }
    }

    // List item detection
    if (bulletMatch) {
      const prefixLen = line.plainText.length - bulletMatch[1].length;
      const strippedRuns = trimRunsPrefix(line.runs, prefixLen);
      blocks.push({ kind: 'list-item', ordered: false, runs: strippedRuns });
      idx++;
      continue;
    }

    if (orderedMatch) {
      const prefixLen = line.plainText.length - orderedMatch[2].length;
      const strippedRuns = trimRunsPrefix(line.runs, prefixLen);
      blocks.push({ kind: 'list-item', ordered: true, marker: orderedMatch[1], runs: strippedRuns });
      idx++;
      continue;
    }

    // Plain paragraph merging wrapped lines
    const paraRuns: PdfStyledRun[] = [...line.runs];
    let lastLine = line;
    idx++;

    while (idx < lines.length) {
      const candidate = lines[idx];
      if (!candidate.plainText) break;
      if (candidate.cells.length >= 2) break;
      if (candidate.fontSize >= bodyFontSize * 1.2) break;
      if (candidate.allBold && candidate.fontSize >= bodyFontSize * 0.98 && !/[.!?]$/.test(candidate.plainText)) break;
      if (/^(?:[\u2022\u25CF\u25AA\u25E6\-*]|\d+[.)]|\([a-zA-Z0-9]+\))\s+/.test(candidate.plainText)) break;

      const verticalGap = lastLine.y - candidate.y;
      if (verticalGap > Math.max(20, bodyFontSize * 1.85)) break;
      if (Math.abs(candidate.minX - line.minX) > Math.max(36, bodyFontSize * 3)) break;

      paraRuns.push({ text: ' ' }, ...candidate.runs);
      lastLine = candidate;
      idx++;
    }

    blocks.push({ kind: 'paragraph', runs: mergeAdjacentRuns(paraRuns) });
  }

  const plainText = blocks
    .map((b) => {
      if (b.kind === 'table') {
        return b.rows
          .map((row) => row.map((cell) => cell.map((r) => r.text).join('')).join(' | '))
          .join('\n');
      }
      if (b.kind === 'list-item') {
        const body = b.runs.map((r) => r.text).join('');
        return b.ordered ? `${b.marker || '1.'} ${body}` : `• ${body}`;
      }
      return b.runs.map((r) => r.text).join('');
    })
    .join('\n\n')
    .trim();

  return { blocks, plainText };
}

/**
 * Reconstruct clean readable text and rich layout blocks (headings, bold/italic runs,
 * bullet/numbered lists, tables) from PDF.js pages. Accepts a File or raw bytes.
 */
export async function extractPdfTextPages(
  input: File | Uint8Array | ArrayBuffer,
  onProgress?: (current: number, total: number) => void
): Promise<{ pageCount: number; pages: ExtractedPdfPageText[] }> {
  const pdfjs = await getPdfJs();
  const data =
    input instanceof Uint8Array
      ? input
      : input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : new Uint8Array(await input.arrayBuffer());

  const loadingTask = pdfjs.getDocument({ data, verbosity: 0 });
  const doc = await loadingTask.promise;
  try {
    const pageCount = doc.numPages;
    const pages: ExtractedPdfPageText[] = [];

    for (let p = 1; p <= pageCount; p++) {
      onProgress?.(p, pageCount);
      const page = await doc.getPage(p);
      // Populate commonObjs so font bold/italic flags are accessible for synthetic font IDs (g_d0_f1, etc.)
      await page.getOperatorList().catch(() => {});
      const content = (await page.getTextContent()) as PdfTextContentLike;
      const styles = { ...(content.styles || {}) };
      for (const item of content.items || []) {
        if (item.fontName && page.commonObjs?.has(item.fontName)) {
          try {
            const fontObj: any = page.commonObjs.get(item.fontName);
            if (fontObj) {
              styles[item.fontName] = {
                ...styles[item.fontName],
                name: typeof fontObj.name === 'string' ? fontObj.name : styles[item.fontName]?.name,
                bold: typeof fontObj.bold === 'boolean' ? fontObj.bold : styles[item.fontName]?.bold,
                italic:
                  typeof fontObj.italic === 'boolean'
                    ? fontObj.italic
                    : styles[item.fontName]?.italic,
              };
            }
          } catch {
            // Ignore unresolved font object
          }
        }
      }

      const structured = extractStructuredBlocksFromTextContent({
        items: content.items,
        styles,
      });

      pages.push({
        pageNumber: p,
        text: structured.plainText,
        blocks: structured.blocks,
      });
    }

    return { pageCount, pages };
  } finally {
    await doc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
  }
}

/**
 * Build a rich Microsoft Word (.docx) document preserving headings, paragraphs,
 * bold/italic styling, bullet & numbered lists, and aligned tables.
 */
export async function buildPdfToWordBlob(
  filename: string,
  pages: ExtractedPdfPageText[],
  includePageHeadings = true,
  onProgress?: (pct: number, label?: string) => void
): Promise<Blob> {
  if (typeof Worker !== 'undefined') {
    try {
      const res = await runPdfWorkerTask<{ buffer: ArrayBuffer }>(
        { action: 'buildPdfToWord', filename, pages, includePageHeadings },
        [],
        onProgress
      );
      return new Blob([res.buffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
    } catch (err: any) {
      if (err?.message !== 'WEB_WORKER_UNAVAILABLE') {
        // Fall through only if worker unavailable; rethrow actual failures unless worker spawn failed
      }
    }
  }
  const {
    AlignmentType,
    BorderStyle,
    Document,
    HeadingLevel,
    LevelFormat,
    Packer,
    Paragraph,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = await import('docx');

  const children: any[] = [];
  if (includePageHeadings) {
    children.push(
      new Paragraph({
        text: filename.replace(/\.pdf$/i, ''),
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
      })
    );
  }

  const toDocxRuns = (runs: PdfStyledRun[], forceBold = false) =>
    runs.map(
      (r) =>
        new TextRun({
          text: r.text,
          bold: forceBold || Boolean(r.bold),
          italics: Boolean(r.italics),
        })
    );

  for (const page of pages) {
    if (includePageHeadings) {
      children.push(
        new Paragraph({
          text: `Page ${page.pageNumber}`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
        })
      );
    }

    if (page.blocks && page.blocks.length > 0) {
      for (const block of page.blocks) {
        if (block.kind === 'heading') {
          const level =
            block.level === 1
              ? HeadingLevel.HEADING_1
              : block.level === 2
                ? HeadingLevel.HEADING_2
                : HeadingLevel.HEADING_3;
          children.push(
            new Paragraph({
              heading: level,
              children: toDocxRuns(block.runs, true),
              spacing: { before: 180, after: 90 },
            })
          );
        } else if (block.kind === 'list-item') {
          children.push(
            new Paragraph({
              children: toDocxRuns(block.runs),
              ...(block.ordered
                ? { numbering: { reference: 'pdf-ordered-list', level: 0 } }
                : { bullet: { level: 0 } }),
              spacing: { after: 70 },
            })
          );
        } else if (block.kind === 'table') {
          const colCount = Math.max(1, block.rows[0]?.length || 1);
          const colWidthPct = Math.floor(100 / colCount);
          const tableRows = block.rows.map(
            (row, rIdx) =>
              new TableRow({
                children: row.map(
                  (cellRuns) =>
                    new TableCell({
                      width: { size: colWidthPct, type: WidthType.PERCENTAGE },
                      borders: {
                        top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                        left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                        right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                      },
                      children: [
                        new Paragraph({
                          children: toDocxRuns(cellRuns, rIdx === 0 && cellRuns.every((c) => c.bold)),
                          spacing: { before: 40, after: 40 },
                        }),
                      ],
                    })
                ),
              })
          );
          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: tableRows,
            })
          );
          children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
        } else {
          children.push(
            new Paragraph({
              children: toDocxRuns(block.runs),
              spacing: { after: 110 },
            })
          );
        }
      }
      continue;
    }

    const lines = (page.text || '').split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: '[No extractable text on this page.]', italics: true })],
          spacing: { after: 120 },
        })
      );
    } else {
      for (const line of lines) {
        children.push(
          new Paragraph({
            children: [new TextRun(line)],
            spacing: { after: 100 },
          })
        );
      }
    }
  }

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'pdf-ordered-list',
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: '%1.',
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
    sections: [{ children }],
  });
  return Packer.toBlob(doc);
}

/**
 * Browser-only Word (.docx) to PDF conversion using mammoth + pdf-lib text layout.
 */
export async function convertWordDocxToPdf(
  file: File,
  options: { pageSize: 'a4' | 'letter'; marginPt: number },
  onProgress?: (pct: number, label?: string) => void
): Promise<{ bytes: Uint8Array; previewText: string; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  if (typeof Worker !== 'undefined') {
    try {
      const copyBuf = arrayBuffer.slice(0);
      const res = await runPdfWorkerTask<{
        buffer: ArrayBuffer;
        previewText: string;
        pageCount: number;
      }>(
        {
          action: 'wordDocxToPdf',
          buffer: copyBuf,
          pageSize: options.pageSize,
          marginPt: options.marginPt,
        },
        [copyBuf],
        onProgress
      );
      return {
        bytes: new Uint8Array(res.buffer),
        previewText: res.previewText,
        pageCount: res.pageCount,
      };
    } catch {
      // Fallback to in-thread processing below
    }
  }
  onProgress?.(20, 'Reading Word (.docx) content...');
  const mammoth = await import('mammoth');
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

  const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
  const rawResult = await mammoth.extractRawText({ arrayBuffer });

  let blocks = parseDocxHtmlToBlocks(htmlResult.value || '');
  if (blocks.length === 0 && rawResult.value) {
    blocks = rawResult.value
      .split(/\r?\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        text: sanitizeTextForWinAnsi(line),
        isHeading: false,
        isList: false,
      }));
  }

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = options.pageSize === 'a4' ? 595.28 : 612;
  const pageHeight = options.pageSize === 'a4' ? 841.89 : 792;
  const margin = options.marginPt;
  const maxLineWidth = pageWidth - margin * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - margin;
    }
  };

  for (const block of blocks) {
    const fontSize = block.isHeading ? 14 : 11;
    const lineHeight = block.isHeading ? 20 : 16;
    const font = block.isHeading ? fontBold : fontRegular;
    const prefix = block.isList ? '* ' : '';
    const words = (prefix + block.text).split(/\s+/).filter(Boolean);

    const wrappedLines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxLineWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) wrappedLines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) wrappedLines.push(currentLine);

    if (block.isHeading) {
      ensureSpace(lineHeight * 1.5);
      cursorY -= 6;
    }

    for (const line of wrappedLines) {
      ensureSpace(lineHeight);
      page.drawText(line, {
        x: margin,
        y: cursorY,
        size: fontSize,
        font,
        color: rgb(0.08, 0.1, 0.14),
      });
      cursorY -= lineHeight;
    }

    cursorY -= block.isHeading ? 6 : 8;
  }

  const bytes = await pdfDoc.save();
  return {
    bytes,
    previewText: (rawResult.value || '').trim(),
    pageCount: pdfDoc.getPageCount(),
  };
}

/**
 * Browser-only: Merge multiple PDFs cleanly using pdf-lib.
 */
export async function mergePdfFiles(
  files: File[],
  onProgress?: (pct: number, label?: string) => void
): Promise<{ bytes: Uint8Array; totalPages: number }> {
  if (typeof Worker !== 'undefined') {
    try {
      onProgress?.(5, 'Reading uploaded PDF files...');
      const workerFiles: Array<{ name: string; buffer: ArrayBuffer }> = [];
      const transfer: ArrayBuffer[] = [];
      for (const file of files) {
        const buf = await file.arrayBuffer();
        workerFiles.push({ name: file.name, buffer: buf });
        transfer.push(buf);
      }
      const res = await runPdfWorkerTask<{ buffer: ArrayBuffer; totalPages: number }>(
        { action: 'merge', files: workerFiles },
        transfer,
        onProgress
      );
      return { bytes: new Uint8Array(res.buffer), totalPages: res.totalPages };
    } catch {
      // Fallback to in-thread processing below
    }
  }

  const { PDFDocument } = await import('pdf-lib');
  const merged = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(
      Math.round(((i + 1) / Math.max(1, files.length)) * 90),
      `Merging file ${i + 1} of ${files.length}...`
    );
    const bytes = await file.arrayBuffer();
    const src = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(src, src.getPageIndices());
    for (const page of copied) {
      merged.addPage(page);
    }
  }

  onProgress?.(100, 'Complete');
  const outBytes = await merged.save();
  return { bytes: outBytes, totalPages: merged.getPageCount() };
}

/**
 * Browser-only: Split a PDF into individual pages or user-specified ranges.
 */
export async function splitPdfFile(
  file: File,
  mode: 'every' | 'ranges',
  rangeExpr: string,
  onProgress?: (pct: number, label?: string) => void
): Promise<
  Array<{
    filename: string;
    bytes: Uint8Array;
    pageRangeLabel: string;
    pageCount: number;
  }>
> {
  if (typeof Worker !== 'undefined') {
    try {
      onProgress?.(5, 'Reading PDF file...');
      const buffer = await file.arrayBuffer();
      const res = await runPdfWorkerTask<
        Array<{
          filename: string;
          buffer: ArrayBuffer;
          pageRangeLabel: string;
          pageCount: number;
        }>
      >(
        { action: 'split', name: file.name, buffer, mode, rangeExpr },
        [buffer],
        onProgress
      );
      return res.map((r) => ({
        filename: r.filename,
        bytes: new Uint8Array(r.buffer),
        pageRangeLabel: r.pageRangeLabel,
        pageCount: r.pageCount,
      }));
    } catch (err: any) {
      if (err?.message && !err.message.includes('Worker') && err.message !== 'WEB_WORKER_UNAVAILABLE') {
        throw err;
      }
    }
  }

  const { PDFDocument } = await import('pdf-lib');
  const srcBytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(srcBytes);
  const totalPages = srcDoc.getPageCount();

  const parsed = parseSplitChunks(mode, rangeExpr, totalPages);
  if (parsed.error || parsed.chunks.length === 0) {
    throw new Error(parsed.error || 'Could not parse split page ranges.');
  }

  const out: Array<{
    filename: string;
    bytes: Uint8Array;
    pageRangeLabel: string;
    pageCount: number;
  }> = [];

  for (let i = 0; i < parsed.chunks.length; i++) {
    const chunk = parsed.chunks[i];
    onProgress?.(
      Math.round(((i + 1) / parsed.chunks.length) * 95),
      `Splitting part ${i + 1} of ${parsed.chunks.length}...`
    );
    const partDoc = await PDFDocument.create();
    const zeroBased = chunk.map((p) => p - 1);
    const copied = await partDoc.copyPages(srcDoc, zeroBased);
    for (const p of copied) partDoc.addPage(p);

    const bytes = await partDoc.save();
    const label =
      chunk.length === 1
        ? `page-${chunk[0]}`
        : `pages-${chunk[0]}-to-${chunk[chunk.length - 1]}`;
    out.push({
      filename: buildConvertedFileName(file.name, 'pdf', `-${label}`),
      bytes,
      pageRangeLabel:
        chunk.length === 1 ? `Page ${chunk[0]}` : `${chunk.length} pages (${chunk.join(', ')})`,
      pageCount: chunk.length,
    });
  }

  onProgress?.(100, 'Complete');
  return out;
}

/**
 * Browser-only: Rotate individual or all PDF pages by 0/90/180/270 degrees clockwise.
 */
export async function rotatePdfPages(
  file: File,
  pageRotations: Record<number, number>,
  onProgress?: (pct: number, label?: string) => void
): Promise<Uint8Array> {
  if (typeof Worker !== 'undefined') {
    try {
      onProgress?.(5, 'Reading PDF file...');
      const buffer = await file.arrayBuffer();
      const res = await runPdfWorkerTask<{ buffer: ArrayBuffer }>(
        { action: 'rotate', buffer, pageRotations },
        [buffer],
        onProgress
      );
      return new Uint8Array(res.buffer);
    } catch {
      // Fallback below
    }
  }

  const { PDFDocument, degrees } = await import('pdf-lib');
  const srcBytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(srcBytes);
  const pages = pdfDoc.getPages();

  for (let idx = 0; idx < pages.length; idx++) {
    const pageNum = idx + 1;
    const addDeg = normalizeRotationDegrees(pageRotations[pageNum] || 0);
    if (addDeg !== 0) {
      const current = pages[idx].getRotation().angle;
      pages[idx].setRotation(degrees((current + addDeg) % 360));
    }
    onProgress?.(Math.round(((idx + 1) / Math.max(1, pages.length)) * 90));
  }

  onProgress?.(100, 'Complete');
  return pdfDoc.save();
}

/**
 * Browser-only: Delete specified 1-based page numbers from a PDF.
 */
export async function deletePdfPages(
  file: File,
  pagesToDelete: number[],
  onProgress?: (pct: number, label?: string) => void
): Promise<{ bytes: Uint8Array; keptPages: number }> {
  if (typeof Worker !== 'undefined') {
    try {
      onProgress?.(5, 'Reading PDF file...');
      const buffer = await file.arrayBuffer();
      const res = await runPdfWorkerTask<{ buffer: ArrayBuffer; keptPages: number }>(
        { action: 'delete', buffer, pagesToDelete },
        [buffer],
        onProgress
      );
      return { bytes: new Uint8Array(res.buffer), keptPages: res.keptPages };
    } catch (err: any) {
      if (err?.message && !err.message.includes('Worker') && err.message !== 'WEB_WORKER_UNAVAILABLE') {
        throw err;
      }
    }
  }

  const { PDFDocument } = await import('pdf-lib');
  const srcBytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(srcBytes);
  const totalPages = srcDoc.getPageCount();

  const { kept, error } = computeRemainingPagesAfterDelete(totalPages, pagesToDelete);
  if (error) {
    throw new Error(error);
  }

  onProgress?.(60, `Keeping ${kept.length} pages...`);
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(
    srcDoc,
    kept.map((p) => p - 1)
  );
  for (const page of copied) {
    outDoc.addPage(page);
  }

  const bytes = await outDoc.save();
  onProgress?.(100, 'Complete');
  return { bytes, keptPages: kept.length };
}

/**
 * Browser-only: Render PDF pages to PNG or JPEG images via PDF.js + Canvas.
 */
export async function renderPdfPagesToImages(
  file: File,
  options: {
    format: 'png' | 'jpeg';
    scale: number;
    quality: number;
    pageRange?: string;
  },
  onProgress?: (current: number, total: number) => void
): Promise<
  Array<{
    pageNumber: number;
    filename: string;
    blob: Blob;
    width: number;
    height: number;
    previewUrl: string;
  }>
> {
  const pdfjs = await getPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const doc = await loadingTask.promise;
  try {
    const total = doc.numPages;

    let targetPages: number[] = [];
    if (options.pageRange && options.pageRange.trim()) {
      const parsed = parsePageSelection(options.pageRange, total);
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      targetPages = parsed.pages;
    } else {
      targetPages = Array.from({ length: total }, (_, i) => i + 1);
    }

    const mime = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const rendered: Array<{
      pageNumber: number;
      filename: string;
      blob: Blob;
      width: number;
      height: number;
      previewUrl: string;
    }> = [];

    for (let i = 0; i < targetPages.length; i++) {
      const pageNum = targetPages[i];
      onProgress?.(i + 1, targetPages.length);
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: options.scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      if (options.format === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({ canvas, canvasContext: ctx, viewport }).promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error(`Failed to render PDF page ${pageNum}.`))),
          mime,
          options.format === 'jpeg' ? options.quality : undefined
        );
      });

      rendered.push({
        pageNumber: pageNum,
        filename: buildConvertedFileName(file.name, options.format, `-page-${pageNum}`),
        blob,
        width: canvas.width,
        height: canvas.height,
        previewUrl: URL.createObjectURL(blob),
      });
    }

    return rendered;
  } finally {
    await doc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
  }
}
