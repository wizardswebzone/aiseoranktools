import React, { Suspense, useState } from 'react';
import { FileSpreadsheet, Loader2, Languages, Sparkles } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  buildImagesToWordBlob,
  downloadBlob,
  ImageToWordMode,
  OCR_LANGUAGES,
} from '../utils/imageTools';
import { createConfiguredOcrWorker } from '../utils/ocrWorkerConfig';
import { prefetchDocx, prefetchOcrEngine } from '../utils/prefetch';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(blob);
  });
}

export const ImageToWordTool: React.FC = () => {
  const pageConfig = getPageConfig('/image-to-word')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [mode, setMode] = useState<ImageToWordMode>('both');
  const [ocrLanguage, setOcrLanguage] = useState('eng');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [extractedPreview, setExtractedPreview] = useState('');
  const [avgConfidence, setAvgConfidence] = useState<number | null>(null);
  const [lowConfEntries, setLowConfEntries] = useState<Array<{ file: File; mime: 'image/png' | 'image/jpeg' | 'image/webp'; text: string; confidence: number }>>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiComparisonPreview, setAiComparisonPreview] = useState<string | null>(null);
  const [wordBlob, setWordBlob] = useState<Blob | null>(null);
  const [outputFilename, setOutputFilename] = useState('converted-document.docx');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
  } | null>(null);

  const handleConvertToWord = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setWordBlob(null);
    setExtractedPreview('');
    setAvgConfidence(null);
    setLowConfEntries([]);
    setAiComparisonPreview(null);
    setTurnstileState(null);
    setIsProcessing(true);
    setProgressPct(5);

    let worker: Awaited<ReturnType<typeof createConfiguredOcrWorker>> | null = null;
    try {
      const entries: Array<{ file: File; ocrText: string }> = [];
      const confItems: Array<{
        file: File;
        mime: 'image/png' | 'image/jpeg' | 'image/webp';
        text: string;
        confidence: number;
      }> = [];

      if (mode === 'both' || mode === 'text-only') {
        setProgressLabel('Loading browser OCR engine...');
        const { preprocessFileForOcr } = await import('../utils/ocrPreprocess');
        let currentIndex = 0;
        const total = files.length;

        worker = await createConfiguredOcrWorker(ocrLanguage, (m) => {
          if (m.status === 'recognizing text') {
            const perFile = 80 / Math.max(1, total);
            setProgressPct(Math.min(82, Math.round(5 + currentIndex * perFile + (m.progress || 0) * perFile)));
            setProgressLabel(`Recognizing text (${Math.round((m.progress || 0) * 100)}%)...`);
          }
        });

        for (let i = 0; i < files.length; i++) {
          currentIndex = i;
          const entry = files[i];
          setProgressLabel(`Pre-processing & scanning image ${i + 1} of ${files.length}...`);
          const pre = await preprocessFileForOcr(entry.file);
          const { data } = await worker.recognize(pre.blob);
          const text = (data?.text || '').trim();
          const conf = Math.round(data?.confidence || 0);
          entries.push({ file: entry.file, ocrText: text });
          confItems.push({
            file: entry.file,
            mime:
              entry.detectedType === 'jpeg'
                ? 'image/jpeg'
                : entry.detectedType === 'webp'
                  ? 'image/webp'
                  : 'image/png',
            text,
            confidence: conf,
          });
        }

        if (confItems.length > 0) {
          const avg = Math.round(
            confItems.reduce((sum, x) => sum + x.confidence, 0) / confItems.length
          );
          setAvgConfidence(avg);
          setLowConfEntries(confItems);
        }
      } else {
        setProgressPct(40);
        for (const f of files) {
          entries.push({ file: f.file, ocrText: '' });
        }
      }

      setProgressPct(88);
      setProgressLabel('Packaging Microsoft Word (.docx) file...');
      const blob = await buildImagesToWordBlob(entries, mode);
      setProgressPct(100);
      const nextName =
        files.length === 1
          ? buildConvertedFileName(files[0].name, 'docx')
          : 'images-converted-document.docx';

      setWordBlob(blob);
      setOutputFilename(nextName);
      setExtractedPreview(
        entries
          .map((e, idx) =>
            entries.length > 1
              ? `=== ${idx + 1}. ${e.file.name} ===\n${e.ocrText || '[Embedded image only]'}`
              : e.ocrText || '[Image embedded cleanly in Word document]'
          )
          .join('\n\n')
      );
      trackToolUsed('image-to-word', `${mode}:${ocrLanguage}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to generate Word (.docx) document from selected images.';
      setErrorMsg(msg);
      trackErrorShown('image-to-word', msg);
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // Ignore worker cleanup errors
        }
      }
      setIsProcessing(false);
      setProgressLabel('');
    }
  };

  const handleEnhancedAiOcrRebuild = async (turnstileToken?: string) => {
    if (lowConfEntries.length === 0 || aiLoading) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setAiLoading(true);

    try {
      const rebuiltEntries: Array<{ file: File; ocrText: string }> = [];
      for (const item of lowConfEntries) {
        if (item.confidence >= 70) {
          rebuiltEntries.push({ file: item.file, ocrText: item.text });
          continue;
        }
        const imageBase64 = await blobToBase64(item.file);
        const data = await streamSsePost(
          '/api/ocr-ai',
          {
            imageBase64,
            mimeType: item.mime,
            language: ocrLanguage,
          },
          { turnstileToken }
        );
        rebuiltEntries.push({
          file: item.file,
          ocrText: String(data?.text || item.text || '').trim(),
        });
      }

      const blob = await buildImagesToWordBlob(rebuiltEntries, mode);
      setWordBlob(blob);
      const preview = rebuiltEntries
        .map((e, idx) =>
          rebuiltEntries.length > 1
            ? `=== ${idx + 1}. ${e.file.name} ===\n${e.ocrText}`
            : e.ocrText
        )
        .join('\n\n');
      setAiComparisonPreview(preview);
      trackToolUsed('image-to-word', `ai-ocr:${ocrLanguage}`);
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({ siteKey: err.siteKey, message: err.message });
      } else {
        setErrorMsg(err?.message || 'Enhanced AI OCR could not complete right now.');
      }
    } finally {
      setAiLoading(false);
    }
  };

  const hasLowConfidence = avgConfidence !== null && avgConfidence < 70 && (mode === 'both' || mode === 'text-only');

  return (
    <ToolLayout
      toolSlug="image-to-word"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/image-tools-ocr-gen').then((m) => m.imageToWordContent)}
      resultsTitle="Generated Word (.docx) Document"
      copyText={aiComparisonPreview || extractedPreview || undefined}
      copyButtonLabel="Copy Extracted Text"
      onDownload={wordBlob ? () => downloadBlob(wordBlob, outputFilename) : undefined}
      downloadButtonLabel={`Download ${outputFilename}`}
      results={
        wordBlob ? (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2">
              <span>
                Your Word file <strong>{outputFilename}</strong> is ready to download ({files.length}{' '}
                {files.length === 1 ? 'image' : 'images'} processed
                {avgConfidence !== null ? ` • OCR confidence ${avgConfidence}%` : ''}).
              </span>

              {hasLowConfidence && !aiComparisonPreview && (
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleEnhancedAiOcrRebuild()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-800 dark:text-indigo-200 disabled:opacity-50 cursor-pointer"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Upgrading .docx...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Try enhanced AI OCR</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {aiComparisonPreview ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-text-muted">
                    Standard Browser OCR ({avgConfidence}%)
                  </div>
                  <textarea
                    readOnly
                    rows={8}
                    value={extractedPreview}
                    className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-mono focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    Enhanced AI OCR (Now packaged in .docx)
                  </div>
                  <textarea
                    readOnly
                    rows={8}
                    value={aiComparisonPreview}
                    className="w-full p-3 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-input-bg text-input-text text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              extractedPreview && (
                <textarea
                  readOnly
                  rows={8}
                  value={extractedPreview}
                  className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-xs sm:text-sm font-mono focus:outline-none"
                />
              )
            )}

            {turnstileState && (
              <Suspense fallback={null}>
                <TurnstilePrompt
                  siteKey={turnstileState.siteKey}
                  message={turnstileState.message}
                  onVerified={(token) => handleEnhancedAiOcrRebuild(token)}
                  onDismiss={() => setTurnstileState(null)}
                />
              </Suspense>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload scanned pages or screenshots above and click{' '}
            <strong className="text-text">Create Word Document (.docx)</strong>.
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
            if (next.length === 0) {
              setWordBlob(null);
              setExtractedPreview('');
              setAiComparisonPreview(null);
            }
          }}
          multiple
          maxFiles={20}
          disabled={isProcessing}
          title="Drop up to 20 document scans or screenshots, paste with Ctrl+V, or click to select"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label
              htmlFor="i2w-mode"
              className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              Document Export Content
            </label>
            <select
              id="i2w-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as ImageToWordMode)}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="both">Both Images &amp; Editable OCR Text</option>
              <option value="text-only">Editable OCR Text Only</option>
              <option value="images-only">Embedded Images Only (Fast)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="i2w-lang"
              className="flex items-center gap-1.5 text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              <Languages className="w-3.5 h-3.5 text-primary" />
              <span>OCR Language</span>
            </label>
            <select
              id="i2w-lang"
              value={ocrLanguage}
              onChange={(e) => setOcrLanguage(e.target.value)}
              disabled={isProcessing || mode === 'images-only'}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            >
              {OCR_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={files.length === 0 || isProcessing}
          onClick={handleConvertToWord}
          onMouseEnter={() => {
            if (mode !== 'images-only') prefetchOcrEngine(ocrLanguage);
            prefetchDocx();
          }}
          onFocus={() => {
            if (mode !== 'images-only') prefetchOcrEngine(ocrLanguage);
            prefetchDocx();
          }}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{progressLabel || 'Building .docx...'}</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="w-4 h-4" />
              <span>Create Word Document (.docx)</span>
            </>
          )}
        </button>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel} />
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
