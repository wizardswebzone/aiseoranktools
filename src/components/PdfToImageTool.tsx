import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImageDown, Loader2, Download, Archive } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { downloadBlob, downloadFilesAsZip } from '../utils/imageTools';
import {
  inspectPdfPageCount,
  parsePageSelection,
  renderPdfPagesToImages,
} from '../utils/pdfTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchJszip, prefetchPdfJs } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

interface RenderedPageImage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
}

export interface PdfToImageToolProps {
  pagePath?: '/pdf-to-image' | '/pdf-to-jpg' | '/pdf-to-png';
  presetFormat?: 'png' | 'jpeg';
}

export const PdfToImageTool: React.FC<PdfToImageToolProps> = ({
  pagePath = '/pdf-to-image',
  presetFormat = 'png',
}) => {
  const pageConfig = getPageConfig(pagePath)!;
  const toolSlug = pagePath.replace(/^\//, '');
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [format, setFormat] = useState<'png' | 'jpeg'>(presetFormat);
  const [scale, setScale] = useState<number>(pagePath === '/pdf-to-image' ? 1.5 : 150 / 72);
  const [quality, setQuality] = useState<number>(0.9);
  const [pageRange, setPageRange] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [renderedImages, setRenderedImages] = useState<RenderedPageImage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const renderedRef = useRef<RenderedPageImage[]>([]);
  renderedRef.current = renderedImages;

  const revokeRenderedUrls = (items: RenderedPageImage[]) => {
    for (const item of items) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
  };

  useEffect(() => {
    return () => {
      revokeRenderedUrls(renderedRef.current);
    };
  }, []);

  const handleFilesChange = async (next: ValidatedFileEntry[]) => {
    revokeRenderedUrls(renderedRef.current);
    setRenderedImages([]);
    setFiles(next);
    setTotalPages(0);
    setErrorMsg(null);

    if (next.length === 0) return;
    try {
      const count = await inspectPdfPageCount(next[0].file);
      setTotalPages(count);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not inspect PDF page count.');
    }
  };

  const rangeCheck = useMemo(() => {
    if (!pageRange.trim() || totalPages <= 0) return null;
    return parsePageSelection(pageRange, totalPages);
  }, [pageRange, totalPages]);

  const handleRender = async () => {
    if (files.length === 0 || isProcessing) return;
    if (rangeCheck?.error) return;

    revokeRenderedUrls(renderedRef.current);
    setRenderedImages([]);
    setErrorMsg(null);
    setProgressPct(0);
    setProgressLabel('Initializing PDF renderer...');
    setIsProcessing(true);

    try {
      const images = await renderPdfPagesToImages(
        files[0].file,
        {
          format,
          scale,
          quality,
          pageRange: pageRange.trim() || undefined,
        },
        (current, total) => {
          setProgressPct(Math.round((current / Math.max(1, total)) * 100));
          setProgressLabel(`Rendering page ${current} of ${total}...`);
        }
      );

      setRenderedImages(images);
      trackToolUsed(toolSlug, `${format}:${scale.toFixed(2)}x:${images.length}pages`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to render PDF pages to images.';
      setErrorMsg(msg);
      trackErrorShown(toolSlug, msg);
    } finally {
      setIsProcessing(false);
      setProgressLabel('');
      setProgressPct(0);
    }
  };

  const handleDownloadAll = async () => {
    if (renderedImages.length === 0) return;
    if (renderedImages.length === 1) {
      downloadBlob(renderedImages[0].blob, renderedImages[0].filename);
      return;
    }
    await downloadFilesAsZip(
      renderedImages.map((img) => ({ filename: img.filename, blob: img.blob })),
      `pdf-pages-${format}.zip`
    );
  };

  const loadSeoContent = () => {
    if (pagePath === '/pdf-to-jpg' || pagePath === '/pdf-to-png') {
      return import('../content/pdf-tools-extra').then((m) =>
        pagePath === '/pdf-to-jpg' ? m.pdfToJpgContent : m.pdfToPngContent
      );
    }
    return import('../content/pdf-tools-convert').then((m) => m.pdfToImageContent);
  };

  return (
    <ToolLayout
      toolSlug={toolSlug}
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={loadSeoContent}
      resultsTitle={`Rendered Page Images (${renderedImages.length})`}
      onDownload={renderedImages.length > 0 ? handleDownloadAll : undefined}
      downloadButtonLabel={
        renderedImages.length > 1
          ? `Download All (${renderedImages.length} Images ZIP)`
          : 'Download Page Image'
      }
      results={
        renderedImages.length > 0 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {renderedImages.map((img) => (
                <div
                  key={img.pageNumber}
                  className="rounded-xl border border-border bg-surface-2/50 p-3 flex flex-col gap-2.5"
                >
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-surface border border-border flex items-center justify-center">
                    <img
                      src={img.previewUrl}
                      alt={`Rendered PDF page ${img.pageNumber}`}
                      width={img.width}
                      height={img.height}
                      loading="lazy"
                      decoding="async"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-text truncate">{img.filename}</p>
                      <p className="text-[11px] text-text-muted">
                        {img.width} &times; {img.height} px &bull; {formatFileSize(img.blob.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(img.blob, img.filename)}
                      aria-label={`Download ${img.filename}`}
                      className="p-2 rounded-lg border border-border bg-surface hover:bg-border text-text shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-primary" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {renderedImages.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAll}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-surface-2 border border-border hover:bg-border text-text cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5 text-primary" />
                <span>Download All {renderedImages.length} Images as ZIP</span>
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select a PDF file above, choose PNG or JPEG resolution, and click{' '}
            <strong className="text-text">Convert PDF to Images</strong>.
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
          <p className="text-xs font-bold text-text-muted">
            Detected <span className="text-text">{totalPages}</span>{' '}
            {totalPages === 1 ? 'page' : 'pages'} ready to render.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <label
              htmlFor="p2i-format"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Output Format
            </label>
            <select
              id="p2i-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="png">PNG (Lossless / Sharp Text)</option>
              <option value="jpeg">JPEG (Compact Photos / Smaller)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="p2i-scale"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Resolution (DPI Scale)
            </label>
            <select
              id="p2i-scale"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value={1}>Standard (1.0x / 72 DPI)</option>
              <option value={1.5}>Web Crisp (1.5x / 108 DPI)</option>
              <option value={150 / 72}>Print Standard (150 DPI)</option>
              <option value={300 / 72}>Ultra High-Res (300 DPI)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="p2i-range"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Page Range (Optional)
            </label>
            <input
              id="p2i-range"
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              disabled={isProcessing}
              placeholder="All pages (or e.g. 1-3, 5)"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {format === 'jpeg' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-text">
              <label htmlFor="p2i-quality">JPEG Quality</label>
              <span>{Math.round(quality * 100)}%</span>
            </div>
            <input
              id="p2i-quality"
              type="range"
              min={0.3}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              disabled={isProcessing}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        )}

        {rangeCheck?.error && (
          <p className="text-xs font-semibold text-danger">{rangeCheck.error}</p>
        )}

        <button
          type="button"
          disabled={files.length === 0 || isProcessing || Boolean(rangeCheck?.error)}
          onClick={handleRender}
          onMouseEnter={() => {
            prefetchPdfJs();
            prefetchJszip();
          }}
          onFocus={() => {
            prefetchPdfJs();
            prefetchJszip();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{progressLabel || 'Rendering PDF Pages...'}</span>
            </>
          ) : (
            <>
              <ImageDown className="w-4 h-4" />
              <span>Convert PDF to Images</span>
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
