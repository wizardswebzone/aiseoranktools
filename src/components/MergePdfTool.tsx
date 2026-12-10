import React, { useEffect, useState } from 'react';
import { Layers, Loader2, ArrowUp, ArrowDown } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { downloadBlob } from '../utils/imageTools';
import { inspectPdfPageCount, mergePdfFiles } from '../utils/pdfTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchPdfLib } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

export const MergePdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/merge-pdf')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [pageCounts, setPageCounts] = useState<Record<string, number>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const [mergedPages, setMergedPages] = useState(0);
  const [outputFilename, setOutputFilename] = useState('merged-document.pdf');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const inspectNewFiles = async () => {
      const missing = files.filter((f) => pageCounts[f.id] === undefined);
      if (missing.length === 0) return;

      const updates: Record<string, number> = {};
      for (const entry of missing) {
        try {
          updates[entry.id] = await inspectPdfPageCount(entry.file);
        } catch {
          updates[entry.id] = 0;
        }
      }
      if (!cancelled) {
        setPageCounts((prev) => ({ ...prev, ...updates }));
      }
    };
    void inspectNewFiles();
    return () => {
      cancelled = true;
    };
  }, [files, pageCounts]);

  const moveFile = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= files.length) return;
    const copy = [...files];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setFiles(copy);
    setMergedBlob(null);
  };

  const totalEstimatedPages = files.reduce((sum, f) => sum + (pageCounts[f.id] || 0), 0);

  const handleMerge = async () => {
    if (files.length < 2 || isProcessing) return;
    setErrorMsg(null);
    setMergedBlob(null);
    setProgressPct(0);
    setProgressLabel(`Preparing ${files.length} PDFs...`);
    setIsProcessing(true);

    try {
      const res = await mergePdfFiles(
        files.map((f) => f.file),
        (pct, label) => {
          setProgressPct(pct);
          if (label) setProgressLabel(label);
        }
      );
      const blob = new Blob([res.bytes as unknown as BlobPart], { type: 'application/pdf' });
      const baseFirst = files[0].name.replace(/\.pdf$/i, '');
      const name = `${baseFirst}-merged.pdf`;

      setMergedBlob(blob);
      setMergedPages(res.totalPages);
      setOutputFilename(name);
      trackToolUsed('merge-pdf', `${files.length}files:${res.totalPages}pages`);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Unable to merge the selected PDF files. Make sure none are encrypted or corrupted.';
      setErrorMsg(msg);
      trackErrorShown('merge-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="merge-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() =>
        import('../content/pdf-tools-organize').then((m) => m.mergePdfContent)
      }
      resultsTitle="Merged PDF Document"
      onDownload={mergedBlob ? () => downloadBlob(mergedBlob, outputFilename) : undefined}
      downloadButtonLabel={`Download ${outputFilename}`}
      results={
        mergedBlob ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
            <p className="font-extrabold">
              Merged PDF ready: {outputFilename} ({formatFileSize(mergedBlob.size)})
            </p>
            <p>
              Combined {files.length} PDF files into {mergedPages} total pages while preserving
              vector graphics and searchable text.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Add 2 or more PDF files above, arrange their merge order, and click{' '}
            <strong className="text-text">Merge PDFs</strong>.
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
            setMergedBlob(null);
            setErrorMsg(null);
          }}
          multiple
          maxFiles={20}
          disabled={isProcessing}
          title="Drop 2 to 20 PDF files here, paste with Ctrl+V, or click to select"
        />

        {files.length > 0 && (
          <div className="rounded-xl border border-border bg-surface-2 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
                Merge Sequence ({files.length} {files.length === 1 ? 'file' : 'files'}
                {totalEstimatedPages > 0 ? ` • ${totalEstimatedPages} total pages` : ''})
              </p>
              {files.length === 1 && (
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Add at least 1 more PDF to merge
                </span>
              )}
            </div>

            <ul className="space-y-1.5">
              {files.map((item, idx) => {
                const pages = pageCounts[item.id];
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface border border-border text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-extrabold text-primary shrink-0">#{idx + 1}</span>
                      <span className="font-bold text-text truncate">{item.name}</span>
                      {pages !== undefined && pages > 0 && (
                        <span className="text-[11px] font-semibold text-text-muted shrink-0">
                          ({pages} {pages === 1 ? 'page' : 'pages'})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0 || isProcessing}
                        onClick={() => moveFile(idx, -1)}
                        aria-label={`Move ${item.name} up`}
                        className="p-1.5 rounded border border-border bg-surface-2 hover:bg-border disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === files.length - 1 || isProcessing}
                        onClick={() => moveFile(idx, 1)}
                        aria-label={`Move ${item.name} down`}
                        className="p-1.5 rounded border border-border bg-surface-2 hover:bg-border disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <button
          type="button"
          disabled={files.length < 2 || isProcessing}
          onClick={handleMerge}
          onMouseEnter={() => prefetchPdfLib()}
          onFocus={() => prefetchPdfLib()}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Merging {files.length} PDFs...</span>
            </>
          ) : (
            <>
              <Layers className="w-4 h-4" />
              <span>Merge {files.length > 1 ? `${files.length} PDFs` : 'PDFs'}</span>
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
