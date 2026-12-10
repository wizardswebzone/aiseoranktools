import React, { useMemo, useState } from 'react';
import { Scissors, Loader2, Download, Archive } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { downloadBlob, downloadFilesAsZip } from '../utils/imageTools';
import { inspectPdfPageCount, parseSplitChunks, splitPdfFile } from '../utils/pdfTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchJszip, prefetchPdfLib } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

interface SplitChunkOutput {
  filename: string;
  blob: Blob;
  pageRangeLabel: string;
  pageCount: number;
}

export const SplitPdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/split-pdf')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [mode, setMode] = useState<'ranges' | 'every'>('ranges');
  const [rangeExpr, setRangeExpr] = useState('1-2, 3');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [outputs, setOutputs] = useState<SplitChunkOutput[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilesChange = async (next: ValidatedFileEntry[]) => {
    setFiles(next);
    setOutputs([]);
    setErrorMsg(null);
    setTotalPages(0);

    if (next.length === 0) return;
    try {
      const count = await inspectPdfPageCount(next[0].file);
      setTotalPages(count);
      if (count >= 2) {
        const mid = Math.ceil(count / 2);
        setRangeExpr(mid < count ? `1-${mid}, ${mid + 1}-${count}` : '1, 2');
      } else {
        setRangeExpr('1');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not read PDF page count.');
    }
  };

  const liveChunkCheck = useMemo(() => {
    if (totalPages <= 0) return null;
    return parseSplitChunks(mode, rangeExpr, totalPages);
  }, [mode, rangeExpr, totalPages]);

  const handleSplit = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setOutputs([]);
    setProgressPct(0);
    setProgressLabel('Splitting PDF document...');
    setIsProcessing(true);

    try {
      const rawChunks = await splitPdfFile(
        files[0].file,
        mode,
        rangeExpr,
        (pct, label) => {
          setProgressPct(pct);
          if (label) setProgressLabel(label);
        }
      );
      const nextOutputs: SplitChunkOutput[] = rawChunks.map((chunk) => ({
        filename: chunk.filename,
        blob: new Blob([chunk.bytes as unknown as BlobPart], { type: 'application/pdf' }),
        pageRangeLabel: chunk.pageRangeLabel,
        pageCount: chunk.pageCount,
      }));
      setOutputs(nextOutputs);
      trackToolUsed('split-pdf', `${mode}:${nextOutputs.length}files`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to split this PDF with the selected ranges.';
      setErrorMsg(msg);
      trackErrorShown('split-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    if (outputs.length === 0) return;
    if (outputs.length === 1) {
      downloadBlob(outputs[0].blob, outputs[0].filename);
      return;
    }
    await downloadFilesAsZip(
      outputs.map((o) => ({ filename: o.filename, blob: o.blob })),
      'split-pdf-files.zip'
    );
  };

  return (
    <ToolLayout
      toolSlug="split-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() =>
        import('../content/pdf-tools-organize').then((m) => m.splitPdfContent)
      }
      resultsTitle={`Split PDF Files (${outputs.length})`}
      onDownload={outputs.length > 0 ? handleDownloadAll : undefined}
      downloadButtonLabel={
        outputs.length > 1 ? `Download All (${outputs.length} PDFs ZIP)` : 'Download Split PDF'
      }
      results={
        outputs.length > 0 ? (
          <div className="space-y-3">
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface-2/40 overflow-hidden">
              {outputs.map((item, idx) => (
                <li
                  key={`${item.filename}-${idx}`}
                  className="p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-text truncate">
                      {item.filename}
                    </p>
                    <p className="text-[11px] text-text-muted font-medium">
                      {item.pageRangeLabel} &bull; {formatFileSize(item.blob.size)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => downloadBlob(item.blob, item.filename)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-surface border border-border hover:bg-border text-text transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    <span>Download PDF</span>
                  </button>
                </li>
              ))}
            </ul>

            {outputs.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAll}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-surface-2 border border-border hover:bg-border text-text cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5 text-primary" />
                <span>Download All {outputs.length} Split PDFs as ZIP</span>
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select a PDF file, choose range or every-page splitting, and click{' '}
            <strong className="text-text">Split PDF</strong>.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['pdf']}
          files={files}
          onFilesChange={handleFilesChange}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop a PDF file here, paste with Ctrl+V, or click to select"
        />

        {totalPages > 0 && (
          <div className="text-xs font-bold text-text-muted">
            Detected <span className="text-text">{totalPages}</span>{' '}
            {totalPages === 1 ? 'page' : 'pages'} in this PDF.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => setMode('ranges')}
            className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
              mode === 'ranges'
                ? 'border-primary bg-blue-50/60 dark:bg-blue-950/30 text-text'
                : 'border-border bg-surface-2/60 text-text-muted hover:text-text'
            }`}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider">Split by Page Ranges</p>
            <p className="text-[11px] mt-0.5">
              Separate groups by commas (for example: 1-3, 4-6, 7)
            </p>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => setMode('every')}
            className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
              mode === 'every'
                ? 'border-primary bg-blue-50/60 dark:bg-blue-950/30 text-text'
                : 'border-border bg-surface-2/60 text-text-muted hover:text-text'
            }`}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider">
              Extract Every Page Separately
            </p>
            <p className="text-[11px] mt-0.5">Create one individual PDF file per page</p>
          </button>
        </div>

        {mode === 'ranges' && (
          <div className="space-y-1.5">
            <label
              htmlFor="split-range-input"
              className="block text-xs font-bold text-text uppercase tracking-wider"
            >
              Page Groups (Comma-Separated)
            </label>
            <input
              id="split-range-input"
              type="text"
              value={rangeExpr}
              onChange={(e) => setRangeExpr(e.target.value)}
              disabled={isProcessing}
              placeholder="e.g. 1-3, 4-6, 8"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {liveChunkCheck?.error ? (
              <p className="text-xs font-semibold text-danger">{liveChunkCheck.error}</p>
            ) : liveChunkCheck && liveChunkCheck.chunks.length > 0 ? (
              <p className="text-xs text-text-muted">
                Will create <strong>{liveChunkCheck.chunks.length}</strong> PDF{' '}
                {liveChunkCheck.chunks.length === 1 ? 'file' : 'files'}.
              </p>
            ) : null}
          </div>
        )}

        <button
          type="button"
          disabled={
            files.length === 0 || isProcessing || Boolean(mode === 'ranges' && liveChunkCheck?.error)
          }
          onClick={handleSplit}
          onMouseEnter={() => {
            prefetchPdfLib();
            prefetchJszip();
          }}
          onFocus={() => {
            prefetchPdfLib();
            prefetchJszip();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Splitting PDF...</span>
            </>
          ) : (
            <>
              <Scissors className="w-4 h-4" />
              <span>Split PDF</span>
            </>
          )}
        </button>

        {isProcessing && <ToolProgressBar percent={progressPct} label={progressLabel} />}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-xs font-semibold"
          >
            {errorMsg}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
