import React, { Suspense, useState } from 'react';
import { FileText, Loader2, Copy, Check, Languages, Sparkles } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ToolProgressBar } from './ToolProgressBar';
import { ValidatedFileEntry } from '../utils/fileValidation';
import { buildConvertedFileName, downloadBlob, OCR_LANGUAGES } from '../utils/imageTools';
import { createConfiguredOcrWorker } from '../utils/ocrWorkerConfig';
import { prefetchOcrEngine } from '../utils/prefetch';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

interface OcrResultItem {
  id: string;
  filename: string;
  file: File;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  text: string;
  confidence: number;
  wordCount: number;
  preprocessNotes: string[];
  aiLoading?: boolean;
  aiError?: string;
  aiComparison?: {
    text: string;
    detectedLanguage: string;
    confidenceEstimate: number;
    adopted: boolean;
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Could not read image file for AI OCR.'));
    reader.readAsDataURL(blob);
  });
}

export const ImageToTextTool: React.FC = () => {
  const pageConfig = getPageConfig('/image-to-text')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [language, setLanguage] = useState('eng');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [results, setResults] = useState<OcrResultItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    itemId: string;
  } | null>(null);

  const handleExtract = async () => {
    if (files.length === 0 || isProcessing) return;
    setErrorMsg(null);
    setResults([]);
    setTurnstileState(null);
    setIsProcessing(true);
    setProgressPct(5);
    setProgressLabel('Initializing browser OCR engine...');

    let worker: Awaited<ReturnType<typeof createConfiguredOcrWorker>> | null = null;
    try {
      const { preprocessFileForOcr } = await import('../utils/ocrPreprocess');
      const totalFiles = files.length;
      let currentFileIndex = 0;

      worker = await createConfiguredOcrWorker(language, (m) => {
        if (m.status === 'loading language traineddata' || m.status === 'initializing api') {
          setProgressLabel(`Loading ${language.toUpperCase()} OCR language model...`);
        } else if (m.status === 'recognizing text') {
          const perFileShare = 100 / totalFiles;
          const overall = Math.min(
            99,
            Math.round(currentFileIndex * perFileShare + (m.progress || 0) * perFileShare)
          );
          setProgressPct(overall);
          setProgressLabel(
            `Scanning image ${currentFileIndex + 1} of ${totalFiles} (${Math.round((m.progress || 0) * 100)}%)...`
          );
        }
      });

      const extracted: OcrResultItem[] = [];
      for (let i = 0; i < files.length; i++) {
        currentFileIndex = i;
        const entry = files[i];
        setProgressLabel(`Enhancing & pre-processing image ${i + 1} of ${totalFiles}...`);
        const pre = await preprocessFileForOcr(entry.file);
        const notes: string[] = [];
        if (pre.scaleFactor > 1.05) notes.push(`Upscaled ${pre.scaleFactor}x`);
        if (Math.abs(pre.detectedSkewDeg) >= 0.4) notes.push(`Deskewed ${pre.detectedSkewDeg}°`);
        if (pre.invertedDarkBackground) notes.push('Inverted dark UI');
        if (pre.contrastStretched) notes.push('Auto-contrast');

        const { data } = await worker.recognize(pre.blob);
        const cleaned = (data?.text || '').trim();
        const words = cleaned ? cleaned.split(/\s+/).length : 0;
        const mimeType: 'image/png' | 'image/jpeg' | 'image/webp' =
          entry.detectedType === 'jpeg'
            ? 'image/jpeg'
            : entry.detectedType === 'webp'
              ? 'image/webp'
              : 'image/png';

        extracted.push({
          id: entry.id,
          filename: entry.name,
          file: entry.file,
          mimeType,
          text: cleaned,
          confidence: Math.round(data?.confidence || 0),
          wordCount: words,
          preprocessNotes: notes,
        });
      }

      setProgressPct(100);
      setResults(extracted);
      trackToolUsed('image-to-text', language);
    } catch (err: any) {
      const msg =
        err?.message ||
        'Could not run browser OCR on one of the uploaded images. Verify your internet connection if loading a new language model for the first time.';
      setErrorMsg(msg);
      trackErrorShown('image-to-text', msg);
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // Ignore terminate cleanup failures
        }
      }
      setIsProcessing(false);
      setProgressLabel('');
    }
  };

  const handleEnhancedAiOcr = async (itemId: string, turnstileToken?: string) => {
    const target = results.find((r) => r.id === itemId);
    if (!target || target.aiLoading) return;

    setTurnstileState(null);
    setResults((prev) =>
      prev.map((r) => (r.id === itemId ? { ...r, aiLoading: true, aiError: undefined } : r))
    );

    try {
      const imageBase64 = await blobToBase64(target.file);
      const data = await streamSsePost(
        '/api/ocr-ai',
        {
          imageBase64,
          mimeType: target.mimeType,
          language,
        },
        { turnstileToken }
      );

      const aiText = String(data?.text || '').trim();
      setResults((prev) =>
        prev.map((r) =>
          r.id === itemId
            ? {
                ...r,
                aiLoading: false,
                aiComparison: {
                  text: aiText,
                  detectedLanguage: String(data?.detectedLanguage || language),
                  confidenceEstimate: Number(data?.confidenceEstimate || 0),
                  adopted: false,
                },
              }
            : r
        )
      );
      trackToolUsed('image-to-text', `ai-ocr:${language}`);
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          itemId,
        });
        setResults((prev) =>
          prev.map((r) => (r.id === itemId ? { ...r, aiLoading: false } : r))
        );
      } else {
        const msg = err?.message || 'Enhanced AI OCR could not complete right now.';
        setResults((prev) =>
          prev.map((r) => (r.id === itemId ? { ...r, aiLoading: false, aiError: msg } : r))
        );
        trackErrorShown('image-to-text', msg);
      }
    }
  };

  const handleToggleAdoptAi = (itemId: string) => {
    setResults((prev) =>
      prev.map((r) => {
        if (r.id !== itemId || !r.aiComparison) return r;
        const nextAdopted = !r.aiComparison.adopted;
        return {
          ...r,
          aiComparison: {
            ...r.aiComparison,
            adopted: nextAdopted,
          },
        };
      })
    );
  };

  const getActiveText = (item: OcrResultItem): string =>
    item.aiComparison?.adopted ? item.aiComparison.text : item.text;

  const combinedText = results
    .map((r) => {
      const txt = getActiveText(r);
      return results.length > 1 ? `=== ${r.filename} ===\n${txt}` : txt;
    })
    .join('\n\n')
    .trim();

  const handleDownloadTxt = () => {
    if (!combinedText) return;
    const baseName =
      results.length === 1
        ? buildConvertedFileName(results[0].filename, 'txt')
        : 'extracted-image-text.txt';
    const blob = new Blob([combinedText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, baseName);
  };

  const handleCopyItem = async (id: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      trackResultCopied('image-to-text', 'single_file_text');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <ToolLayout
      toolSlug="image-to-text"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/image-tools-ocr-gen').then((m) => m.imageToTextContent)}
      resultsTitle={`Extracted Text (${results.length} ${results.length === 1 ? 'image' : 'images'})`}
      copyText={results.length > 0 ? combinedText : undefined}
      copyButtonLabel="Copy All Text"
      onDownload={results.length > 0 && combinedText ? handleDownloadTxt : undefined}
      downloadButtonLabel="Download .txt"
      results={
        results.length > 0 ? (
          <div className="space-y-4">
            {results.map((item) => {
              const isLowConfidence = item.confidence < 70;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-surface-2 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <span className="text-xs sm:text-sm font-bold text-text">{item.filename}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-surface border border-border text-text-muted">
                        {item.wordCount} words
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                          isLowConfidence
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {item.confidence}% confidence
                      </span>
                      {item.preprocessNotes.length > 0 && (
                        <span className="text-[11px] font-medium text-text-muted">
                          ({item.preprocessNotes.join(' • ')})
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isLowConfidence && !item.aiComparison && (
                        <button
                          type="button"
                          disabled={item.aiLoading}
                          onClick={() => handleEnhancedAiOcr(item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 disabled:opacity-50 cursor-pointer"
                        >
                          {item.aiLoading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Running AI OCR...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Try enhanced AI OCR</span>
                            </>
                          )}
                        </button>
                      )}

                      {results.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleCopyItem(item.id, getActiveText(item))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-surface-2 text-text cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-success" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {isLowConfidence && !item.aiComparison && (
                    <p className="text-xs text-amber-800 dark:text-amber-300">
                      OCR confidence is below 70%. Low light, handwriting, or complex scripts can be retried with{' '}
                      <strong>Try enhanced AI OCR</strong> (image is sent securely to our server and not stored).
                    </p>
                  )}

                  {item.aiError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-xs font-semibold"
                    >
                      {item.aiError}
                    </div>
                  )}

                  {item.aiComparison ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-text-muted">
                          <span>Standard Browser OCR ({item.confidence}%)</span>
                          {!item.aiComparison.adopted && (
                            <span className="text-primary">Active for Copy/Export</span>
                          )}
                        </div>
                        <textarea
                          readOnly
                          rows={Math.min(12, Math.max(5, (item.text.match(/\n/g)?.length || 0) + 2))}
                          value={item.text || '[No readable text detected in this image]'}
                          className="w-full rounded-lg border border-input-border bg-input-bg text-input-text p-3 text-xs font-mono leading-relaxed focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className="text-indigo-700 dark:text-indigo-300">
                            Enhanced AI OCR ({item.aiComparison.detectedLanguage} • ~{item.aiComparison.confidenceEstimate}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleAdoptAi(item.id)}
                            className="text-xs font-bold text-primary hover:underline cursor-pointer"
                          >
                            {item.aiComparison.adopted ? 'Switch back to Browser OCR' : 'Use AI OCR Text'}
                          </button>
                        </div>
                        <textarea
                          readOnly
                          rows={Math.min(12, Math.max(5, (item.aiComparison.text.match(/\n/g)?.length || 0) + 2))}
                          value={item.aiComparison.text || '[No text detected]'}
                          className="w-full rounded-lg border border-indigo-300 dark:border-indigo-700 bg-input-bg text-input-text p-3 text-xs font-mono leading-relaxed focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <textarea
                      readOnly
                      rows={Math.min(14, Math.max(4, (item.text.match(/\n/g)?.length || 0) + 2))}
                      value={item.text || '[No readable text detected in this image]'}
                      className="w-full rounded-lg border border-input-border bg-input-bg text-input-text p-3 text-xs sm:text-sm font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  )}
                </div>
              );
            })}

            {turnstileState && (
              <Suspense fallback={null}>
                <TurnstilePrompt
                  siteKey={turnstileState.siteKey}
                  message={turnstileState.message}
                  onVerified={(token) => handleEnhancedAiOcr(turnstileState.itemId, token)}
                  onDismiss={() => setTurnstileState(null)}
                />
              </Suspense>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Upload or paste PNG, JPEG, or WebP screenshots above and click{' '}
            <strong className="text-text">Extract Text</strong> to read text directly inside your
            browser.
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
          title="Drop up to 20 images here, paste screenshot (Ctrl+V), or click to browse"
        />

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
          <div className="sm:col-span-6">
            <label
              htmlFor="ocr-language"
              className="flex items-center gap-1.5 text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              <Languages className="w-3.5 h-3.5 text-primary" />
              <span>Document Language</span>
            </label>
            <select
              id="ocr-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={isProcessing}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {OCR_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-6 flex items-center gap-2">
            <button
              type="button"
              disabled={files.length === 0 || isProcessing}
              onClick={handleExtract}
              onMouseEnter={() => prefetchOcrEngine(language)}
              onFocus={() => prefetchOcrEngine(language)}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{progressLabel || 'Scanning...'}</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  <span>
                    Extract Text {files.length > 0 ? `(${files.length} ${files.length === 1 ? 'Image' : 'Images'})` : ''}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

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
