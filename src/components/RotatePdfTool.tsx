import React, { useState } from 'react';
import { RotateCw, RotateCcw, Loader2, RefreshCw } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import {
  normalizeRotationDegrees,
  RenderedPdfThumbnail,
  renderPdfThumbnails,
  rotatePdfPages,
} from '../utils/pdfTools';
import { prefetchPdfJs, prefetchPdfLib } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const RotatePdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/rotate-pdf')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<RenderedPdfThumbnail[]>([]);
  const [isLoadingPreviews, setIsLoadingPreviews] = useState(false);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [rotatedBlob, setRotatedBlob] = useState<Blob | null>(null);
  const [outputFilename, setOutputFilename] = useState('rotated-document.pdf');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilesChange = async (next: ValidatedFileEntry[]) => {
    setFiles(next);
    setPageCount(0);
    setThumbnails([]);
    setRotations({});
    setRotatedBlob(null);
    setErrorMsg(null);

    if (next.length === 0) return;

    setIsLoadingPreviews(true);
    try {
      const rendered = await renderPdfThumbnails(next[0].file, { maxPages: 48, scale: 0.4 });
      setPageCount(rendered.pageCount);
      setThumbnails(rendered.thumbnails);
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Could not render PDF page previews. Ensure the file is not encrypted.'
      );
    } finally {
      setIsLoadingPreviews(false);
    }
  };

  const rotateAll = (delta: number) => {
    if (pageCount <= 0) return;
    setRotatedBlob(null);
    setRotations((prev) => {
      const next: Record<number, number> = {};
      for (let p = 1; p <= pageCount; p++) {
        next[p] = normalizeRotationDegrees((prev[p] || 0) + delta);
      }
      return next;
    });
  };

  const rotateSinglePage = (pageNum: number, delta: number) => {
    setRotatedBlob(null);
    setRotations((prev) => ({
      ...prev,
      [pageNum]: normalizeRotationDegrees((prev[pageNum] || 0) + delta),
    }));
  };

  const resetAllRotations = () => {
    setRotatedBlob(null);
    setRotations({});
  };

  const modifiedPagesCount = Object.values(rotations).filter(
    (deg) => normalizeRotationDegrees(deg) !== 0
  ).length;

  const handleApplyRotations = async () => {
    if (files.length === 0 || isProcessing || modifiedPagesCount === 0) return;
    setErrorMsg(null);
    setRotatedBlob(null);
    setIsProcessing(true);
    setProgressPct(15);

    try {
      const bytes = await rotatePdfPages(files[0].file, rotations, (pct) => setProgressPct(pct));
      setProgressPct(100);
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      const name = buildConvertedFileName(files[0].name, 'pdf', '-rotated');
      setRotatedBlob(blob);
      setOutputFilename(name);
      trackToolUsed('rotate-pdf', `${modifiedPagesCount}/${pageCount}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to apply PDF page rotations.';
      setErrorMsg(msg);
      trackErrorShown('rotate-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="rotate-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/pdf-tools-organize').then((m) => m.rotatePdfContent)}
      resultsTitle="Rotated PDF Document"
      onDownload={rotatedBlob ? () => downloadBlob(rotatedBlob, outputFilename) : undefined}
      downloadButtonLabel={`Download ${outputFilename}`}
      results={
        rotatedBlob ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
            <p className="font-extrabold">
              Rotated PDF ready: {outputFilename} ({formatFileSize(rotatedBlob.size)})
            </p>
            <p>
              Permanently rotated {modifiedPagesCount} {modifiedPagesCount === 1 ? 'page' : 'pages'}{' '}
              out of {pageCount}. Click Download above to save.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Rotate individual pages or click a bulk rotate button above, then click{' '}
            <strong className="text-text">Apply Rotation &amp; Save PDF</strong>.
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
            <span>Rendering PDF page thumbnails in your browser...</span>
          </div>
        )}

        {pageCount > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-border bg-surface-2">
              <span className="text-xs font-extrabold text-text">
                {pageCount} {pageCount === 1 ? 'Page' : 'Pages'} ({modifiedPagesCount} modified)
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => rotateAll(-90)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-border text-text cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-primary" />
                  <span>All Left 90°</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => rotateAll(90)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-border text-text cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5 text-primary" />
                  <span>All Right 90°</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => rotateAll(180)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-border text-text cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-primary" />
                  <span>All 180°</span>
                </button>
                <button
                  type="button"
                  disabled={isProcessing || modifiedPagesCount === 0}
                  onClick={resetAllRotations}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-border text-text-muted hover:text-text disabled:opacity-40 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>

            {pageCount > thumbnails.length && thumbnails.length > 0 && (
              <p className="text-xs text-text-muted">
                Showing visual thumbnails for the first {thumbnails.length} pages; bulk rotate buttons
                still apply to all {pageCount} pages.
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {thumbnails.map((thumb) => {
                const deg = normalizeRotationDegrees(rotations[thumb.pageNumber] || 0);
                return (
                  <div
                    key={thumb.pageNumber}
                    className={`rounded-xl border p-2.5 bg-surface-2/50 flex flex-col justify-between gap-2 ${
                      deg !== 0 ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-text">Page {thumb.pageNumber}</span>
                      <span
                        className={
                          deg !== 0 ? 'text-primary font-extrabold' : 'text-text-muted'
                        }
                      >
                        {deg === 0 ? '0°' : `+${deg}°`}
                      </span>
                    </div>

                    <div className="h-36 flex items-center justify-center overflow-hidden rounded-lg bg-surface border border-border p-1">
                      <img
                        src={thumb.dataUrl}
                        alt={`Page ${thumb.pageNumber} preview`}
                        width={thumb.width}
                        height={thumb.height}
                        loading="lazy"
                        decoding="async"
                        style={{ transform: `rotate(${deg}deg)` }}
                        className="max-h-full max-w-full object-contain transition-transform duration-200"
                      />
                    </div>

                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => rotateSinglePage(thumb.pageNumber, -90)}
                        aria-label={`Rotate page ${thumb.pageNumber} left 90 degrees`}
                        className="flex-1 inline-flex items-center justify-center py-1.5 rounded-lg border border-border bg-surface hover:bg-border text-text cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => rotateSinglePage(thumb.pageNumber, 90)}
                        aria-label={`Rotate page ${thumb.pageNumber} right 90 degrees`}
                        className="flex-1 inline-flex items-center justify-center py-1.5 rounded-lg border border-border bg-surface hover:bg-border text-text cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={files.length === 0 || isProcessing || modifiedPagesCount === 0}
          onClick={handleApplyRotations}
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
              <span>Saving Rotated PDF...</span>
            </>
          ) : (
            <>
              <RotateCw className="w-4 h-4" />
              <span>Apply Rotation &amp; Save PDF</span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label="Rotating PDF pages in worker..." />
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
