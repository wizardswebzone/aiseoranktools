import { sanitizeTextForWinAnsi } from './pdfPureHelpers';

export interface ParsedWorkbookSheet {
  name: string;
  rows: string[][];
}

export interface ExtractedTableData {
  sheetName: string;
  headers: string[];
  rows: string[][];
  pageNumber?: number;
}

/**
 * Neutralize spreadsheet CSV formula injection (=, +, -, @, tab, CR) and quote properly.
 */
export function sanitizeSpreadsheetCellForCsv(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
}

export function tableRowsToCsv(headers: string[], rows: string[][]): string {
  const cleanHeaders = headers.map((h) => sanitizeSpreadsheetCellForCsv(h));
  const lines = [cleanHeaders.join(',')];
  for (const row of rows) {
    const lineCells = headers.map((_, idx) => sanitizeSpreadsheetCellForCsv(row[idx] ?? ''));
    lines.push(lineCells.join(','));
  }
  return lines.join('\n');
}

export function normalizeExtractedTable(raw: {
  sheetName?: string;
  headers?: unknown[];
  rows?: unknown[][];
  pageNumber?: number;
}): ExtractedTableData {
  const rawHeaders = Array.isArray(raw.headers)
    ? raw.headers.map((h) => String(h ?? '').trim())
    : [];
  const rawRows = Array.isArray(raw.rows)
    ? raw.rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []))
    : [];

  const maxCols = Math.max(
    1,
    rawHeaders.length,
    ...rawRows.map((r) => r.length)
  );

  const headers = Array.from({ length: maxCols }, (_, i) => rawHeaders[i] || `Column ${i + 1}`);
  const rows = rawRows.map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ''));

  return {
    sheetName: (raw.sheetName || 'Table 1').trim().slice(0, 31) || 'Table 1',
    headers,
    rows,
    pageNumber: raw.pageNumber,
  };
}

function normalizeSheetName(rawName: string, index: number, used: Set<string>): string {
  let clean = (rawName || `Sheet ${index + 1}`)
    .replace(/[\\/*?:[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 31);
  if (!clean) clean = `Sheet ${index + 1}`;
  let candidate = clean;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` (${counter++})`;
    candidate = `${clean.slice(0, Math.max(1, 31 - suffix.length))}${suffix}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedWorkbookSheet[]> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const workbook = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheets: ParsedWorkbookSheet[] = [];

  for (const name of workbook.SheetNames) {
    const ws = workbook.Sheets[name];
    if (!ws) continue;
    const aoa = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: false, defval: '' });
    const cleanRows = aoa
      .map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []))
      .filter((r) => r.some((c) => c.length > 0));
    if (cleanRows.length > 0) {
      sheets.push({ name, rows: cleanRows });
    }
  }

  return sheets;
}

export async function exportTablesToXlsxBlob(tables: ExtractedTableData[]): Promise<Blob> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  tables.forEach((tbl, idx) => {
    const sheetName = normalizeSheetName(tbl.sheetName || `Table ${idx + 1}`, idx, usedNames);
    const aoa: string[][] = [tbl.headers, ...tbl.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);

    // Auto-compute column widths nicely
    ws['!cols'] = tbl.headers.map((h, colIdx) => {
      const maxLen = Math.max(
        h.length,
        ...tbl.rows.map((r) => (r[colIdx] || '').length),
        8
      );
      return { wch: Math.min(48, maxLen + 3) };
    });

    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  const arrayBuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([arrayBuf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Pure row/column clustering over positioned text items for PDF -> Excel extraction.
 */
export function extractPositionedTablesFromItems(
  items: Array<{ str?: string; transform?: number[]; width?: number; height?: number }>,
  pageNumber: number
): ExtractedTableData[] {
  interface CellItem {
    text: string;
    x: number;
    endX: number;
    y: number;
    fontSize: number;
  }

  const spans: CellItem[] = [];
  for (const item of items || []) {
    if (typeof item.str !== 'string' || !item.str.trim()) continue;
    const t = Array.isArray(item.transform) ? item.transform : [11, 0, 0, 11, 0, 0];
    const fontSize = Math.max(6, Math.hypot(t[0] || 0, t[1] || 0) || Math.abs(t[3] || 0) || item.height || 11);
    const x = Number(t[4] || 0);
    const y = Number(t[5] || 0);
    const estW = Math.max(2, Number(item.width || item.str.length * fontSize * 0.48));
    spans.push({ text: item.str.trim(), x, endX: x + estW, y, fontSize });
  }

  if (spans.length === 0) return [];

  spans.sort((a, b) => {
    const yTol = Math.max(3, Math.min(a.fontSize, b.fontSize) * 0.45);
    if (Math.abs(a.y - b.y) > yTol) return b.y - a.y;
    return a.x - b.x;
  });

  // Group into rows
  const rawRows: CellItem[][] = [];
  for (const sp of spans) {
    const prevRow = rawRows[rawRows.length - 1];
    if (!prevRow) {
      rawRows.push([sp]);
      continue;
    }
    const yTol = Math.max(3.5, Math.min(prevRow[0].fontSize, sp.fontSize) * 0.5);
    if (Math.abs(sp.y - prevRow[0].y) <= yTol) {
      prevRow.push(sp);
    } else {
      rawRows.push([sp]);
    }
  }

  // Merge closely spaced horizontal spans within each row into cells
  const rowCellGroups: Array<Array<{ x: number; text: string }>> = rawRows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    const merged: Array<{ x: number; endX: number; text: string }> = [
      { x: row[0].x, endX: row[0].endX, text: row[0].text },
    ];
    for (let i = 1; i < row.length; i++) {
      const prev = merged[merged.length - 1];
      const cur = row[i];
      const gap = cur.x - prev.endX;
      const colBreakThreshold = Math.max(14, cur.fontSize * 1.45);
      if (gap <= colBreakThreshold) {
        prev.text = `${prev.text} ${cur.text}`.trim();
        prev.endX = Math.max(prev.endX, cur.endX);
      } else {
        merged.push({ x: cur.x, endX: cur.endX, text: cur.text });
      }
    }
    return merged.map(({ x, text }) => ({ x, text }));
  });

  // Cluster consecutive multi-column rows into distinct table regions
  const tables: ExtractedTableData[] = [];
  let idx = 0;

  while (idx < rowCellGroups.length) {
    if (rowCellGroups[idx].length < 2) {
      idx++;
      continue;
    }
    let endIdx = idx + 1;
    while (endIdx < rowCellGroups.length && rowCellGroups[endIdx].length >= 2) {
      endIdx++;
    }

    if (endIdx - idx >= 2) {
      const band = rowCellGroups.slice(idx, endIdx);
      const colAnchors: number[] = [];
      for (const r of band) {
        for (const c of r) {
          if (!colAnchors.some((a) => Math.abs(a - c.x) <= 28)) {
            colAnchors.push(c.x);
          }
        }
      }
      colAnchors.sort((a, b) => a - b);

      const matrix = band.map((r) => {
        const line = new Array<string>(colAnchors.length).fill('');
        for (const c of r) {
          let bestCol = 0;
          let bestDist = Infinity;
          for (let i = 0; i < colAnchors.length; i++) {
            const d = Math.abs(colAnchors[i] - c.x);
            if (d < bestDist) {
              bestDist = d;
              bestCol = i;
            }
          }
          line[bestCol] = line[bestCol] ? `${line[bestCol]} ${c.text}` : c.text;
        }
        return line;
      });

      const [headerRow, ...dataRows] = matrix;
      tables.push(
        normalizeExtractedTable({
          sheetName: tables.length === 0 ? `Page ${pageNumber}` : `Page ${pageNumber} (${tables.length + 1})`,
          headers: headerRow,
          rows: dataRows,
          pageNumber,
        })
      );
      idx = endIdx;
      continue;
    }
    idx++;
  }

  // Fallback: if no formal multi-row aligned block found, turn multi-line rows into a structured 1-table sheet if there are >= 2 lines
  if (tables.length === 0 && rowCellGroups.length >= 2) {
    const colAnchors: number[] = [];
    for (const r of rowCellGroups) {
      for (const c of r) {
        if (!colAnchors.some((a) => Math.abs(a - c.x) <= 32)) {
          colAnchors.push(c.x);
        }
      }
    }
    colAnchors.sort((a, b) => a - b);
    if (colAnchors.length >= 2) {
      const matrix = rowCellGroups.map((r) => {
        const line = new Array<string>(colAnchors.length).fill('');
        for (const c of r) {
          let bestCol = 0;
          let bestDist = Infinity;
          for (let i = 0; i < colAnchors.length; i++) {
            const d = Math.abs(colAnchors[i] - c.x);
            if (d < bestDist) {
              bestDist = d;
              bestCol = i;
            }
          }
          line[bestCol] = line[bestCol] ? `${line[bestCol]} ${c.text}` : c.text;
        }
        return line;
      });
      const [headerRow, ...dataRows] = matrix;
      tables.push(
        normalizeExtractedTable({
          sheetName: `Page ${pageNumber}`,
          headers: headerRow,
          rows: dataRows,
          pageNumber,
        })
      );
    }
  }

  return tables;
}

export async function extractTablesFromPdfFile(
  file: File,
  onProgress?: (pct: number, label?: string) => void
): Promise<{ pageCount: number; tables: ExtractedTableData[]; hasTextLayer: boolean }> {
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

  const pdfjs =
    typeof window === 'undefined'
      ? await import('pdfjs-dist/legacy/build/pdf.mjs')
      : await import('pdfjs-dist');
  if (typeof window !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, verbosity: 0 });
  const doc = await loadingTask.promise;

  try {
    const pageCount = doc.numPages;
    const allTables: ExtractedTableData[] = [];
    let totalTextItems = 0;

    for (let p = 1; p <= pageCount; p++) {
      onProgress?.(Math.round((p / pageCount) * 90), `Scanning page ${p} of ${pageCount} for tables...`);
      const page = await doc.getPage(p);
      const textContent = (await page.getTextContent()) as {
        items: Array<{ str?: string; transform?: number[]; width?: number; height?: number }>;
      };
      const nonEmpty = (textContent.items || []).filter((i) => typeof i.str === 'string' && i.str.trim());
      totalTextItems += nonEmpty.length;
      const pageTables = extractPositionedTablesFromItems(textContent.items || [], p);
      allTables.push(...pageTables);
    }

    onProgress?.(100, 'Complete');
    return {
      pageCount,
      tables: allTables,
      hasTextLayer: totalTextItems > 0,
    };
  } finally {
    await doc.cleanup().catch(() => {});
    await loadingTask.destroy().catch(() => {});
  }
}

export async function convertSheetsToPdf(
  sheets: ParsedWorkbookSheet[],
  options: {
    pageSize: 'a4' | 'letter';
    orientation: 'portrait' | 'landscape';
    showGridlines: boolean;
  },
  onProgress?: (pct: number, label?: string) => void
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const baseW = options.pageSize === 'a4' ? 595.28 : 612;
  const baseH = options.pageSize === 'a4' ? 841.89 : 792;
  const pageWidth = options.orientation === 'landscape' ? baseH : baseW;
  const pageHeight = options.orientation === 'landscape' ? baseW : baseH;
  const margin = 36;
  const usableWidth = pageWidth - margin * 2;
  const rowHeight = 20;
  const fontSize = 8.5;

  const truncateCell = (txt: string, maxW: number, font: typeof fontRegular): string => {
    const clean = sanitizeTextForWinAnsi(txt);
    if (font.widthOfTextAtSize(clean, fontSize) <= maxW) return clean;
    let trimmed = clean;
    while (trimmed.length > 1 && font.widthOfTextAtSize(`${trimmed}...`, fontSize) > maxW) {
      trimmed = trimmed.slice(0, -1);
    }
    return trimmed ? `${trimmed}...` : '';
  };

  for (let sIdx = 0; sIdx < sheets.length; sIdx++) {
    const sheet = sheets[sIdx];
    onProgress?.(
      Math.round(((sIdx + 1) / Math.max(1, sheets.length)) * 90),
      `Laying out sheet "${sheet.name}"...`
    );

    const maxCols = Math.max(1, Math.min(16, Math.max(...sheet.rows.map((r) => r.length), 1)));
    const colWidths: number[] = [];
    for (let c = 0; c < maxCols; c++) {
      const longest = Math.max(
        6,
        ...sheet.rows.slice(0, 60).map((r) => (r[c] || '').length)
      );
      colWidths.push(Math.min(28, longest + 2));
    }
    const weightSum = colWidths.reduce((a, b) => a + b, 0) || 1;
    const pixelWidths = colWidths.map((w) => Math.max(32, (w / weightSum) * usableWidth));
    // Re-normalize to exact usableWidth
    const pxSum = pixelWidths.reduce((a, b) => a + b, 0);
    const normWidths = pixelWidths.map((w) => (w / pxSum) * usableWidth);

    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let cursorY = pageHeight - margin;

    // Sheet Title
    page.drawText(sanitizeTextForWinAnsi(sheet.name), {
      x: margin,
      y: cursorY - 12,
      size: 12,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    cursorY -= 24;

    for (let rIdx = 0; rIdx < sheet.rows.length; rIdx++) {
      if (cursorY - rowHeight < margin) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        cursorY = pageHeight - margin;
      }

      const row = sheet.rows[rIdx];
      const isHeader = rIdx === 0;
      const cellY = cursorY - rowHeight;

      if (isHeader) {
        page.drawRectangle({
          x: margin,
          y: cellY,
          width: usableWidth,
          height: rowHeight,
          color: rgb(0.92, 0.95, 0.99),
        });
      } else if (rIdx % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: cellY,
          width: usableWidth,
          height: rowHeight,
          color: rgb(0.98, 0.99, 1.0),
        });
      }

      let cellX = margin;
      for (let c = 0; c < maxCols; c++) {
        const colW = normWidths[c];
        if (options.showGridlines) {
          page.drawRectangle({
            x: cellX,
            y: cellY,
            width: colW,
            height: rowHeight,
            borderColor: rgb(0.82, 0.85, 0.9),
            borderWidth: 0.5,
          });
        }
        const font = isHeader ? fontBold : fontRegular;
        const text = truncateCell(row[c] || '', Math.max(8, colW - 8), font);
        if (text) {
          page.drawText(text, {
            x: cellX + 4,
            y: cellY + 6,
            size: fontSize,
            font,
            color: rgb(0.1, 0.13, 0.2),
          });
        }
        cellX += colW;
      }

      cursorY -= rowHeight;
    }
  }

  onProgress?.(98, 'Saving PDF...');
  const bytes = await pdfDoc.save();
  onProgress?.(100, 'Complete');
  return { bytes, pageCount: pdfDoc.getPageCount() };
}
