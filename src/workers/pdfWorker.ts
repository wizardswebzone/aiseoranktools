import type {
  ExtractedPdfPageText,
  PdfStyledRun,
} from '../utils/pdfPureHelpers';
import {
  computeRemainingPagesAfterDelete,
  normalizeRotationDegrees,
  parseDocxHtmlToBlocks,
  parseSplitChunks,
  sanitizeTextForWinAnsi,
} from '../utils/pdfPureHelpers';
import {
  buildConvertedFileName,
  computePdfImagePlacement,
  PdfMarginOption,
  PdfOrientationOption,
  PdfPageSizeOption,
} from '../utils/imageGeometry';

type PdfWorkerPayload =
  | {
      action: 'merge';
      files: Array<{ name: string; buffer: ArrayBuffer }>;
    }
  | {
      action: 'split';
      name: string;
      buffer: ArrayBuffer;
      mode: 'every' | 'ranges';
      rangeExpr: string;
    }
  | {
      action: 'rotate';
      buffer: ArrayBuffer;
      pageRotations: Record<number, number>;
    }
  | {
      action: 'delete';
      buffer: ArrayBuffer;
      pagesToDelete: number[];
    }
  | {
      action: 'buildPdfToWord';
      filename: string;
      pages: ExtractedPdfPageText[];
      includePageHeadings: boolean;
    }
  | {
      action: 'wordDocxToPdf';
      buffer: ArrayBuffer;
      pageSize: 'a4' | 'letter';
      marginPt: number;
    }
  | {
      action: 'imagesToPdf';
      images: Array<{
        mime: 'jpeg' | 'png';
        buffer: ArrayBuffer;
        width?: number;
        height?: number;
      }>;
      pageSize: PdfPageSizeOption;
      orientation: PdfOrientationOption;
      margin: PdfMarginOption;
    }
  | {
      action: 'imagesToWord';
      entries: Array<{
        name: string;
        ocrText: string;
        pngBuffer?: ArrayBuffer;
        width?: number;
        height?: number;
      }>;
      mode: 'both' | 'text-only' | 'images-only';
    }
  | {
      action: 'compressPdf';
      buffer: ArrayBuffer;
      quality: 'low' | 'medium' | 'high';
    };

interface WorkerRequest {
  id: number;
  payload: PdfWorkerPayload;
}

const workerScope = self as unknown as Worker;

function sendProgress(id: number, pct: number, label?: string) {
  workerScope.postMessage({ type: 'progress', id, pct, label });
}

workerScope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, payload } = event.data;
  try {
    if (payload.action === 'merge') {
      sendProgress(id, 10, 'Loading PDF library...');
      const { PDFDocument } = await import('pdf-lib');
      const merged = await PDFDocument.create();
      const total = payload.files.length;

      for (let i = 0; i < total; i++) {
        const f = payload.files[i];
        const pct = Math.min(90, 15 + Math.round(((i + 1) / Math.max(1, total)) * 75));
        sendProgress(id, pct, `Merging file ${i + 1} of ${total}...`);
        const src = await PDFDocument.load(f.buffer);
        const copied = await merged.copyPages(src, src.getPageIndices());
        for (const page of copied) merged.addPage(page);
      }

      sendProgress(id, 95, 'Saving merged PDF...');
      const outBytes = await merged.save();
      const buf = outBytes.slice().buffer;
      workerScope.postMessage(
        {
          type: 'result',
          id,
          ok: true,
          result: { buffer: buf, totalPages: merged.getPageCount() },
        },
        [buf]
      );
      return;
    }

    if (payload.action === 'split') {
      sendProgress(id, 10, 'Parsing PDF pages...');
      const { PDFDocument } = await import('pdf-lib');
      const srcDoc = await PDFDocument.load(payload.buffer);
      const totalPages = srcDoc.getPageCount();
      const parsed = parseSplitChunks(payload.mode, payload.rangeExpr, totalPages);
      if (parsed.error || parsed.chunks.length === 0) {
        throw new Error(parsed.error || 'Could not parse split page ranges.');
      }

      const out: Array<{
        filename: string;
        buffer: ArrayBuffer;
        pageRangeLabel: string;
        pageCount: number;
      }> = [];
      const transfer: ArrayBuffer[] = [];

      for (let i = 0; i < parsed.chunks.length; i++) {
        const chunk = parsed.chunks[i];
        const pct = Math.min(95, 20 + Math.round(((i + 1) / parsed.chunks.length) * 75));
        sendProgress(id, pct, `Splitting part ${i + 1} of ${parsed.chunks.length}...`);

        const partDoc = await PDFDocument.create();
        const copied = await partDoc.copyPages(
          srcDoc,
          chunk.map((p) => p - 1)
        );
        for (const p of copied) partDoc.addPage(p);
        const bytes = await partDoc.save();
        const buf = bytes.slice().buffer;
        transfer.push(buf);
        const label =
          chunk.length === 1
            ? `page-${chunk[0]}`
            : `pages-${chunk[0]}-to-${chunk[chunk.length - 1]}`;
        out.push({
          filename: buildConvertedFileName(payload.name, 'pdf', `-${label}`),
          buffer: buf,
          pageRangeLabel:
            chunk.length === 1
              ? `Page ${chunk[0]}`
              : `${chunk.length} pages (${chunk.join(', ')})`,
          pageCount: chunk.length,
        });
      }

      workerScope.postMessage({ type: 'result', id, ok: true, result: out }, transfer);
      return;
    }

    if (payload.action === 'rotate') {
      sendProgress(id, 15, 'Loading PDF pages...');
      const { PDFDocument, degrees } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(payload.buffer);
      const pages = pdfDoc.getPages();

      for (let idx = 0; idx < pages.length; idx++) {
        const pageNum = idx + 1;
        const addDeg = normalizeRotationDegrees(payload.pageRotations[pageNum] || 0);
        if (addDeg !== 0) {
          const current = pages[idx].getRotation().angle;
          pages[idx].setRotation(degrees((current + addDeg) % 360));
        }
        if (idx % 5 === 0 || idx === pages.length - 1) {
          const pct = Math.min(90, 20 + Math.round(((idx + 1) / Math.max(1, pages.length)) * 70));
          sendProgress(id, pct, `Rotating page ${idx + 1} of ${pages.length}...`);
        }
      }

      sendProgress(id, 95, 'Saving rotated PDF...');
      const bytes = await pdfDoc.save();
      const buf = bytes.slice().buffer;
      workerScope.postMessage(
        { type: 'result', id, ok: true, result: { buffer: buf } },
        [buf]
      );
      return;
    }

    if (payload.action === 'delete') {
      sendProgress(id, 15, 'Inspecting PDF pages...');
      const { PDFDocument } = await import('pdf-lib');
      const srcDoc = await PDFDocument.load(payload.buffer);
      const totalPages = srcDoc.getPageCount();
      const { kept, error } = computeRemainingPagesAfterDelete(
        totalPages,
        payload.pagesToDelete
      );
      if (error) throw new Error(error);

      sendProgress(id, 55, `Copying ${kept.length} kept pages...`);
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(
        srcDoc,
        kept.map((p) => p - 1)
      );
      for (const page of copied) outDoc.addPage(page);

      sendProgress(id, 90, 'Saving trimmed PDF...');
      const bytes = await outDoc.save();
      const buf = bytes.slice().buffer;
      workerScope.postMessage(
        {
          type: 'result',
          id,
          ok: true,
          result: { buffer: buf, keptPages: kept.length },
        },
        [buf]
      );
      return;
    }

    if (payload.action === 'buildPdfToWord') {
      sendProgress(id, 72, 'Loading Word document builder...');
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
      if (payload.includePageHeadings) {
        children.push(
          new Paragraph({
            text: payload.filename.replace(/\.pdf$/i, ''),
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

      const totalPages = Math.max(1, payload.pages.length);
      for (let pIdx = 0; pIdx < payload.pages.length; pIdx++) {
        const page = payload.pages[pIdx];
        const pct = Math.min(92, 75 + Math.round(((pIdx + 1) / totalPages) * 17));
        sendProgress(id, pct, `Formatting Word page ${pIdx + 1} of ${totalPages}...`);

        if (payload.includePageHeadings) {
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

      sendProgress(id, 95, 'Packaging Word (.docx) archive...');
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
      const blob = await Packer.toBlob(doc);
      const buf = await blob.arrayBuffer();
      workerScope.postMessage(
        { type: 'result', id, ok: true, result: { buffer: buf } },
        [buf]
      );
      return;
    }

    if (payload.action === 'wordDocxToPdf') {
      sendProgress(id, 15, 'Reading Word (.docx) content...');
      const mammoth = await import('mammoth');
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

      const htmlResult = await mammoth.convertToHtml({ arrayBuffer: payload.buffer });
      const rawResult = await mammoth.extractRawText({ arrayBuffer: payload.buffer });
      sendProgress(id, 50, 'Laying out PDF pages...');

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

      const pageWidth = payload.pageSize === 'a4' ? 595.28 : 612;
      const pageHeight = payload.pageSize === 'a4' ? 841.89 : 792;
      const margin = payload.marginPt;
      const maxLineWidth = pageWidth - margin * 2;

      let page = pdfDoc.addPage([pageWidth, pageHeight]);
      let cursorY = pageHeight - margin;

      const ensureSpace = (needed: number) => {
        if (cursorY - needed < margin) {
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          cursorY = pageHeight - margin;
        }
      };

      const totalBlocks = Math.max(1, blocks.length);
      for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
        const block = blocks[bIdx];
        if (bIdx % 25 === 0) {
          const pct = Math.min(92, 55 + Math.round(((bIdx + 1) / totalBlocks) * 35));
          sendProgress(id, pct, 'Rendering PDF text blocks...');
        }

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

      sendProgress(id, 95, 'Saving PDF document...');
      const bytes = await pdfDoc.save();
      const buf = bytes.slice().buffer;
      workerScope.postMessage(
        {
          type: 'result',
          id,
          ok: true,
          result: {
            buffer: buf,
            previewText: (rawResult.value || '').trim(),
            pageCount: pdfDoc.getPageCount(),
          },
        },
        [buf]
      );
      return;
    }

    if (payload.action === 'imagesToPdf') {
      sendProgress(id, 15, 'Loading PDF builder...');
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const total = Math.max(1, payload.images.length);

      for (let i = 0; i < payload.images.length; i++) {
        const img = payload.images[i];
        const pct = Math.min(90, 20 + Math.round(((i + 1) / total) * 70));
        sendProgress(id, pct, `Embedding image ${i + 1} of ${total}...`);
        const rawBytes = new Uint8Array(img.buffer);
        const embeddedImage =
          img.mime === 'jpeg'
            ? await pdfDoc.embedJpg(rawBytes)
            : await pdfDoc.embedPng(rawBytes);
        const imgW = img.width || embeddedImage.width;
        const imgH = img.height || embeddedImage.height;

        const rect = computePdfImagePlacement(
          imgW,
          imgH,
          payload.pageSize,
          payload.orientation,
          payload.margin
        );

        const page = pdfDoc.addPage([rect.pageWidth, rect.pageHeight]);
        page.drawImage(embeddedImage, {
          x: rect.drawX,
          y: rect.drawY,
          width: rect.drawWidth,
          height: rect.drawHeight,
        });
      }

      sendProgress(id, 95, 'Finalizing PDF...');
      const bytes = await pdfDoc.save();
      const buf = bytes.slice().buffer;
      workerScope.postMessage(
        { type: 'result', id, ok: true, result: { buffer: buf } },
        [buf]
      );
      return;
    }

    if (payload.action === 'imagesToWord') {
      sendProgress(id, 72, 'Loading Word document builder...');
      const { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } = await import('docx');
      const children: any[] = [
        new Paragraph({
          text: 'Converted Document',
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 200 },
        }),
      ];

      const total = Math.max(1, payload.entries.length);
      for (let i = 0; i < payload.entries.length; i++) {
        const entry = payload.entries[i];
        sendProgress(
          id,
          Math.min(92, 75 + Math.round(((i + 1) / total) * 17)),
          `Packaging page ${i + 1} of ${total}...`
        );

        children.push(
          new Paragraph({
            text: `${i + 1}. ${entry.name}`,
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 240, after: 120 },
          })
        );

        if ((payload.mode === 'both' || payload.mode === 'images-only') && entry.pngBuffer) {
          const width = entry.width || 600;
          const height = entry.height || 400;
          const maxDocWidthPx = 560;
          const scale = width > maxDocWidthPx ? maxDocWidthPx / width : 1;
          const drawW = Math.max(40, Math.round(width * scale));
          const drawH = Math.max(40, Math.round(height * scale));

          children.push(
            new Paragraph({
              children: [
                new ImageRun({
                  type: 'png',
                  data: new Uint8Array(entry.pngBuffer),
                  transformation: { width: drawW, height: drawH },
                }),
              ],
              spacing: { after: 160 },
            })
          );
        }

        if (payload.mode === 'both' || payload.mode === 'text-only') {
          const lines = (entry.ocrText || '').split(/\r?\n/);
          const hasContent = lines.some((l) => l.trim().length > 0);
          if (!hasContent) {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({
                    text: '[No readable text detected in this image.]',
                    italics: true,
                  }),
                ],
                spacing: { after: 120 },
              })
            );
          } else {
            for (const line of lines) {
              children.push(
                new Paragraph({
                  children: [new TextRun(line)],
                  spacing: { after: 80 },
                })
              );
            }
          }
        }
      }

      sendProgress(id, 95, 'Finalizing .docx archive...');
      const doc = new Document({ sections: [{ children }] });
      const blob = await Packer.toBlob(doc);
      const buf = await blob.arrayBuffer();
      workerScope.postMessage(
        { type: 'result', id, ok: true, result: { buffer: buf } },
        [buf]
      );
      return;
    }

    if (payload.action === 'compressPdf') {
      const { compressPdfBuffer } = await import('../utils/pdfCompress');
      const result = await compressPdfBuffer(
        payload.buffer,
        payload.quality,
        (pct, label) => sendProgress(id, pct, label)
      );
      const outBuf = result.bytes.slice().buffer;
      workerScope.postMessage(
        {
          type: 'result',
          id,
          ok: true,
          result: {
            buffer: outBuf,
            originalBytes: result.originalBytes,
            compressedBytes: result.compressedBytes,
            savingsBytes: result.savingsBytes,
            savingsPercent: result.savingsPercent,
            imagesInspected: result.imagesInspected,
            imagesReencoded: result.imagesReencoded,
            cannotCompressFurther: result.cannotCompressFurther,
            reason: result.reason,
          },
        },
        [outBuf]
      );
      return;
    }

    throw new Error('Unknown PDF worker action.');
  } catch (err: any) {
    workerScope.postMessage({
      type: 'result',
      id,
      ok: false,
      error: err?.message || 'PDF processing failed in Web Worker.',
    });
  }
};
