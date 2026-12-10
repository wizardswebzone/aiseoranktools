import React, { useEffect, useState } from 'react';
import { Minimize2, Loader2, Download, Archive, ArrowDownRight } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  compressImageBrowser,
  computeSavingsPercent,
  downloadBlob,
  downloadFilesAsZip,
  ImageOutputFormat,
} from '../utils/imageTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchImageCompression, prefetchJszip } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

function loadCompressorContent(pagePath: string) {
  if (
    pagePath === '/compress-image-to-20kb' ||
    pagePath === '/compress-image-to-50kb' ||
    pagePath === '/compress-image-to-100kb'
  ) {
    return import('../content/preset-pages').then((m) => {
      if (pagePath === '/compress-image-to-20kb') return m.compressImage20kbContent;
      if (pagePath === '/compress-image-to-50kb') return m.compressImage50kbContent;
      return m.compressImage100kbContent;
    });
  }
  return import('../content/image-tools-edit').then((m) => m.imageCompressorContent);
}

export interface ImageCompressorToolProps {
  pagePath?: string;
  targetSizeKb?: number;
}

interface CompressedItem {
  id: string;
  originalName: string;
  outputName: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPercent: number;
  width: number;
  height: number;
  blob: Blob;
  format: ImageOutputFormat;
}

export const ImageCompressorTool: React.FC<ImageCompressorToolProps> = ({
  pagePath = '/image-compressor',
  targetSizeKb,
}) => {
  const pageConfig = getPageConfig(pagePath) || getPageConfig('/image-compressor')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [qualityPct, setQualityPct] = useState(targetSizeKb ? (targetSizeKb <= 20 ? 55 : targetSizeKb <= 50 ? 65 : 75) : 80);
  const [maxDimension, setMaxDimension] = useState<number>(
    targetSizeKb ? (targetSizeKb <= 20 ? 800 : targetSizeKb <= 50 ? 1280 : 1920) : 0
  );
  const [outputFormat, setOutputFormat] = useState<ImageOutputFormat | 'original'>(
    targetSizeKb ? 'jpeg' : 'original'
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [results, setResults] = useState<CompressedItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFiles([]);
    setResults([]);
    setErrorMsg(null);
    if (targetSizeKb) {
      setQualityPct(targetSizeKb <= 20 ? 55 : targetSizeKb <= 50 ? 65 : 75);
      setMaxDimension(targetSizeKb <= 20 ? 800 : targetSizeKb <= 50 ? 1280 : 1920);
      setOutputFormat('jpeg');
    } else {
      setQualityPct(80);
      setMaxDimension(0);
      setOutputFormat('original');
    }
  }, [pagePath, targetSizeKb]);

  const handleCompress = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setResults([]);
    setProgressPct(0);
    setProgressLabel(`Preparing ${files.length} ${files.length === 1 ? 'image' : 'images'}...`);
    setIsProcessing(true);

    try {
      const processed: CompressedItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const entry = files[i];
        const out = await compressImageBrowser(entry.file, {
          quality: qualityPct / 100,
          maxWidthOrHeight: maxDimension > 0 ? maxDimension : undefined,
          targetMaxBytes: targetSizeKb ? targetSizeKb * 1024 : undefined,
          outputFormat,
          onProgress: (p) => {
            const overall = Math.round(((i + p / 100) / Math.max(1, files.length)) * 100);
            setProgressPct(overall);
            setProgressLabel(`Compressing ${i + 1} of ${files.length}: ${entry.name}`);
          },
        });

        const outputName = buildConvertedFileName(entry.name, out.format, '-compressed');
        processed.push({
          id: entry.id,
          originalName: entry.name,
          outputName,
          originalBytes: entry.size,
          compressedBytes: out.blob.size,
          savingsPercent: computeSavingsPercent(entry.size, out.blob.size),
          width: out.width,
          height: out.height,
          blob: out.blob,
          format: out.format,
        });
      }
      setResults(processed);
      trackToolUsed('image-compressor', `${outputFormat}@${qualityPct}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to compress one or more images in this browser.';
      setErrorMsg(msg);
      trackErrorShown('image-compressor', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const totalOrig = results.reduce((sum, r) => sum + r.originalBytes, 0);
  const totalComp = results.reduce((sum, r) => sum + r.compressedBytes, 0);
  const totalSavings = computeSavingsPercent(totalOrig, totalComp);

  const handleDownloadAll = async () => {
    if (results.length === 0) return;
    if (results.length === 1) {
      downloadBlob(results[0].blob, results[0].outputName);
    } else {
      await downloadFilesAsZip(
        results.map((r) => ({ filename: r.outputName, blob: r.blob })),
        'compressed-images.zip'
      );
    }
  };

  return (
    <ToolLayout
      toolSlug={pagePath.replace(/^\//, '') || 'image-compressor'}
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => loadCompressorContent(pagePath)}
      resultsTitle="Compression Results"
      onDownload={results.length > 0 ? handleDownloadAll : undefined}
      downloadButtonLabel={results.length > 1 ? `Download All (${results.length} ZIP)` : 'Download Image'}
      results={
        results.length > 0 ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Original Total</p>
                <p className="text-lg font-black text-text mt-0.5">{formatFileSize(totalOrig)}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Compressed Total</p>
                <p className="text-lg font-black text-primary mt-0.5">{formatFileSize(totalComp)}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Net Size Reduction</p>
                <p className="text-lg font-black text-success mt-0.5 flex items-center gap-1">
                  <ArrowDownRight className="w-4 h-4" />
                  <span>{totalSavings > 0 ? `${totalSavings}% saved` : 'Minimal / lossy cap'}</span>
                </p>
              </div>
            </div>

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
                      <strong className="text-text">{formatFileSize(item.compressedBytes)}</strong>{' '}
                      ({item.savingsPercent > 0 ? `-${item.savingsPercent}%` : `+${Math.abs(item.savingsPercent)}%`}) &bull;{' '}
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
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select up to 20 PNG, JPEG, or WebP images above and click{' '}
            <strong className="text-text">Compress Images</strong>. Single files download directly;
            multiple files bundle into a single <Archive className="w-3.5 h-3.5 inline mx-0.5" /> ZIP archive.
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
            if (next.length === 0) setResults([]);
          }}
          multiple
          maxFiles={20}
          disabled={isProcessing}
          title="Drop up to 20 images here, paste with Ctrl+V, or click to select"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <div className="flex justify-between text-xs font-bold text-text mb-1.5">
              <label htmlFor="comp-quality">Compression Quality</label>
              <span className="text-primary">{qualityPct}%</span>
            </div>
            <input
              id="comp-quality"
              type="range"
              min={20}
              max={95}
              step={5}
              value={qualityPct}
              onChange={(e) => setQualityPct(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div>
            <label
              htmlFor="comp-max-dim"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Max Width / Height Limit
            </label>
            <select
              id="comp-max-dim"
              value={maxDimension}
              onChange={(e) => setMaxDimension(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value={0}>Keep Original Dimensions</option>
              <option value={2560}>Cap at 2560 px</option>
              <option value={1920}>Cap at 1920 px (Full HD)</option>
              <option value={1280}>Cap at 1280 px (Blog / Hero)</option>
              <option value={800}>Cap at 800 px (Inline Thumb)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="comp-format"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Output Format
            </label>
            <select
              id="comp-format"
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value as ImageOutputFormat | 'original')}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="original">Keep Original Format</option>
              <option value="webp">Convert to WebP (Smallest)</option>
              <option value="jpeg">Convert to JPEG</option>
              <option value="png">Keep / Encode PNG</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleCompress}
          onMouseEnter={() => {
            prefetchImageCompression();
            if (files.length > 1) prefetchJszip();
          }}
          onFocus={() => {
            prefetchImageCompression();
            if (files.length > 1) prefetchJszip();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Compressing {files.length} {files.length === 1 ? 'image' : 'images'}...</span>
            </>
          ) : (
            <>
              <Minimize2 className="w-4 h-4" />
              <span>Compress {files.length > 0 ? `${files.length} ` : ''}Images</span>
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
