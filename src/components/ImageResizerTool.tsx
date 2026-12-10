import React, { useEffect, useState } from 'react';
import { Scaling, Loader2, Download, Lock, Unlock } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  calculateAspectHeight,
  calculateAspectWidth,
  calculatePercentageDimensions,
  downloadBlob,
  downloadFilesAsZip,
  ImageOutputFormat,
  loadImageElementFromFile,
  PASSPORT_RESIZE_PRESETS,
  processImageViaCanvas,
  SOCIAL_RESIZE_PRESETS,
} from '../utils/imageTools';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';
import { prefetchJszip } from '../utils/prefetch';
import { ToolProgressBar } from './ToolProgressBar';

function loadResizerContent(pagePath: string) {
  if (pagePath === '/passport-size-photo-resizer') {
    return import('../content/preset-pages').then((m) => m.passportPhotoResizerContent);
  }
  return import('../content/image-tools-edit').then((m) => m.imageResizerContent);
}

export interface ImageResizerToolProps {
  pagePath?: string;
  presetMode?: 'default' | 'passport';
}

interface ResizedResultItem {
  id: string;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  blob: Blob;
  format: ImageOutputFormat;
}

export const ImageResizerTool: React.FC<ImageResizerToolProps> = ({
  pagePath = '/image-resizer',
  presetMode = 'default',
}) => {
  const pageConfig = getPageConfig(pagePath) || getPageConfig('/image-resizer')!;
  const isPassport = presetMode === 'passport';
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [origDims, setOrigDims] = useState<{ width: number; height: number } | null>(null);
  const [targetWidth, setTargetWidth] = useState(isPassport ? 600 : 1200);
  const [targetHeight, setTargetHeight] = useState(isPassport ? 600 : 630);
  const [lockAspect, setLockAspect] = useState(!isPassport);
  const [resizeMode, setResizeMode] = useState<'exact' | 'percent'>('exact');
  const [scalePercent, setScalePercent] = useState(50);
  const [allowUpscale, setAllowUpscale] = useState(false);
  const [outputFormat, setOutputFormat] = useState<ImageOutputFormat>('jpeg');
  const [qualityPct, setQualityPct] = useState(90);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [results, setResults] = useState<ResizedResultItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFiles([]);
    setResults([]);
    setErrorMsg(null);
    setResizeMode('exact');
    if (isPassport) {
      setTargetWidth(600);
      setTargetHeight(600);
      setLockAspect(false);
    } else {
      setTargetWidth(1200);
      setTargetHeight(630);
      setLockAspect(true);
    }
  }, [pagePath, isPassport]);

  useEffect(() => {
    let cancelled = false;
    if (files.length === 0) {
      setOrigDims(null);
      return;
    }
    loadImageElementFromFile(files[0].file)
      .then((info) => {
        if (!cancelled) {
          setOrigDims({ width: info.width, height: info.height });
          if (!isPassport) {
            setTargetWidth(info.width);
            setTargetHeight(info.height);
          }
        }
        info.revoke();
      })
      .catch(() => {
        if (!cancelled) setOrigDims(null);
      });
    return () => {
      cancelled = true;
    };
  }, [files[0]?.id, isPassport]);

  const handleWidthChange = (nextW: number) => {
    const cleanW = Math.max(1, Math.min(8000, Math.round(nextW) || 1));
    setTargetWidth(cleanW);
    if (lockAspect && origDims) {
      setTargetHeight(calculateAspectHeight(origDims.width, origDims.height, cleanW));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const cleanH = Math.max(1, Math.min(8000, Math.round(nextH) || 1));
    setTargetHeight(cleanH);
    if (lockAspect && origDims) {
      setTargetWidth(calculateAspectWidth(origDims.width, origDims.height, cleanH));
    }
  };

  const handleResize = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setResults([]);
    setProgressPct(0);
    setProgressLabel(`Resizing ${files.length} ${files.length === 1 ? 'image' : 'images'}...`);
    setIsProcessing(true);

    try {
      const processed: ResizedResultItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const entry = files[i];
        let w = targetWidth;
        let h = targetHeight;

        if (resizeMode === 'percent') {
          const info = await loadImageElementFromFile(entry.file);
          info.revoke();
          const scaled = calculatePercentageDimensions(
            info.width,
            info.height,
            scalePercent,
            allowUpscale
          );
          w = scaled.width;
          h = scaled.height;
        }

        const out = await processImageViaCanvas(entry.file, {
          targetWidth: w,
          targetHeight: h,
          format: outputFormat,
          quality: qualityPct / 100,
          allowUpscale,
          onProgress: (p) => {
            const overall = Math.round(((i + p / 100) / Math.max(1, files.length)) * 100);
            setProgressPct(overall);
            setProgressLabel(`Resizing ${i + 1} of ${files.length}: ${entry.name}`);
          },
        });

        processed.push({
          id: entry.id,
          filename: buildConvertedFileName(entry.name, outputFormat, `-${out.width}x${out.height}`),
          width: out.width,
          height: out.height,
          bytes: out.blob.size,
          blob: out.blob,
          format: outputFormat,
        });
      }

      setResults(processed);
      trackToolUsed('image-resizer', `${resizeMode}:${outputFormat}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to resize one or more selected images.';
      setErrorMsg(msg);
      trackErrorShown('image-resizer', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    if (results.length === 0) return;
    if (results.length === 1) {
      downloadBlob(results[0].blob, results[0].filename);
    } else {
      await downloadFilesAsZip(
        results.map((r) => ({ filename: r.filename, blob: r.blob })),
        'resized-images.zip'
      );
    }
  };

  return (
    <ToolLayout
      toolSlug={pagePath.replace(/^\//, '') || 'image-resizer'}
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => loadResizerContent(pagePath)}
      resultsTitle={`Resized Images (${results.length})`}
      onDownload={results.length > 0 ? handleDownloadAll : undefined}
      downloadButtonLabel={results.length > 1 ? `Download All (${results.length} ZIP)` : 'Download Image'}
      results={
        results.length > 0 ? (
          <div className="divide-y divide-border rounded-xl border border-border overflow-hidden bg-surface">
            {results.map((item) => (
              <div
                key={item.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs sm:text-sm font-bold text-text truncate">{item.filename}</p>
                  <p className="text-xs text-text-muted">
                    {item.width}&times;{item.height} px &bull; {formatFileSize(item.bytes)} &bull;{' '}
                    {item.format.toUpperCase()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(item.blob, item.filename)}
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
            Upload PNG, JPEG, or WebP files, pick exact dimensions or a social preset above, and click{' '}
            <strong className="text-text">Resize Images</strong>.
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

        {origDims && (
          <p className="text-xs font-semibold text-text-muted">
            First image original dimensions:{' '}
            <strong className="text-text">
              {origDims.width} &times; {origDims.height} px
            </strong>
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setResizeMode('exact')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
              resizeMode === 'exact'
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-2 text-text border-border hover:bg-border'
            }`}
          >
            Exact Pixels / Presets
          </button>
          <button
            type="button"
            onClick={() => setResizeMode('percent')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
              resizeMode === 'percent'
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-2 text-text border-border hover:bg-border'
            }`}
          >
            Scale by Percentage (%)
          </button>
        </div>

        {resizeMode === 'exact' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label
                  htmlFor="resize-width"
                  className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
                >
                  Width (px)
                </label>
                <input
                  id="resize-width"
                  type="number"
                  min={1}
                  max={8000}
                  value={targetWidth}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="sm:col-span-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  aria-pressed={lockAspect}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    lockAspect
                      ? 'bg-blue-50 dark:bg-blue-950/40 text-primary border-blue-200 dark:border-blue-800'
                      : 'bg-surface-2 text-text-muted border-border'
                  }`}
                >
                  {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  <span>{lockAspect ? 'Locked' : 'Free'}</span>
                </button>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="resize-height"
                  className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
                >
                  Height (px)
                </label>
                <input
                  id="resize-height"
                  type="number"
                  min={1}
                  max={8000}
                  value={targetHeight}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                {isPassport ? 'Official Passport Size Presets (US, UK, Pakistan, India)' : 'Social & Web Dimension Presets'}
              </p>
              <div className="flex flex-wrap gap-2">
                {(isPassport ? PASSPORT_RESIZE_PRESETS : SOCIAL_RESIZE_PRESETS).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setLockAspect(false);
                      setTargetWidth(preset.width);
                      setTargetHeight(preset.height);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      targetWidth === preset.width && targetHeight === preset.height
                        ? 'bg-primary text-white border-primary'
                        : 'border-border bg-surface-2 hover:border-primary text-text'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-text">
              <label htmlFor="resize-percent-slider">Scale Factor</label>
              <span className="text-primary">{scalePercent}%</span>
            </div>
            <input
              id="resize-percent-slider"
              type="range"
              min={10}
              max={200}
              step={5}
              value={scalePercent}
              onChange={(e) => setScalePercent(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {[25, 50, 75, 100, 150].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setScalePercent(pct)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    scalePercent === pct
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-2 text-text border-border'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label
              htmlFor="resize-format"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Output Format
            </label>
            <select
              id="resize-format"
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value as ImageOutputFormat)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="jpeg">JPEG (.jpg)</option>
              <option value="png">PNG (.png)</option>
              <option value="webp">WebP (.webp)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-text mb-1.5">
              <label htmlFor="resize-quality">Export Quality</label>
              <span className="text-primary">{qualityPct}%</span>
            </div>
            <input
              id="resize-quality"
              type="range"
              min={20}
              max={100}
              step={5}
              value={qualityPct}
              disabled={outputFormat === 'png'}
              onChange={(e) => setQualityPct(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer disabled:opacity-40"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-text cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allowUpscale}
            onChange={(e) => setAllowUpscale(e.target.checked)}
            disabled={isProcessing}
            className="w-4 h-4 rounded border-input-border accent-primary cursor-pointer"
          />
          <span>Allow upscaling past original dimensions (otherwise clamped to original max size)</span>
        </label>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleResize}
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
              <span>Resizing...</span>
            </>
          ) : (
            <>
              <Scaling className="w-4 h-4" />
              <span>Resize {files.length > 0 ? `${files.length} ` : ''}Images</span>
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
