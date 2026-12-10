import React, { Suspense, useState } from 'react';
import {
  FileSpreadsheet,
  Loader2,
  Plus,
  Trash2,
  Download,
  Columns3,
  Sparkles,
} from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { ValidatedFileEntry } from '../utils/fileValidation';
import { downloadBlob } from '../utils/imageTools';
import {
  exportTablesToXlsxBlob,
  normalizeExtractedTable,
  tableRowsToCsv,
} from '../utils/excelTools';
import { prefetchXlsx } from '../utils/prefetch';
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
    reader.onerror = () => reject(new Error('Could not read uploaded image.'));
    reader.readAsDataURL(blob);
  });
}
function replaceExt(name: string, ext: 'xlsx' | 'csv'): string {
  const base = (name || 'extracted-table').replace(/\.[^/.]+$/, '') || 'extracted-table';
  return `${base}.${ext}`;
}

export const ImageToExcelTool: React.FC = () => {
  const pageConfig = getPageConfig('/image-to-excel')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [hint, setHint] = useState('');
  const [sheetName, setSheetName] = useState('Extracted Table');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
  } | null>(null);

  const handleExtract = async (turnstileToken?: string) => {
    if (files.length === 0 || isProcessing) return;
    const entry = files[0];
    setErrorMsg(null);
    setTurnstileState(null);
    setIsProcessing(true);
    setProgressPct(20);
    setProgressLabel('Uploading table image securely to Gemini Vision...');

    try {
      const imageBase64 = await blobToBase64(entry.file);
      const mimeType: 'image/png' | 'image/jpeg' | 'image/webp' =
        entry.detectedType === 'jpeg'
          ? 'image/jpeg'
          : entry.detectedType === 'webp'
            ? 'image/webp'
            : 'image/png';

      const data = await streamSsePost(
        '/api/image-to-excel',
        {
          imageBase64,
          mimeType,
          hint: hint.trim(),
        },
        {
          turnstileToken,
          onStatus: (msg) => {
            setProgressPct(55);
            setProgressLabel(msg);
          },
          onChunk: () => {
            setProgressPct(82);
          },
        }
      );

      const normalized = normalizeExtractedTable({
        sheetName: data?.sheetName || 'Extracted Table',
        headers: data?.headers,
        rows: data?.rows,
      });

      setSheetName(normalized.sheetName);
      setHeaders(normalized.headers);
      setRows(normalized.rows);
      setNotes(String(data?.notes || ''));
      setProgressPct(100);
      trackToolUsed('image-to-excel', `${normalized.rows.length}rows`);
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({ siteKey: err.siteKey, message: err.message });
      } else {
        const msg = err?.message || 'Unable to extract spreadsheet rows from that image.';
        setErrorMsg(msg);
        trackErrorShown('image-to-excel', msg);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const updateHeader = (colIdx: number, val: string) => {
    setHeaders((prev) => prev.map((h, i) => (i === colIdx ? val : h)));
  };

  const updateCell = (rowIdx: number, colIdx: number, val: string) => {
    setRows((prev) =>
      prev.map((row, r) => (r === rowIdx ? row.map((cell, c) => (c === colIdx ? val : cell)) : row))
    );
  };

  const handleAddRow = () => {
    const colCount = Math.max(1, headers.length);
    setRows((prev) => [...prev, new Array<string>(colCount).fill('')]);
  };

  const handleDeleteRow = (rowIdx: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== rowIdx));
  };

  const handleAddColumn = () => {
    const nextNum = headers.length + 1;
    setHeaders((prev) => [...prev, `Column ${nextNum}`]);
    setRows((prev) => prev.map((r) => [...r, '']));
  };

  const handleDownloadXlsx = async () => {
    if (headers.length === 0) return;
    const blob = await exportTablesToXlsxBlob([{ sheetName, headers, rows }]);
    const filename = files.length > 0 ? replaceExt(files[0].name, 'xlsx') : 'extracted-table.xlsx';
    downloadBlob(blob, filename);
  };

  const handleDownloadCsv = () => {
    if (headers.length === 0) return;
    const csv = tableRowsToCsv(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const filename = files.length > 0 ? replaceExt(files[0].name, 'csv') : 'extracted-table.csv';
    downloadBlob(blob, filename);
  };

  const hasGrid = headers.length > 0;

  return (
    <ToolLayout
      toolSlug="image-to-excel"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="ai-server"
      seoContentLoader={() => import('../content/image-tools-extra').then((m) => m.imageToExcelContent)}
      resultsTitle="Editable Spreadsheet Grid"
      onDownload={hasGrid ? handleDownloadXlsx : undefined}
      downloadButtonLabel="Download .xlsx"
      results={
        hasGrid ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-bold text-text-muted">Sheet Name:</label>
                <input
                  type="text"
                  maxLength={31}
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-input-border bg-input-bg text-input-text text-xs font-bold"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Row</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddColumn}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
                >
                  <Columns3 className="w-3.5 h-3.5" />
                  <span>Add Column</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .csv</span>
                </button>
              </div>
            </div>

            {notes && (
              <p className="text-xs text-text-muted bg-surface-2 border border-border rounded-lg px-3 py-2">
                {notes}
              </p>
            )}

            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-surface-2 border-b border-border">
                  <tr>
                    <th className="w-9 px-2 py-2 text-center text-[11px] font-bold text-text-muted border-r border-border">
                      #
                    </th>
                    {headers.map((header, colIdx) => (
                      <th key={colIdx} className="p-1.5 border-r border-border min-w-[130px]">
                        <input
                          type="text"
                          value={header}
                          onChange={(e) => updateHeader(colIdx, e.target.value)}
                          aria-label={`Column ${colIdx + 1} header`}
                          className="w-full px-2 py-1 rounded border border-transparent hover:border-border focus:border-primary bg-transparent font-extrabold text-text focus:outline-none"
                        />
                      </th>
                    ))}
                    <th className="w-10 px-2 py-2 text-center text-[11px] font-bold text-text-muted">
                      Del
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIdx) => (
                    <tr key={rowIdx} className="border-b border-border last:border-b-0">
                      <td className="px-2 py-1.5 text-center font-mono text-[11px] text-text-muted border-r border-border bg-surface-2/40">
                        {rowIdx + 1}
                      </td>
                      {headers.map((_, colIdx) => (
                        <td key={colIdx} className="p-1 border-r border-border">
                          <input
                            type="text"
                            value={row[colIdx] ?? ''}
                            onChange={(e) => updateCell(rowIdx, colIdx, e.target.value)}
                            aria-label={`Row ${rowIdx + 1} Column ${colIdx + 1}`}
                            className="w-full px-2 py-1 rounded border border-transparent hover:border-border focus:border-primary bg-transparent text-text focus:outline-none"
                          />
                        </td>
                      ))}
                      <td className="px-1.5 py-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(rowIdx)}
                          aria-label={`Remove row ${rowIdx + 1}`}
                          className="p-1 rounded text-text-muted hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload a table photo, receipt, bank statement, or spreadsheet screenshot and click{' '}
            <strong className="text-text">Extract Table from Image</strong> to edit and export to Excel.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['png', 'jpeg', 'webp']}
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setHeaders([]);
            setRows([]);
            setNotes('');
            setErrorMsg(null);
            setTurnstileState(null);
          }}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop a table screenshot or photo here, paste with Ctrl+V, or click to upload"
        />

        <div>
          <label htmlFor="i2x-hint" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
            Optional Context Hint (Improves Column Alignment)
          </label>
          <input
            id="i2x-hint"
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="e.g., Invoice line items with SKU, Qty, Unit Price, Total"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={() => handleExtract()}
          onMouseEnter={() => prefetchXlsx()}
          onFocus={() => prefetchXlsx()}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Extracting Table Rows...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Extract Table from Image</span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel || 'Analyzing image table...'} />
        )}

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(tok) => handleExtract(tok)}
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
