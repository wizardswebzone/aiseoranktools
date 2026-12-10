import React, { Suspense, useState } from 'react';
import { FileSpreadsheet, Loader2, Sparkles, Download } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { ValidatedFileEntry } from '../utils/fileValidation';
import { downloadBlob } from '../utils/imageTools';
import {
  exportTablesToXlsxBlob,
  ExtractedTableData,
  extractTablesFromPdfFile,
  normalizeExtractedTable,
  tableRowsToCsv,
} from '../utils/excelTools';
import { renderPdfPagesToImages } from '../utils/pdfTools';
import { prefetchPdfJs, prefetchXlsx } from '../utils/prefetch';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Could not encode PDF page image.'));
    reader.readAsDataURL(blob);
  });
}
function replaceExt(name: string, ext: 'xlsx' | 'csv', suffix = ''): string {
  const base = (name || 'extracted-table').replace(/\.[^/.]+$/, '') || 'extracted-table';
  return `${base}${suffix}.${ext}`;
}

export const PdfToExcelTool: React.FC = () => {
  const pageConfig = getPageConfig('/pdf-to-excel')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [tables, setTables] = useState<ExtractedTableData[]>([]);
  const [hasTextLayer, setHasTextLayer] = useState<boolean>(true);
  const [usedAiFallback, setUsedAiFallback] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
  } | null>(null);

  const handleExtract = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setTables([]);
    setUsedAiFallback(false);
    setTurnstileState(null);
    setProgressPct(10);
    setProgressLabel('Inspecting PDF text coordinates...');
    setIsProcessing(true);

    try {
      const res = await extractTablesFromPdfFile(files[0].file, (pct, label) => {
        setProgressPct(pct);
        if (label) setProgressLabel(label);
      });
      setHasTextLayer(res.hasTextLayer);
      setTables(res.tables);
      trackToolUsed('pdf-to-excel', `browser:${res.tables.length}tables`);
    } catch (err: any) {
      const msg = err?.message || 'Could not inspect this PDF for tables.';
      setErrorMsg(msg);
      trackErrorShown('pdf-to-excel', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAiTableExtract = async (turnstileToken?: string) => {
    if (files.length === 0 || isAiProcessing) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsAiProcessing(true);
    setProgressPct(15);
    setProgressLabel('Rendering first PDF pages for AI table recognition...');

    try {
      const rendered = await renderPdfPagesToImages(
        files[0].file,
        { format: 'png', scale: 2, quality: 0.92, pageRange: '1-3' },
        (cur, tot) => {
          setProgressPct(Math.round((cur / Math.max(1, tot)) * 45));
          setProgressLabel(`Preparing PDF page ${cur} of ${tot}...`);
        }
      );

      const aiTables: ExtractedTableData[] = [];
      for (let i = 0; i < rendered.length; i++) {
        const pageImg = rendered[i];
        setProgressPct(50 + Math.round(((i + 1) / Math.max(1, rendered.length)) * 45));
        setProgressLabel(`Extracting table from page ${pageImg.pageNumber} with Gemini Vision...`);
        const imageBase64 = await blobToBase64(pageImg.blob);
        const data = await streamSsePost(
          '/api/pdf-table-ai',
          {
            imageBase64,
            mimeType: 'image/png',
            hint: `PDF page ${pageImg.pageNumber} from ${files[0].name}`,
          },
          { turnstileToken }
        );
        if (Array.isArray(data?.headers) && Array.isArray(data?.rows) && data.rows.length > 0) {
          aiTables.push(
            normalizeExtractedTable({
              sheetName: `Page ${pageImg.pageNumber}`,
              headers: data.headers,
              rows: data.rows,
              pageNumber: pageImg.pageNumber,
            })
          );
        }
      }

      if (aiTables.length === 0) {
        setErrorMsg('No structured rows were detected in the scanned pages.');
      } else {
        setTables(aiTables);
        setUsedAiFallback(true);
        trackToolUsed('pdf-to-excel', `ai:${aiTables.length}tables`);
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({ siteKey: err.siteKey, message: err.message });
      } else {
        const msg = err?.message || 'AI table extraction failed right now.';
        setErrorMsg(msg);
        trackErrorShown('pdf-to-excel', msg);
      }
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleDownloadXlsx = async () => {
    if (tables.length === 0 || files.length === 0) return;
    const blob = await exportTablesToXlsxBlob(tables);
    downloadBlob(blob, replaceExt(files[0].name, 'xlsx'));
  };

  const handleDownloadCsv = (tbl: ExtractedTableData) => {
    if (files.length === 0) return;
    const csv = tableRowsToCsv(tbl.headers, tbl.rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    downloadBlob(
      blob,
      replaceExt(files[0].name, 'csv', `-${tbl.sheetName.toLowerCase().replace(/\s+/g, '-')}`)
    );
  };

  return (
    <ToolLayout
      toolSlug="pdf-to-excel"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode={usedAiFallback ? 'ai-server' : 'browser'}
      seoContentLoader={() => import('../content/pdf-tools-extra').then((m) => m.pdfToExcelContent)}
      resultsTitle={`Extracted Tables (${tables.length})`}
      onDownload={tables.length > 0 ? handleDownloadXlsx : undefined}
      downloadButtonLabel="Download .xlsx Workbook"
      results={
        tables.length > 0 ? (
          <div className="space-y-5">
            {tables.map((tbl, tIdx) => (
              <div key={tIdx} className="rounded-xl border border-border bg-surface-2/40 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs sm:text-sm font-extrabold text-text">
                    {tbl.sheetName} ({tbl.rows.length} rows &times; {tbl.headers.length} columns)
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadCsv(tbl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border bg-surface hover:bg-border text-xs font-bold text-text cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-surface-2 border-b border-border">
                      <tr>
                        {tbl.headers.map((h, hIdx) => (
                          <th key={hIdx} className="px-3 py-2 font-extrabold text-text border-r border-border last:border-r-0">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tbl.rows.slice(0, 15).map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-border last:border-b-0">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-1.5 border-r border-border last:border-r-0 text-text-muted">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {tbl.rows.length > 15 && (
                  <p className="text-[11px] text-text-muted">
                    Showing first 15 of {tbl.rows.length} rows. All rows are included in your .xlsx and .csv downloads.
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : !isProcessing && files.length > 0 && !hasTextLayer ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-3">
            <p className="font-bold">
              This PDF appears to be a scanned image without selectable text coordinates.
            </p>
            <button
              type="button"
              disabled={isAiProcessing}
              onClick={() => handleAiTableExtract()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-extrabold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Try AI Table Extraction (Scanned PDF)</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload a PDF containing tables, invoices, or price sheets, then click{' '}
            <strong className="text-text">Extract Tables to Excel</strong>.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['pdf']}
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setTables([]);
            setErrorMsg(null);
            setHasTextLayer(true);
            setTurnstileState(null);
          }}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing || isAiProcessing}
          title="Drop a PDF document here, or click to select from your device"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={files.length === 0 || isProcessing || isAiProcessing}
            onClick={handleExtract}
            onMouseEnter={() => {
              prefetchPdfJs();
              prefetchXlsx();
            }}
            onFocus={() => {
              prefetchPdfJs();
              prefetchXlsx();
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Scanning Tables...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4" />
                <span>Extract Tables to Excel</span>
              </>
            )}
          </button>

          {files.length > 0 && !isProcessing && (
            <button
              type="button"
              disabled={isAiProcessing}
              onClick={() => handleAiTableExtract()}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-border bg-surface-2 hover:bg-border text-text disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {isAiProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Running AI Table Scan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>AI Table Scan (Scanned PDFs)</span>
                </>
              )}
            </button>
          )}
        </div>

        {(isProcessing || isAiProcessing) && (
          <ToolProgressBar percent={progressPct} label={progressLabel || 'Extracting tables...'} />
        )}

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(tok) => handleAiTableExtract(tok)}
              onDismiss={() => setTurnstileState(null)}
            />
          </Suspense>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
