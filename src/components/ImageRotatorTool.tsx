import React, { useEffect, useRef, useState } from 'react';
import {
  RotateCw,
  RotateCcw,
  FlipHorizontal2,
  FlipVertical2,
  Loader2,
  Check,
} from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { ImageOutputFormat } from '../utils/imageGeometry';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import { rotateFlipImageFile } from '../utils/imageTransform';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const ImageRotatorTool: React.FC = () => {
  const pageConfig = getPageConfig('/rotate-image')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [angleDeg, setAngleDeg] = useState(90);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<ImageOutputFormat>('png');
  const [isProcessing, setIsProcessing] = useState(false);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputName, setOutputName] = useState('rotated.png');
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

  const handleApply = async () => {
    if (files.length === 0 || isProcessing) return;
    clearOutput();
    setErrorMsg(null);
    setIsProcessing(true);

    try {
      const res = await rotateFlipImageFile(files[0].file, {
        angleDeg,
        flipHorizontal: flipH,
        flipVertical: flipV,
        format,
        quality: 0.92,
      });
      const url = URL.createObjectURL(res.blob);
      setOutputBlob(res.blob);
      setOutputUrl(url);
      setOutputDims({ width: res.width, height: res.height });
      setOutputName(buildConvertedFileName(files[0].name, format, '-rotated'));
      trackToolUsed('rotate-image', `${angleDeg}:${flipH ? 'H' : ''}${flipV ? 'V' : ''}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to rotate or flip this image.';
      setErrorMsg(msg);
      trackErrorShown('rotate-image', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="rotate-image"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/image-tools-extra').then((m) => m.rotateImageContent)}
      resultsTitle="Rotated / Flipped Image"
      onDownload={outputBlob ? () => downloadBlob(outputBlob, outputName) : undefined}
      downloadButtonLabel={`Download ${outputName}`}
      results={
        outputUrl && outputBlob && outputDims ? (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm font-bold text-text">
              Saved at {outputDims.width} &times; {outputDims.height} px ({formatFileSize(outputBlob.size)})
            </p>
            <div className="rounded-xl border border-border bg-surface-2 p-4 flex items-center justify-center max-h-[380px]">
              <img
                src={outputUrl}
                alt="Rotated image output"
                width={outputDims.width}
                height={outputDims.height}
                className="max-w-full max-h-[340px] object-contain rounded-lg"
              />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Choose a rotation angle or mirror flip above, then click{' '}
            <strong className="text-text">Apply Transform</strong> to export your image.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['png', 'jpeg', 'webp']}
          files={files}
          onFilesChange={(next) => {
            clearOutput();
            setFiles(next);
            setErrorMsg(null);
          }}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop an image here, paste with Ctrl+V, or click to browse"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setAngleDeg((a) => ((a - 90 + 360) % 360));
              clearOutput();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>-90&deg; Left</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAngleDeg((a) => (a + 90) % 360);
              clearOutput();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>+90&deg; Right</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAngleDeg(180);
              clearOutput();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface-2 hover:bg-border text-xs font-bold text-text cursor-pointer"
          >
            <span>180&deg;</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFlipH((v) => !v);
              clearOutput();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
              flipH
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface-2 text-text hover:bg-border'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
            <span>Flip Horizontal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFlipV((v) => !v);
              clearOutput();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold cursor-pointer ${
              flipV
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface-2 text-text hover:bg-border'
            }`}
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            <span>Flip Vertical</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rot-angle" className="block text-xs font-bold uppercase text-text mb-1.5">
              Custom Angle ({angleDeg}&deg;)
            </label>
            <input
              id="rot-angle"
              type="range"
              min={-180}
              max={180}
              step={1}
              value={angleDeg > 180 ? angleDeg - 360 : angleDeg}
              onChange={(e) => {
                setAngleDeg(Number(e.target.value));
                clearOutput();
              }}
              className="w-full accent-primary"
            />
          </div>

          <div>
            <label htmlFor="rot-fmt" className="block text-xs font-bold uppercase text-text mb-1.5">
              Output Format
            </label>
            <select
              id="rot-fmt"
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageOutputFormat)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold"
            >
              <option value="png">PNG (Lossless Transparency)</option>
              <option value="jpeg">JPG</option>
              <option value="webp">WebP</option>
            </select>
          </div>
        </div>

        {files[0]?.previewUrl && (
          <div className="rounded-xl border border-border bg-surface-2 p-4 flex items-center justify-center overflow-hidden min-h-[220px]">
            <img
              src={files[0].previewUrl}
              alt="Live rotation preview"
              style={{
                transform: `rotate(${angleDeg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
              }}
              className="max-h-[240px] max-w-full object-contain transition-transform duration-150"
            />
          </div>
        )}

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleApply}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Transforming...</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              <span>Apply Transform</span>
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
