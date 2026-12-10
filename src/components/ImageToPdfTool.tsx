import React, { useState } from 'react';
import { Files, Loader2, ArrowUp, ArrowDown } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  buildImagesToPdf,
  downloadBlob,
  PdfMarginOption,
  PdfOrientationOption,
  PdfPageSizeOption,
} from '../utils/imageTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchPdfLib } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

export interface ImageToPdfToolProps {
  pagePath?: '/image-to-pdf' | '/jpg-to-pdf' | '/png-to-pdf';
  allowedSourceTypes?: Array<'png' | 'jpeg' | 'webp'>;
}

export const ImageToPdfTool: React.FC<ImageToPdfToolProps> = ({
  pagePath = '/image-to-pdf',
  allowedSourceTypes = ['png', 'jpeg', 'webp'],
}) => {
  const pageConfig = getPageConfig(pagePath)!;
  const toolSlug = pagePath.replace(/^\//, '');
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [pageSize, setPageSize] = useState<PdfPageSizeOption>('a4');
  const [orientation, setOrientation] = useState<PdfOrientationOption>('auto');
  const [margin, setMargin] = useState<PdfMarginOption>('small');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfFilename, setPdfFilename] = useState('images-combined.pdf');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const moveFile = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= files.length) return;
    const copy = [...files];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setFiles(copy);
    setPdfBlob(null);
  };

  const handleBuildPdf = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setPdfBlob(null);
    setProgressPct(0);
    setProgressLabel('Preparing images...');
    setIsProcessing(true);

    try {
      const pdfBytes = await buildImagesToPdf(
        files.map((f) => f.file),
        { pageSize, orientation, margin },
        (pct, label) => {
          setProgressPct(pct);
          if (label) setProgressLabel(label);
        }
      );
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
      const name =
        files.length === 1 ? buildConvertedFileName(files[0].name, 'pdf') : 'images-combined.pdf';
      setPdfBlob(blob);
      setPdfFilename(name);
      trackToolUsed(toolSlug, `${pageSize}:${files.length}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to generate PDF document from the uploaded images.';
      setErrorMsg(msg);
      trackErrorShown(toolSlug, msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const loadSeoContent = () => {
    if (pagePath === '/jpg-to-pdf' || pagePath === '/png-to-pdf') {
      return import('../content/pdf-tools-extra').then((m) =>
        pagePath === '/jpg-to-pdf' ? m.jpgToPdfContent : m.pngToPdfContent
      );
    }
    return import('../content/image-tools-ocr-gen').then((m) => m.imageToPdfContent);
  };

  return (
    <ToolLayout
      toolSlug={toolSlug}
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={loadSeoContent}
      resultsTitle="Generated Multi-Page PDF"
      onDownload={pdfBlob ? () => downloadBlob(pdfBlob, pdfFilename) : undefined}
      downloadButtonLabel={`Download ${pdfFilename}`}
      results={
        pdfBlob ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
            <p className="font-extrabold">
              PDF ready: {pdfFilename} ({formatFileSize(pdfBlob.size)})
            </p>
            <p>
              Contains {files.length} {files.length === 1 ? 'page' : 'pages'} formatted as{' '}
              {pageSize.toUpperCase()} ({orientation} orientation, {margin} margin). Click Download
              above to save it cleanly to your device.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Add images above, reorder pages if needed, and click{' '}
            <strong className="text-text">Build Multi-Page PDF</strong>.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={allowedSourceTypes}
          files={files}
          onFilesChange={(next) => {
            setFiles(next);
            setPdfBlob(null);
          }}
          multiple
          maxFiles={20}
          disabled={isProcessing}
          title={
            pagePath === '/jpg-to-pdf'
              ? 'Drop up to 20 JPG/JPEG images here, paste with Ctrl+V, or click to select'
              : pagePath === '/png-to-pdf'
                ? 'Drop up to 20 PNG images here, paste with Ctrl+V, or click to select'
                : 'Drop up to 20 images here, paste with Ctrl+V, or click to select'
          }
        />

        {files.length > 1 && (
          <div className="rounded-xl border border-border bg-surface-2 p-3.5 space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
              PDF Page Order ({files.length} pages)
            </p>
            <ul className="space-y-1.5">
              {files.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface border border-border text-xs"
                >
                  <span className="font-bold text-text truncate">
                    Page {idx + 1}: {item.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveFile(idx, -1)}
                      aria-label={`Move ${item.name} up`}
                      className="p-1.5 rounded border border-border bg-surface-2 hover:bg-border disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === files.length - 1}
                      onClick={() => moveFile(idx, 1)}
                      aria-label={`Move ${item.name} down`}
                      className="p-1.5 rounded border border-border bg-surface-2 hover:bg-border disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <label
              htmlFor="i2p-size"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Page Size
            </label>
            <select
              id="i2p-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as PdfPageSizeOption)}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="a4">A4 (595 &times; 842 pt)</option>
              <option value="letter">US Letter (612 &times; 792 pt)</option>
              <option value="fit">Fit Page to Image Dimensions</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="i2p-orient"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Orientation
            </label>
            <select
              id="i2p-orient"
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as PdfOrientationOption)}
              disabled={isProcessing || pageSize === 'fit'}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            >
              <option value="auto">Auto (Match Image Aspect)</option>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="i2p-margin"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Page Margin
            </label>
            <select
              id="i2p-margin"
              value={margin}
              onChange={(e) => setMargin(e.target.value as PdfMarginOption)}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="none">No Margin (Full Bleed)</option>
              <option value="small">Small Margin (0.25 in)</option>
              <option value="medium">Medium Margin (0.5 in)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleBuildPdf}
          onMouseEnter={() => prefetchPdfLib()}
          onFocus={() => prefetchPdfLib()}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Building PDF...</span>
            </>
          ) : (
            <>
              <Files className="w-4 h-4" />
              <span>Build Multi-Page PDF ({files.length})</span>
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
