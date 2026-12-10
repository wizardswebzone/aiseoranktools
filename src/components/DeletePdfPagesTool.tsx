import React, { useMemo, useState } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import {
  computeRemainingPagesAfterDelete,
  deletePdfPages,
  parsePageSelection,
  RenderedPdfThumbnail,
  renderPdfThumbnails,
} from '../utils/pdfTools';
import { prefetchPdfJs, prefetchPdfLib } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

function compressPagesToRangeText(pages: number[]): string {
  if (pages.length === 0) return '';
  const sorted = [...pages].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      parts.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  parts.push(start === end ? `${start}` : `${start}-${end}`);
  return parts.join(', ');
}

export const DeletePdfPagesTool: React.FC = () => {
  const pageConfig = getPageConfig('/delete-pdf-pages')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<RenderedPdfThumbnail[]>([]);
  const [isLoadingPreviews, setIsLoadingPreviews] = useState(false);
  const [rangeText, setRangeText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputFilename, setOutputFilename] = useState('trimmed-document.pdf');
  const [keptCount, setKeptCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilesChange = async (next: ValidatedFileEntry[]) => {
    setFiles(next);
    setPageCount(0);
    setThumbnails([]);
    setRangeText('');
    setOutputBlob(null);
    setKeptCount(0);
    setErrorMsg(null);

    if (next.length === 0) return;

    setIsLoadingPreviews(true);
    try {
      const rendered = await renderPdfThumbnails(next[0].file, { maxPages: 48, scale: 0.4 });
      setPageCount(rendered.pageCount);
      setThumbnails(rendered.thumbnails);
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Could not inspect PDF pages. Ensure the document is not password-locked.'
      );
    } finally {
      setIsLoadingPreviews(false);
    }
  };

  const parsedSelection = useMemo(() => {
    if (pageCount <= 0) return { pages: [] as number[] };
    return parsePageSelection(rangeText, pageCount);
  }, [rangeText, pageCount]);

  const remainingCheck = useMemo(() => {
    if (pageCount <= 0) return { kept: [] as number[] };
    return computeRemainingPagesAfterDelete(pageCount, parsedSelection.pages);
  }, [pageCount, parsedSelection.pages]);

  const selectedSet = useMemo(() => new Set(parsedSelection.pages), [parsedSelection.pages]);

  const togglePageSelection = (pageNumber: number) => {
    setOutputBlob(null);
    const nextSet = new Set(parsedSelection.pages);
    if (nextSet.has(pageNumber)) {
      nextSet.delete(pageNumber);
    } else {
      nextSet.add(pageNumber);
    }
    setRangeText(compressPagesToRangeText(Array.from(nextSet)));
  };

  const handleDeletePages = async () => {
    if (
      files.length === 0 ||
      isProcessing ||
      parsedSelection.pages.length === 0 ||
      parsedSelection.error ||
      remainingCheck.error
    ) {
      return;
    }

    setErrorMsg(null);
    setOutputBlob(null);
    setIsProcessing(true);
    setProgressPct(15);

    try {
      const res = await deletePdfPages(files[0].file, parsedSelection.pages, (pct) => setProgressPct(pct));
      setProgressPct(100);
      const blob = new Blob([res.bytes as unknown as BlobPart], { type: 'application/pdf' });
      const name = buildConvertedFileName(files[0].name, 'pdf', '-trimmed');
      setOutputBlob(blob);
      setOutputFilename(name);
      setKeptCount(res.keptPages);
      trackToolUsed('delete-pdf-pages', `removed:${parsedSelection.pages.length}/${pageCount}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to remove the selected pages from this PDF.';
      setErrorMsg(msg);
      trackErrorShown('delete-pdf-pages', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="delete-pdf-pages"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/pdf-tools-organize').then((m) => m.deletePdfPagesContent)}
      resultsTitle="Cleaned PDF Document"
      onDownload={outputBlob ? () => downloadBlob(outputBlob, outputFilename) : undefined}
      downloadButtonLabel={`Download ${outputFilename}`}
      results={
        outputBlob ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
            <p className="font-extrabold">
              Trimmed PDF ready: {outputFilename} ({formatFileSize(outputBlob.size)})
            </p>
            <p>
              Removed {parsedSelection.pages.length}{' '}
              {parsedSelection.pages.length === 1 ? 'page' : 'pages'} and kept {keptCount}{' '}
              {keptCount === 1 ? 'page' : 'pages'}.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Click pages below or type page numbers to delete, then click{' '}
            <strong className="text-text">Remove Selected Pages</strong>.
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
          disabled={isProcessing || isLoadingPreviews}
          title="Drop a PDF file here, paste with Ctrl+V, or click to select"
        />

        {isLoadingPreviews && (
          <div className="flex items-center gap-2 text-xs font-semibold text-text-muted py-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span>Loading page previews...</span>
          </div>
        )}

        {pageCount > 0 && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="delete-pages-input"
                  className="block text-xs font-bold text-text uppercase tracking-wider"
                >
                  Pages to Remove (e.g. 2, 4-6)
                </label>
                {parsedSelection.pages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRangeText('');
                      setOutputBlob(null);
                    }}
                    className="text-xs font-bold text-primary hover:underline cursor-pointer"
                  >
                    Clear Selection
                  </button>
                )}
              </div>

              <input
                id="delete-pages-input"
                type="text"
                value={rangeText}
                onChange={(e) => {
                  setRangeText(e.target.value);
                  setOutputBlob(null);
                }}
                disabled={isProcessing}
                placeholder={`Enter page numbers from 1 to ${pageCount}, or click thumbnails below`}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
              />

              {parsedSelection.error ? (
                <p className="text-xs font-semibold text-danger">{parsedSelection.error}</p>
              ) : remainingCheck.error ? (
                <p className="text-xs font-semibold text-danger">{remainingCheck.error}</p>
              ) : (
                <p className="text-xs text-text-muted">
                  Deleting <strong>{parsedSelection.pages.length}</strong> of{' '}
                  <strong>{pageCount}</strong> pages &bull;{' '}
                  <strong>{remainingCheck.kept.length}</strong>{' '}
                  {remainingCheck.kept.length === 1 ? 'page' : 'pages'} will remain
                </p>
              )}
            </div>

            {thumbnails.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {thumbnails.map((thumb) => {
                  const marked = selectedSet.has(thumb.pageNumber);
                  return (
                    <button
                      key={thumb.pageNumber}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => togglePageSelection(thumb.pageNumber)}
                      aria-pressed={marked}
                      className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                        marked
                          ? 'border-red-500 bg-red-50/70 dark:bg-red-950/40 ring-1 ring-red-500/40'
                          : 'border-border bg-surface-2/50 hover:border-primary'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                        <span className="text-text">Page {thumb.pageNumber}</span>
                        <span
                          className={
                            marked
                              ? 'px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px]'
                              : 'text-text-muted'
                          }
                        >
                          {marked ? 'Delete' : 'Keep'}
                        </span>
                      </div>
                      <div className="h-32 flex items-center justify-center overflow-hidden rounded-lg bg-surface border border-border p-1">
                        <img
                          src={thumb.dataUrl}
                          alt={`PDF Page ${thumb.pageNumber}`}
                          width={thumb.width}
                          height={thumb.height}
                          loading="lazy"
                          decoding="async"
                          className={`max-h-full max-w-full object-contain ${
                            marked ? 'opacity-45 grayscale' : ''
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={
            files.length === 0 ||
            isProcessing ||
            parsedSelection.pages.length === 0 ||
            Boolean(parsedSelection.error) ||
            Boolean(remainingCheck.error)
          }
          onClick={handleDeletePages}
          onMouseEnter={() => {
            prefetchPdfLib();
            prefetchPdfJs();
          }}
          onFocus={() => {
            prefetchPdfLib();
            prefetchPdfJs();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Removing Pages...</span>
            </>
          ) : (
            <>
              <Trash2 className="w-4 h-4" />
              <span>Remove Selected Pages</span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label="Removing selected PDF pages in worker..." />
        )}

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
