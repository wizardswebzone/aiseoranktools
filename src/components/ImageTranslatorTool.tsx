import React, { useState } from 'react';
import { Languages, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  downloadBlob,
  IMAGE_TRANSLATOR_LANGUAGES,
} from '../utils/imageTools';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

interface TranslationSegment {
  original: string;
  translated: string;
  context?: string;
}

interface ImageTranslationResult {
  detectedSourceLanguage: string;
  targetLanguage: string;
  originalText: string;
  translatedText: string;
  segments: TranslationSegment[];
  notes?: string;
  isExample?: boolean;
}

const EXAMPLE_TRANSLATION: ImageTranslationResult = {
  detectedSourceLanguage: 'Spanish',
  targetLanguage: 'English',
  originalText: 'OFERTA DE PRIMAVERA\n20% de descuento en toda la tienda\nSolo hasta el domingo',
  translatedText: 'SPRING SALE\n20% off storewide\nThrough Sunday only',
  segments: [
    { original: 'OFERTA DE PRIMAVERA', translated: 'SPRING SALE', context: 'Main Headline' },
    {
      original: '20% de descuento en toda la tienda',
      translated: '20% off storewide',
      context: 'Subheading',
    },
    { original: 'Solo hasta el domingo', translated: 'Through Sunday only', context: 'Footer Badge' },
  ],
  notes: 'Sample demonstration preview. Upload your own image above and click Translate Image.',
  isExample: true,
};

function fileToBase64Payload(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
    reader.readAsDataURL(file);
  });
}

export const ImageTranslatorTool: React.FC = () => {
  const pageConfig = getPageConfig('/image-translator')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [result, setResult] = useState<ImageTranslationResult>(EXAMPLE_TRANSLATION);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const runTranslate = async (regenerate = false, turnstileToken?: string) => {
    if (files.length === 0 || isLoading) return;
    const entry = files[0];
    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Sending image for translation...');
    setIsLoading(true);

    try {
      const imageBase64 = await fileToBase64Payload(entry.file);
      const mimeType =
        entry.detectedType === 'jpeg'
          ? 'image/jpeg'
          : entry.detectedType === 'webp'
            ? 'image/webp'
            : 'image/png';

      const data = await streamSsePost<any>(
        '/api/image-translator',
        {
          imageBase64,
          mimeType,
          targetLanguage,
          regenerate,
        },
        {
          turnstileToken,
          onStatus: (msg) => {
            if (msg) setLiveStatus(msg);
          },
          onChunk: (_delta, partialText) => {
            if (partialText) {
              setLiveStatus(`Translating text (${partialText.length} chars)...`);
            }
          },
        },
        45000
      );

      setResult({
        detectedSourceLanguage: data.detectedSourceLanguage || 'Detected',
        targetLanguage: data.targetLanguage || targetLanguage,
        originalText: data.originalText || '',
        translatedText: data.translatedText || '',
        segments: Array.isArray(data.segments) ? data.segments : [],
        notes: data.notes,
        isExample: false,
      });
      trackToolUsed('image-translator', targetLanguage);
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to translate image right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('image-translator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
    }
  };

  const combinedReportText = result
    ? `Detected Source Language: ${result.detectedSourceLanguage}\nTarget Language: ${result.targetLanguage}\n\n--- TRANSLATED TEXT ---\n${result.translatedText}\n\n--- ORIGINAL TEXT ---\n${result.originalText}`
    : '';

  const handleDownloadTxt = () => {
    if (!combinedReportText) return;
    const filename =
      files.length > 0
        ? buildConvertedFileName(files[0].name, 'txt', '-translated')
        : 'translated-image-text.txt';
    downloadBlob(new Blob([combinedReportText], { type: 'text/plain;charset=utf-8' }), filename);
  };

  return (
    <ToolLayout
      toolSlug="image-translator"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="ai-server"
      seoContentLoader={() =>
        import('../content/image-tools-ocr-gen').then((m) => m.imageTranslatorContent)
      }
      resultsTitle="Translation Comparison"
      copyText={result.translatedText || combinedReportText}
      copyButtonLabel="Copy Translation"
      onDownload={handleDownloadTxt}
      downloadButtonLabel="Download .txt"
      results={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-md font-bold bg-surface-2 border border-border text-text">
                Source: {result.detectedSourceLanguage}
              </span>
              <span className="px-2.5 py-1 rounded-md font-bold bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
                Target: {result.targetLanguage}
              </span>
              {result.isExample && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>

            {files.length > 0 && (
              <button
                type="button"
                disabled={isLoading}
                onClick={() => runTranslate(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface-2 hover:bg-border text-text disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Regenerate</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-surface-2 p-4 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-muted">
                Original Detected Text ({result.detectedSourceLanguage})
              </h3>
              <textarea
                readOnly
                rows={7}
                aria-label={`Original detected text (${result.detectedSourceLanguage})`}
                value={result.originalText || '[No text detected in image]'}
                className="w-full rounded-lg border border-input-border bg-input-bg text-input-text p-3 text-xs sm:text-sm leading-relaxed focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-border bg-surface-2 p-4 space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Translated Text ({result.targetLanguage})
              </h3>
              <textarea
                readOnly
                rows={7}
                aria-label={`Translated text (${result.targetLanguage})`}
                value={result.translatedText || '[No translation returned]'}
                className="w-full rounded-lg border border-input-border bg-input-bg text-input-text p-3 text-xs sm:text-sm leading-relaxed focus:outline-none"
              />
            </div>
          </div>

          {result.segments.length > 0 && (
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="bg-surface-2 px-4 py-2.5 border-b border-border text-xs font-extrabold uppercase tracking-wider text-text">
                Line-by-Line Segments ({result.segments.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="bg-surface-2/60 border-b border-border text-text-muted text-xs">
                      <th className="py-2.5 px-3 font-bold">Original</th>
                      <th className="py-2.5 px-3 font-bold">Translation ({result.targetLanguage})</th>
                      <th className="py-2.5 px-3 font-bold">Context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-surface">
                    {result.segments.map((seg, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-3 text-text align-top">{seg.original}</td>
                        <td className="py-2.5 px-3 font-semibold text-text align-top">{seg.translated}</td>
                        <td className="py-2.5 px-3 text-text-muted text-xs align-top">
                          {seg.context || 'Text'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result.notes && (
            <p className="text-xs text-text-muted italic">{result.notes}</p>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <FileDropzone
          allowedTypes={['png', 'jpeg', 'webp']}
          files={files}
          onFilesChange={setFiles}
          multiple={false}
          maxFiles={1}
          disabled={isLoading}
          title="Drop 1 image here, paste screenshot (Ctrl+V), or click to upload"
          subtitle="Supports PNG, JPEG, and WebP up to 10 MB."
        />

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <label
              htmlFor="translate-target-lang"
              className="flex items-center gap-1.5 text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              <Languages className="w-3.5 h-3.5 text-primary" />
              <span>Translate Into</span>
            </label>
            <select
              id="translate-target-lang"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              disabled={isLoading}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {IMAGE_TRANSLATOR_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-6">
            <button
              type="button"
              disabled={files.length === 0 || isLoading}
              onClick={() => runTranslate(false)}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{liveStatus || 'Translating Image...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Translate Image</span>
                </>
              )}
            </button>
          </div>
        </div>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runTranslate(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </React.Suspense>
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
