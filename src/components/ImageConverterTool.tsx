import React, { useEffect, useState } from 'react';
import { RefreshCw, Loader2, Download } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, SupportedFileType, ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  downloadBlob,
  downloadFilesAsZip,
  ImageOutputFormat,
  processImageViaCanvas,
} from '../utils/imageTools';
import { prefetchJszip } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

function loadImageConverterContent(pagePath: string) {
  return import('../content/image-tools-edit').then((m) => {
    switch (pagePath) {
      case '/jpg-to-png':
        return m.jpgToPngContent;
      case '/png-to-jpg':
        return m.pngToJpgContent;
      case '/png-to-webp':
        return m.pngToWebpContent;
      case '/webp-to-jpg':
        return m.webpToJpgContent;
      default:
        return m.imageConverterContent;
    }
  });
}

export interface ImageConverterToolProps {
  pagePath?: string;
  defaultTargetFormat?: ImageOutputFormat;
  allowedSourceTypes?: SupportedFileType[];
}

interface ConvertedFileItem {
  id: string;
  originalName: string;
  outputName: string;
  originalBytes: number;
  convertedBytes: number;
  width: number;
  height: number;
  blob: Blob;
  format: ImageOutputFormat;
}

export const ImageConverterTool: React.FC<ImageConverterToolProps> = ({
  pagePath = '/image-converter',
  defaultTargetFormat = 'webp',
  allowedSourceTypes = ['png', 'jpeg', 'webp'],
}) => {
  const pageConfig = getPageConfig(pagePath) || getPageConfig('/image-converter')!;

  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [targetFormat, setTargetFormat] = useState<ImageOutputFormat>(defaultTargetFormat);
  const [qualityPct, setQualityPct] = useState(90);
  const [bgFillColor, setBgFillColor] = useState('#FFFFFF');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [results, setResults] = useState<ConvertedFileItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTargetFormat(defaultTargetFormat);
    setFiles([]);
    setResults([]);
    setErrorMsg(null);
  }, [pagePath, defaultTargetFormat]);

  const handleConvert = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setResults([]);
    setIsProcessing(true);
    setProgressPct(5);

    try {
      const processed: ConvertedFileItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const entry = files[i];
        const out = await processImageViaCanvas(entry.file, {
          format: targetFormat,
          quality: qualityPct / 100,
          backgroundColor: targetFormat === 'jpeg' ? bgFillColor : undefined,
        });

        processed.push({
          id: entry.id,
          originalName: entry.name,
          outputName: buildConvertedFileName(entry.name, targetFormat),
          originalBytes: entry.size,
          convertedBytes: out.blob.size,
          width: out.width,
          height: out.height,
          blob: out.blob,
          format: targetFormat,
        });
        setProgressPct(Math.round(((i + 1) / files.length) * 100));
      }

      setResults(processed);
      trackToolUsed(pagePath.replace(/^\//, ''), targetFormat);
    } catch (err: any) {
      const msg = err?.message || 'Unable to convert selected image files.';
      setErrorMsg(msg);
      trackErrorShown(pagePath.replace(/^\//, ''), msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    if (results.length === 0) return;
    if (results.length === 1) {
      downloadBlob(results[0].blob, results[0].outputName);
    } else {
      await downloadFilesAsZip(
        results.map((r) => ({ filename: r.outputName, blob: r.blob })),
        `converted-${targetFormat}-images.zip`
      );
    }
  };

  return (
    <ToolLayout
      toolSlug={pagePath.replace(/^\//, '')}
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => loadImageConverterContent(pagePath)}
      resultsTitle={`Converted Files (${results.length})`}
      onDownload={results.length > 0 ? handleDownloadAll : undefined}
      downloadButtonLabel={
        results.length > 1
          ? `Download All (${results.length} ZIP)`
          : `Download .${targetFormat === 'jpeg' ? 'jpg' : targetFormat}`
      }
      results={
        results.length > 0 ? (
          <div className="divide-y divide-border rounded-xl border border-border overflow-hidden bg-surface">
            {results.map((item) => (
              <div
                key={item.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-text truncate">{item.outputName}</p>
                  <p className="text-xs text-text-muted">
                    {formatFileSize(item.originalBytes)} &rarr;{' '}
                    <strong className="text-text">{formatFileSize(item.convertedBytes)}</strong> &bull;{' '}
                    {item.width}&times;{item.height}px &bull; {item.format.toUpperCase()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(item.blob, item.outputName)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select up to 20 images above and click{' '}
            <strong className="text-text">Convert to {targetFormat.toUpperCase()}</strong>.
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
            if (next.length === 0) setResults([]);
          }}
          multiple
          maxFiles={20}
          disabled={isProcessing}
          title="Drop up to 20 images here, paste with Ctrl+V, or click to select"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <label
              htmlFor="convert-target-format"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Convert Into Format
            </label>
            <select
              id="convert-target-format"
              value={targetFormat}
              onChange={(e) => setTargetFormat(e.target.value as ImageOutputFormat)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="webp">WebP (.webp)</option>
              <option value="png">PNG (.png)</option>
              <option value="jpeg">JPEG (.jpg)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-text mb-1.5">
              <label htmlFor="convert-quality">Output Quality</label>
              <span className="text-primary">{qualityPct}%</span>
            </div>
            <input
              id="convert-quality"
              type="range"
              min={20}
              max={100}
              step={5}
              value={qualityPct}
              disabled={targetFormat === 'png'}
              onChange={(e) => setQualityPct(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer disabled:opacity-40"
            />
          </div>

          <div>
            <label
              htmlFor="convert-bg-fill"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Transparency Fill (JPEG)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="convert-bg-fill"
                type="color"
                value={bgFillColor}
                disabled={targetFormat !== 'jpeg'}
                onChange={(e) => setBgFillColor(e.target.value)}
                className="h-[44px] w-14 rounded-lg border border-input-border bg-input-bg p-1 cursor-pointer disabled:opacity-40"
              />
              <span className="text-xs font-mono text-text-muted">
                {targetFormat === 'jpeg' ? bgFillColor : 'Alpha preserved'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleConvert}
          onMouseEnter={() => {
            if (files.length > 1) prefetchJszip();
          }}
          onFocus={() => {
            if (files.length > 1) prefetchJszip();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Converting...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>
                Convert {files.length > 0 ? `${files.length} ` : ''}to {targetFormat.toUpperCase()}
              </span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={`Converting images to ${targetFormat.toUpperCase()}...`} />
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
