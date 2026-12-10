import React, { useState } from 'react';
import { FileSpreadsheet, Loader2, CheckSquare, Square } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import {
  convertSheetsToPdf,
  ParsedWorkbookSheet,
  parseSpreadsheetFile,
} from '../utils/excelTools';
import { prefetchPdfLib, prefetchXlsx } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const ExcelToPdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/excel-to-pdf')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [sheets, setSheets] = useState<ParsedWorkbookSheet[]>([]);
  const [selectedSheets, setSelectedSheets] = useState<Set<string>>(new Set());
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [showGridlines, setShowGridlines] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfFilename, setPdfFilename] = useState('workbook.pdf');
  const [pageCount, setPageCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilesChange = async (next: ValidatedFileEntry[]) => {
    setFiles(next);
    setSheets([]);
    setSelectedSheets(new Set());
    setPdfBlob(null);
    setErrorMsg(null);
    if (next.length === 0) return;

    try {
      const parsed = await parseSpreadsheetFile(next[0].file);
      if (parsed.length === 0) {
        setErrorMsg('No non-empty worksheet cells were found in that spreadsheet.');
        return;
      }
      setSheets(parsed);
      setSelectedSheets(new Set(parsed.map((s) => s.name)));
      const maxCols = Math.max(...parsed.map((s) => s.rows[0]?.length || 1));
      setOrientation(maxCols >= 6 ? 'landscape' : 'portrait');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to read workbook sheets.');
    }
  };

  const toggleSheet = (name: string) => {
    setSelectedSheets((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        if (next.size > 1) next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
    setPdfBlob(null);
  };

  const handleConvert = async () => {
    if (sheets.length === 0 || isProcessing) return;
    const chosen = sheets.filter((s) => selectedSheets.has(s.name));
    if (chosen.length === 0) return;

    setErrorMsg(null);
    setPdfBlob(null);
    setProgressPct(10);
    setProgressLabel('Converting spreadsheet tables to PDF...');
    setIsProcessing(true);

    try {
      const out = await convertSheetsToPdf(
        chosen,
        { pageSize, orientation, showGridlines },
        (pct, label) => {
          setProgressPct(pct);
          if (label) setProgressLabel(label);
        }
      );
      const blob = new Blob([out.bytes as unknown as BlobPart], { type: 'application/pdf' });
      const name = buildConvertedFileName(files[0].name, 'pdf');
      setPdfBlob(blob);
      setPdfFilename(name);
      setPageCount(out.pageCount);
      trackToolUsed('excel-to-pdf', `${chosen.length}sheets:${orientation}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to convert spreadsheet into PDF.';
      setErrorMsg(msg);
      trackErrorShown('excel-to-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const previewSheet = sheets.find((s) => selectedSheets.has(s.name)) || sheets[0];

  return (
    <ToolLayout
      toolSlug="excel-to-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/pdf-tools-extra').then((m) => m.excelToPdfContent)}
      resultsTitle="Converted Spreadsheet PDF"
      onDownload={pdfBlob ? () => downloadBlob(pdfBlob, pdfFilename) : undefined}
      downloadButtonLabel={`Download ${pdfFilename}`}
      results={
        pdfBlob ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
            <p className="font-extrabold">
              PDF ready: {pdfFilename} ({formatFileSize(pdfBlob.size)})
            </p>
            <p>
              Exported {selectedSheets.size} worksheet{selectedSheets.size === 1 ? '' : 's'} across{' '}
              {pageCount} {pageCount === 1 ? 'page' : 'pages'} ({pageSize.toUpperCase()}, {orientation}
              ). Click Download above to save your PDF.
            </p>
          </div>
        ) : previewSheet ? (
          <div className="space-y-2">
            <p className="text-xs font-bold text-text-muted">
              Worksheet Preview: <span className="text-text">{previewSheet.name}</span> (first 6 rows)
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left border-collapse text-xs">
                <tbody>
                  {previewSheet.rows.slice(0, 6).map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        rIdx === 0
                          ? 'bg-surface-2 font-bold text-text border-b border-border'
                          : 'border-b border-border last:border-b-0'
                      }
                    >
                      {row.slice(0, 10).map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 border-r border-border last:border-r-0 truncate max-w-[180px]">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload an <strong className="text-text">.xlsx</strong>, <strong className="text-text">.xls</strong>, or{' '}
            <strong className="text-text">.csv</strong> file above to preview worksheets and convert to PDF.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['xlsx', 'xls', 'csv']}
          files={files}
          onFilesChange={handleFilesChange}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop an .xlsx, .xls, or .csv spreadsheet here, or click to select"
        />

        {sheets.length > 0 && (
          <div className="rounded-xl border border-border bg-surface-2 p-3.5 space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
              Worksheets to Export ({selectedSheets.size} of {sheets.length} selected)
            </p>
            <div className="flex flex-wrap gap-2">
              {sheets.map((s) => {
                const checked = selectedSheets.has(s.name);
                return (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => toggleSheet(s.name)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      checked
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-surface text-text-muted'
                    }`}
                  >
                    {checked ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                    <span>{s.name}</span>
                    <span className="text-[10px] opacity-75">({s.rows.length} rows)</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="e2p-size" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Page Size
            </label>
            <select
              id="e2p-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter')}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
            </select>
          </div>

          <div>
            <label htmlFor="e2p-orient" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Orientation
            </label>
            <select
              id="e2p-orient"
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="landscape">Landscape (Best for Wide Tables)</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-border bg-surface-2 flex items-center gap-2 text-sm font-semibold text-text cursor-pointer">
              <input
                type="checkbox"
                checked={showGridlines}
                onChange={(e) => setShowGridlines(e.target.checked)}
                className="accent-primary w-4 h-4"
              />
              <span>Draw Table Gridlines</span>
            </label>
          </div>
        </div>

        <button
          type="button"
          disabled={sheets.length === 0 || isProcessing}
          onClick={handleConvert}
          onMouseEnter={() => {
            prefetchXlsx();
            prefetchPdfLib();
          }}
          onFocus={() => {
            prefetchXlsx();
            prefetchPdfLib();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Building PDF...</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="w-4 h-4" />
              <span>Convert Excel to PDF</span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel || 'Formatting sheets...'} />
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
