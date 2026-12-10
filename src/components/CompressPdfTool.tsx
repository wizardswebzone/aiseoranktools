import React, { useState } from 'react';
import { Archive, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize, ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob } from '../utils/imageTools';
import {
  compressPdfFile,
  PDF_COMPRESSION_PRESETS,
  PdfCompressionQuality,
  PdfCompressionResult,
} from '../utils/pdfCompress';
import { prefetchPdfLib } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

export const CompressPdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/compress-pdf')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [quality, setQuality] = useState<PdfCompressionQuality>('medium');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [result, setResult] = useState<PdfCompressionResult | null>(null);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputName, setOutputName] = useState('compressed.pdf');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCompress = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setResult(null);
    setOutputBlob(null);
    setProgressPct(5);
    setProgressLabel('Initializing PDF compression worker...');
    setIsProcessing(true);

    try {
      const target = files[0];
      const compressed = await compressPdfFile(target.file, quality, (pct, label) => {
        setProgressPct(pct);
        if (label) setProgressLabel(label);
      });

      const blob = new Blob([compressed.bytes as unknown as BlobPart], {
        type: 'application/pdf',
      });
      setResult(compressed);
      setOutputBlob(blob);
      setOutputName(buildConvertedFileName(target.name, 'pdf', '-compressed'));
      trackToolUsed('compress-pdf', `${quality}:${compressed.savingsPercent}%`);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Could not process this PDF file. Encrypted or password-protected PDFs cannot be compressed in the browser.';
      setErrorMsg(msg);
      trackErrorShown('compress-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ToolLayout
      toolSlug="compress-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/pdf-tools-extra').then((m) => m.compressPdfContent)}
      resultsTitle="Compression Summary & Output PDF"
      onDownload={outputBlob ? () => downloadBlob(outputBlob, outputName) : undefined}
      downloadButtonLabel={`Download ${outputName}`}
      results={
        result && outputBlob ? (
          <div className="space-y-4">
            {result.cannotCompressFurther ? (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs sm:text-sm flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-extrabold">This PDF cannot be compressed further without losing fidelity.</p>
                  <p>
                    {result.reason === 'no-compressible-images'
                      ? 'This file consists mainly of compressed vector text or unsupported masks rather than heavy raster images. We kept your untouched original file so it does not grow larger.'
                      : 'The embedded images are already smaller than the re-encoded candidate at this quality setting. Try the "Strong Compression" preset or keep your original file.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1">
                  <p className="font-extrabold">
                    Reduced PDF by {result.savingsPercent}% ({formatFileSize(result.savingsBytes)} saved)
                  </p>
                  <p>
                    Inspected {result.imagesInspected} embedded image stream
                    {result.imagesInspected === 1 ? '' : 's'} and re-encoded {result.imagesReencoded}.
                    Download your smaller PDF above.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Original Size
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-text mt-0.5">
                  {formatFileSize(result.originalBytes)}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Compressed Size
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-primary mt-0.5">
                  {formatFileSize(result.compressedBytes)}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-surface-2 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  Savings
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {result.savingsPercent}% ({formatFileSize(result.savingsBytes)})
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload a PDF above, choose a compression level, and click{' '}
            <strong className="text-text">Compress PDF</strong> to see before and after file sizes.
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
            setResult(null);
            setOutputBlob(null);
            setErrorMsg(null);
          }}
          multiple={false}
          maxFiles={1}
          disabled={isProcessing}
          title="Drop a PDF file here, or click to select from your device"
        />

        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-text">
            Compression Preset
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['low', 'medium', 'high'] as PdfCompressionQuality[]).map((presetKey) => {
              const preset = PDF_COMPRESSION_PRESETS[presetKey];
              const active = quality === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setQuality(presetKey)}
                  className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                      : 'border-border bg-surface-2 hover:bg-border/40'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-extrabold text-text">{preset.label}</div>
                  <p className="text-[11px] sm:text-xs text-text-muted mt-1 leading-relaxed">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleCompress}
          onMouseEnter={() => prefetchPdfLib()}
          onFocus={() => prefetchPdfLib()}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Compressing in Worker...</span>
            </>
          ) : (
            <>
              <Archive className="w-4 h-4" />
              <span>Compress PDF</span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel || 'Compressing PDF...'} />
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
