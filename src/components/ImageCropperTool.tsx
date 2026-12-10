import React, { useEffect, useRef, useState } from 'react';
import { Crop, Loader2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { ImageOutputFormat } from '../utils/imageGeometry';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import {
  clampCropRect,
  computeAspectCropRect,
  cropImageFile,
  CropRect,
} from '../utils/imageTransform';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

const ASPECT_PRESETS: Array<{ id: string; label: string; ratio: number | null }> = [
  { id: 'free', label: 'Freeform', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
  { id: '4:3', label: '4:3 Standard', ratio: 4 / 3 },
  { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
];

export const ImageCropperTool: React.FC = () => {
  const pageConfig = getPageConfig('/crop-image')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [cropRect, setCropRect] = useState<CropRect>({ x: 0, y: 0, width: 100, height: 100 });
  const [aspectId, setAspectId] = useState<string>('free');
  const [format, setFormat] = useState<ImageOutputFormat>('png');
  const [quality, setQuality] = useState(0.92);
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputName, setOutputName] = useState('cropped.png');
  const [outputDims, setOutputDims] = useState<{ width: number; height: number } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const outUrlRef = useRef<string | null>(null);
  outUrlRef.current = outputUrl;

  useEffect(() => {
    return () => {
      if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
    };
  }, []);

  const clearOutput = () => {
    if (outUrlRef.current) URL.revokeObjectURL(outUrlRef.current);
    setOutputUrl(null);
    setOutputBlob(null);
    setOutputDims(null);
  };

  const handleFilesChange = async (next: ValidatedFileEntry[]) => {
    clearOutput();
    setFiles(next);
    setErrorMsg(null);
    setNaturalSize(null);
    if (next.length === 0) return;

    const url = next[0].previewUrl || URL.createObjectURL(next[0].file);
    try {
      const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => reject(new Error('Could not read image dimensions.'));
        img.src = url;
      });
      setNaturalSize(dims);
      const preset = ASPECT_PRESETS.find((p) => p.id === aspectId);
      setCropRect(computeAspectCropRect(dims.width, dims.height, preset?.ratio ?? null));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to inspect image.');
    }
  };

  const applyPreset = (id: string) => {
    setAspectId(id);
    if (!naturalSize) return;
    const preset = ASPECT_PRESETS.find((p) => p.id === id);
    setCropRect(computeAspectCropRect(naturalSize.width, naturalSize.height, preset?.ratio ?? null));
    clearOutput();
  };

  const updateCropField = (field: keyof CropRect, val: number) => {
    if (!naturalSize) return;
    const updated = clampCropRect({ ...cropRect, [field]: val }, naturalSize.width, naturalSize.height);
    setCropRect(updated);
    clearOutput();
  };

  const handleCrop = async () => {
    if (files.length === 0 || !naturalSize || isProcessing) return;
    clearOutput();
    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const safeRect = clampCropRect(cropRect, naturalSize.width, naturalSize.height);
      const res = await cropImageFile(files[0].file, safeRect, { format, quality });
      const url = URL.createObjectURL(res.blob);
      setOutputBlob(res.blob);
      setOutputUrl(url);
      setOutputDims({ width: res.width, height: res.height });
      setOutputName(buildConvertedFileName(files[0].name, format, '-cropped'));
      trackToolUsed('crop-image', `${res.width}x${res.height}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to crop this image.';
      setErrorMsg(msg);
      trackErrorShown('crop-image', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const pctRect = naturalSize
    ? {
        left: (cropRect.x / naturalSize.width) * 100,
        top: (cropRect.y / naturalSize.height) * 100,
        width: (cropRect.width / naturalSize.width) * 100,
        height: (cropRect.height / naturalSize.height) * 100,
      }
    : null;

  return (
    <ToolLayout
      toolSlug="crop-image"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/image-tools-extra').then((m) => m.cropImageContent)}
      resultsTitle="Cropped Image Output"
      onDownload={outputBlob ? () => downloadBlob(outputBlob, outputName) : undefined}
      downloadButtonLabel={`Download ${outputName}`}
      results={
        outputUrl && outputBlob && outputDims ? (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm font-bold text-text">
              Cropped to {outputDims.width} &times; {outputDims.height} px ({formatFileSize(outputBlob.size)})
            </p>
            <div className="rounded-xl border border-border bg-surface-2 p-4 flex items-center justify-center max-h-[380px]">
              <img
                src={outputUrl}
                alt="Cropped output preview"
                width={outputDims.width}
                height={outputDims.height}
                className="max-w-full max-h-[340px] object-contain rounded-lg"
              />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select an aspect ratio or exact pixel crop bounds above, then click{' '}
            <strong className="text-text">Crop Image</strong>.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['png', 'jpeg', 'webp']}
          files={files}
          onFilesChange={handleFilesChange}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop an image here, paste with Ctrl+V, or click to select"
        />

        {files[0]?.previewUrl && naturalSize && pctRect && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-surface-2 p-3 flex flex-col items-center">
              <div className="relative inline-block max-w-full overflow-hidden rounded-lg border border-border bg-surface">
                <img
                  src={files[0].previewUrl}
                  alt="Crop region guide"
                  className="block max-h-[340px] w-auto object-contain select-none"
                />
                <div
                  aria-hidden="true"
                  style={{
                    left: `${pctRect.left}%`,
                    top: `${pctRect.top}%`,
                    width: `${pctRect.width}%`,
                    height: `${pctRect.height}%`,
                  }}
                  className="absolute border-2 border-primary bg-primary/15 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)] pointer-events-none"
                />
              </div>
              <p className="text-[11px] font-semibold text-text-muted mt-2">
                Source: {naturalSize.width} &times; {naturalSize.height} px &bull; Selection:{' '}
                {cropRect.width} &times; {cropRect.height} px at ({cropRect.x}, {cropRect.y})
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {ASPECT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                    aspectId === preset.id
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-surface-2 text-text hover:bg-border'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
                  Left X (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, naturalSize.width - 1)}
                  value={cropRect.x}
                  onChange={(e) => updateCropField('x', Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
                  Top Y (px)
                </label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, naturalSize.height - 1)}
                  value={cropRect.y}
                  onChange={(e) => updateCropField('y', Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
                  Width (px)
                </label>
                <input
                  type="number"
                  min={1}
                  max={naturalSize.width}
                  value={cropRect.width}
                  onChange={(e) => updateCropField('width', Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
                  Height (px)
                </label>
                <input
                  type="number"
                  min={1}
                  max={naturalSize.height}
                  value={cropRect.height}
                  onChange={(e) => updateCropField('height', Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
                  Format
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ImageOutputFormat)}
                  className="w-full px-2.5 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold"
                >
                  <option value="png">PNG</option>
                  <option value="jpeg">JPG</option>
                  <option value="webp">WebP</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-text-muted mb-1">
                  Quality ({Math.round(quality * 100)}%)
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.02}
                  disabled={format === 'png'}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full accent-primary mt-2.5 disabled:opacity-40"
                />
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!naturalSize || isProcessing}
          onClick={handleCrop}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Cropping...</span>
            </>
          ) : (
            <>
              <Crop className="w-4 h-4" />
              <span>Crop Image</span>
            </>
          )}
        </button>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
