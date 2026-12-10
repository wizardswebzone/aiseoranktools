import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Loader2, Sparkles } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import { prefetchBackgroundRemoval } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const BackgroundRemoverTool: React.FC = () => {
  const pageConfig = getPageConfig('/background-remover')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputPreviewUrl, setOutputPreviewUrl] = useState<string | null>(null);
  const [outputName, setOutputName] = useState('cutout.png');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewRef = useRef<string | null>(null);
  previewRef.current = outputPreviewUrl;

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const clearOutput = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    setOutputPreviewUrl(null);
    setOutputBlob(null);
  };

  const handleRemoveBg = async () => {
    if (files.length === 0 || isProcessing) return;
    const entry = files[0];
    clearOutput();
    setErrorMsg(null);
    setIsProcessing(true);
    setProgressPct(5);
    setProgressLabel('Loading in-browser AI cutout model...');

    try {
      const { removeBackground } = await import('@imgly/background-removal');
      const resultBlob = await removeBackground(entry.file, {
        output: { format: 'image/png', quality: 0.92 },
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(98, Math.max(5, Math.round((current / total) * 100)));
            setProgressPct(pct);
            setProgressLabel(
              key.includes('fetch')
                ? `Downloading cutout model (${pct}%)...`
                : `Separating foreground subject (${pct}%)...`
            );
          }
        },
      });

      const url = URL.createObjectURL(resultBlob);
      setOutputBlob(resultBlob);
      setOutputPreviewUrl(url);
      setOutputName(buildConvertedFileName(entry.name, 'png', '-no-bg'));
      setProgressPct(100);
      trackToolUsed('background-remover', entry.detectedType);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Could not run browser background removal on this image. Please try a crisp PNG or JPG photo.';
      setErrorMsg(msg);
      trackErrorShown('background-remover', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="background-remover"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      privacyNoticeText="Processed locally in your browser with ONNX WebAssembly, never uploaded."
      seoContentLoader={() => import('../content/image-tools-extra').then((m) => m.backgroundRemoverContent)}
      resultsTitle="Transparent PNG Cutout"
      onDownload={outputBlob ? () => downloadBlob(outputBlob, outputName) : undefined}
      downloadButtonLabel={`Download ${outputName}`}
      results={
        outputPreviewUrl && outputBlob ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            {files[0]?.previewUrl && (
              <div className="rounded-xl border border-border bg-surface-2 p-3 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
                  Original ({formatFileSize(files[0].size)})
                </p>
                <div className="aspect-square max-h-[340px] w-full rounded-lg overflow-hidden bg-surface border border-border flex items-center justify-center p-2">
                  <img
                    src={files[0].previewUrl}
                    alt="Original uploaded image"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              </div>
            )}

            <div className="rounded-xl border border-border bg-surface-2 p-3 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Transparent PNG ({formatFileSize(outputBlob.size)})
              </p>
              <div
                className="aspect-square max-h-[340px] w-full rounded-lg overflow-hidden border border-border flex items-center justify-center p-2 bg-[length:20px_20px] bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%,transparent_75%,#e2e8f0_75%,#e2e8f0),linear-gradient(45deg,#e2e8f0_25%,transparent_25%,transparent_75%,#e2e8f0_75%,#e2e8f0)] bg-[position:0_0,10px_10px] dark:bg-[linear-gradient(45deg,#1e293b_25%,transparent_25%,transparent_75%,#1e293b_75%,#1e293b),linear-gradient(45deg,#1e293b_25%,transparent_25%,transparent_75%,#1e293b_75%,#1e293b)]"
              >
                <img
                  src={outputPreviewUrl}
                  alt="Subject with background removed"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload a portrait, product photo, or logo and click{' '}
            <strong className="text-text">Remove Background</strong> to generate a transparent PNG.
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
          title="Drop a product photo, portrait, or object image here, or paste with Ctrl+V"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={files.length === 0 || isProcessing}
            onClick={handleRemoveBg}
            onMouseEnter={() => prefetchBackgroundRemoval()}
            onFocus={() => prefetchBackgroundRemoval()}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Removing Background...</span>
              </>
            ) : (
              <>
                <Eraser className="w-4 h-4" />
                <span>Remove Background</span>
              </>
            )}
          </button>

          <span className="text-xs text-text-muted inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>First run caches the neural cutout model inside your browser.</span>
          </span>
        </div>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel || 'Processing cutout...'} />
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}
      </div>
    </ToolLayout>
  );
};
