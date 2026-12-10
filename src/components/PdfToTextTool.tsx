import React, { useMemo, useState } from 'react';
import { AlignLeft, Loader2, Copy, Check, Download, Languages, Sparkles } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { FileDropzone } from './FileDropzone';
import { ValidatedFileEntry } from '../utils/fileValidation';
import {
  buildConvertedFileName,
  downloadBlob,
  downloadFilesAsZip,
  OCR_LANGUAGES,
} from '../utils/imageTools';
import { extractPdfTextPages } from '../utils/pdfTools';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import { prefetchOcrEngine, prefetchPdfJs } from '../utils/prefetch';
import { createConfiguredOcrWorker } from '../utils/ocrWorkerConfig';
import { ToolProgressBar } from './ToolProgressBar';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

interface ScannedPageSnapshot {
  pageNumber: number;
  pngBlob: Blob;
  ocrText: string;
  confidence: number;
}

interface ExtractedPdfTextResult {
  id: string;
  filename: string;
  txtFilename: string;
  pageCount: number;
  text: string;
  wordCount: number;
  charCount: number;
  ocrPagesCount: number;
  avgOcrConfidence: number | null;
  lowConfScannedPages: ScannedPageSnapshot[];
  aiLoading?: boolean;
  aiError?: string;
  aiText?: string;
  aiAdopted?: boolean;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Failed to encode PDF page image.'));
    reader.readAsDataURL(blob);
  });
}

async function renderPdfPageForOcr(file: File, pageNumber: number): Promise<Blob> {
  const [pdfjs, { preprocessCanvasForOcr }] = await Promise.all([
    import('pdfjs-dist'),
    import('../utils/ocrPreprocess'),
  ]);
  if (typeof window !== 'undefined' && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 2.5 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const pre = await preprocessCanvasForOcr(canvas);
    return pre.blob;
  } finally {
    await doc.cleanup().catch(() => {});
    await task.destroy().catch(() => {});
  }
}

export const PdfToTextTool: React.FC = () => {
  const pageConfig = getPageConfig('/pdf-to-text')!;
  const [files, setFiles] = useState<ValidatedFileEntry[]>([]);
  const [includePageMarkers, setIncludePageMarkers] = useState(true);
  const [enableScannedOcr, setEnableScannedOcr] = useState(true);
  const [ocrLanguage, setOcrLanguage] = useState('eng');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [results, setResults] = useState<ExtractedPdfTextResult[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
    setProgressPct(0);
    setProgressLabel('Initializing PDF text extractor...');
    setIsProcessing(true);

    let worker: Awaited<ReturnType<typeof createConfiguredOcrWorker>> | null = null;
    try {
      const nextResults: ExtractedPdfTextResult[] = [];
      for (let i = 0; i < files.length; i++) {
        const entry = files[i];
        const extracted = await extractPdfTextPages(entry.file, (cur, tot) => {
          const base = i / Math.max(1, files.length);
          const span = (enableScannedOcr ? 0.35 : 1) / Math.max(1, files.length);
          setProgressPct(Math.round((base + (cur / Math.max(1, tot)) * span) * 100));
          setProgressLabel(`File ${i + 1}/${files.length}: reading page ${cur} of ${tot}...`);
        });

        const scannedSnapshots: ScannedPageSnapshot[] = [];
        const mergedPageTexts = new Map<number, string>();
        const scannedCount = extracted.pages.filter(
          (p) => (p.text || '').trim().length < 15 && enableScannedOcr
        ).length;
        let scannedDone = 0;

        for (const p of extracted.pages) {
          const text = (p.text || '').trim();
          if (text.length >= 15 || !enableScannedOcr) {
            mergedPageTexts.set(p.pageNumber, text);
            continue;
          }

          if (!worker) {
            setProgressLabel(`Loading ${ocrLanguage.toUpperCase()} OCR model for scanned pages...`);
            worker = await createConfiguredOcrWorker(ocrLanguage);
          }

          scannedDone += 1;
          const fileBase = i / Math.max(1, files.length);
          const ocrStart = fileBase + 0.35 / Math.max(1, files.length);
          const ocrSpan = (0.65 / Math.max(1, files.length)) * (scannedDone / Math.max(1, scannedCount));
          setProgressPct(Math.min(99, Math.round((ocrStart + ocrSpan) * 100)));
          setProgressLabel(
            `File ${i + 1}/${files.length}: running OCR on scanned page ${p.pageNumber}...`
          );
          const pagePngBlob = await renderPdfPageForOcr(entry.file, p.pageNumber);
          const { data } = await worker.recognize(pagePngBlob);
          const ocrText = (data?.text || '').trim();
          const conf = Math.round(data?.confidence || 0);
          mergedPageTexts.set(p.pageNumber, ocrText);
          scannedSnapshots.push({
            pageNumber: p.pageNumber,
            pngBlob: pagePngBlob,
            ocrText,
            confidence: conf,
          });
        }

        const formatted = extracted.pages
          .map((p) => {
            const body = mergedPageTexts.get(p.pageNumber) || '';
            if (!includePageMarkers) return body;
            return `--- Page ${p.pageNumber} ---\n${body}`;
          })
          .filter(Boolean)
          .join('\n\n')
          .trim();

        const words = formatted ? formatted.split(/\s+/).filter(Boolean).length : 0;
        const avgOcrConfidence =
          scannedSnapshots.length > 0
            ? Math.round(
                scannedSnapshots.reduce((sum, s) => sum + s.confidence, 0) / scannedSnapshots.length
              )
            : null;

        nextResults.push({
          id: entry.id,
          filename: entry.name,
          txtFilename: buildConvertedFileName(entry.name, 'txt'),
          pageCount: extracted.pageCount,
          text: formatted,
          wordCount: words,
          charCount: formatted.length,
          ocrPagesCount: scannedSnapshots.length,
          avgOcrConfidence,
          lowConfScannedPages: scannedSnapshots.filter((s) => s.confidence < 70),
        });
      }

      setResults(nextResults);
      trackToolUsed('pdf-to-text', `${nextResults.length}files:${ocrLanguage}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to extract text from one or more selected PDFs.';
      setErrorMsg(msg);
      trackErrorShown('pdf-to-text', msg);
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
      setProgressPct(0);
    }
  };

  const handleEnhancedAiPdfOcr = async (itemId: string, turnstileToken?: string) => {
    const item = results.find((r) => r.id === itemId);
    if (!item || item.aiLoading || item.lowConfScannedPages.length === 0) return;

    setTurnstileState(null);
    setResults((prev) =>
      prev.map((r) => (r.id === itemId ? { ...r, aiLoading: true, aiError: undefined } : r))
    );

    try {
      const entry = files.find((f) => f.id === itemId);
      const basePages = entry ? await extractPdfTextPages(entry.file) : null;
      const aiByPage = new Map<number, string>();

      for (const snap of item.lowConfScannedPages) {
        const imageBase64 = await blobToBase64(snap.pngBlob);
        const data = await streamSsePost<any>(
          '/api/ocr-ai',
          {
            imageBase64,
            mimeType: 'image/png',
            language: ocrLanguage,
          },
          { turnstileToken }
        );
        aiByPage.set(snap.pageNumber, String(data?.text || snap.ocrText || '').trim());
      }

      const assembled = basePages
        ? basePages.pages
            .map((p) => {
              const body = aiByPage.get(p.pageNumber) ?? p.text ?? '';
              return includePageMarkers ? `--- Page ${p.pageNumber} ---\n${body}` : body;
            })
            .filter(Boolean)
            .join('\n\n')
            .trim()
        : Array.from(aiByPage.entries())
            .map(([pg, txt]) => (includePageMarkers ? `--- Page ${pg} ---\n${txt}` : txt))
            .join('\n\n');

      setResults((prev) =>
        prev.map((r) =>
          r.id === itemId ? { ...r, aiLoading: false, aiText: assembled, aiAdopted: false } : r
        )
      );
      trackToolUsed('pdf-to-text', `ai-ocr:${ocrLanguage}`);
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({ siteKey: err.siteKey, message: err.message, itemId });
        setResults((prev) =>
          prev.map((r) => (r.id === itemId ? { ...r, aiLoading: false } : r))
        );
      } else {
        setResults((prev) =>
          prev.map((r) =>
            r.id === itemId
              ? { ...r, aiLoading: false, aiError: err?.message || 'Enhanced AI OCR failed.' }
              : r
          )
        );
      }
    }
  };

  const getActiveText = (item: ExtractedPdfTextResult): string =>
    item.aiAdopted && item.aiText ? item.aiText : item.text;

  const combinedCopyText = useMemo(() => {
    if (results.length === 0) return '';
    return results
      .map((r) => {
        const txt = getActiveText(r);
        return results.length > 1 ? `=== ${r.filename} ===\n${txt}` : txt;
      })
      .join('\n\n');
  }, [results]);

  const handleCopyItem = async (item: ExtractedPdfTextResult) => {
    try {
      await navigator.clipboard.writeText(getActiveText(item));
      setCopiedId(item.id);
      trackResultCopied('pdf-to-text', item.filename);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownloadItem = (item: ExtractedPdfTextResult) => {
    const blob = new Blob([getActiveText(item)], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, item.txtFilename);
  };

  const handleDownloadAll = async () => {
    if (results.length === 0) return;
    if (results.length === 1) {
      handleDownloadItem(results[0]);
      return;
    }
    await downloadFilesAsZip(
      results.map((r) => ({
        filename: r.txtFilename,
        blob: new Blob([getActiveText(r)], { type: 'text/plain;charset=utf-8' }),
      })),
      'extracted-pdf-texts.zip'
    );
  };

  return (
    <ToolLayout
      toolSlug="pdf-to-text"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() =>
        import('../content/pdf-tools-convert').then((m) => m.pdfToTextContent)
      }
      resultsTitle={`Extracted Plain Text (${results.length} ${results.length === 1 ? 'file' : 'files'})`}
      copyText={combinedCopyText || undefined}
      copyButtonLabel={results.length > 1 ? 'Copy All Text' : 'Copy Extracted Text'}
      onDownload={results.length > 0 ? handleDownloadAll : undefined}
      downloadButtonLabel={
        results.length > 1
          ? `Download All (${results.length} .txt ZIP)`
          : results[0]?.txtFilename
            ? `Download ${results[0].txtFilename}`
            : 'Download .txt'
      }
      results={
        results.length > 0 ? (
          <div className="space-y-4">
            {results.map((item) => {
              const showAiOffer =
                item.avgOcrConfidence !== null &&
                item.avgOcrConfidence < 70 &&
                !item.aiText;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-surface-2/40 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-text">{item.filename}</p>
                      <p className="text-[11px] text-text-muted font-medium">
                        {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} &bull;{' '}
                        {item.wordCount.toLocaleString()} words &bull;{' '}
                        {item.charCount.toLocaleString()} chars
                        {item.ocrPagesCount > 0 && item.avgOcrConfidence !== null && (
                          <>
                            {' '}
                            &bull; OCR on {item.ocrPagesCount} scanned{' '}
                            {item.ocrPagesCount === 1 ? 'page' : 'pages'} ({item.avgOcrConfidence}% confidence)
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {showAiOffer && (
                        <button
                          type="button"
                          disabled={item.aiLoading}
                          onClick={() => handleEnhancedAiPdfOcr(item.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-800 dark:text-indigo-200 disabled:opacity-50 cursor-pointer"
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

                      <button
                        type="button"
                        onClick={() => handleCopyItem(item)}
                        disabled={!item.text}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-border text-text disabled:opacity-40 cursor-pointer"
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

                      <button
                        type="button"
                        onClick={() => handleDownloadItem(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:bg-border text-text cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-primary" />
                        <span>.txt</span>
                      </button>
                    </div>
                  </div>

                  {item.aiError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 text-xs font-semibold"
                    >
                      {item.aiError}
                    </div>
                  )}

                  {item.aiText ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-text-muted">
                          Standard PDF + Browser OCR ({item.avgOcrConfidence}%)
                        </span>
                        <textarea
                          readOnly
                          rows={7}
                          value={item.text}
                          className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-mono focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-indigo-700 dark:text-indigo-300">
                            Enhanced AI OCR Comparison
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setResults((prev) =>
                                prev.map((r) =>
                                  r.id === item.id ? { ...r, aiAdopted: !r.aiAdopted } : r
                                )
                              )
                            }
                            className="text-primary hover:underline cursor-pointer"
                          >
                            {item.aiAdopted ? 'Use Browser OCR' : 'Use AI OCR Text'}
                          </button>
                        </div>
                        <textarea
                          readOnly
                          rows={7}
                          value={item.aiText}
                          className="w-full p-3 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-input-bg text-input-text text-xs font-mono focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <textarea
                      readOnly
                      rows={7}
                      aria-label={`Extracted text for ${item.filename}`}
                      value={item.text || '[No searchable text layer detected inside this PDF.]'}
                      className="w-full p-3 rounded-xl border border-input-border bg-input-bg text-input-text text-xs sm:text-sm font-mono focus:outline-none"
                    />
                  )}
                </div>
              );
            })}

            {turnstileState && (
              <React.Suspense fallback={null}>
                <TurnstilePrompt
                  siteKey={turnstileState.siteKey}
                  message={turnstileState.message}
                  onVerified={(token) => handleEnhancedAiPdfOcr(turnstileState.itemId, token)}
                  onDismiss={() => setTurnstileState(null)}
                />
              </React.Suspense>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Select up to 20 PDF files above and click{' '}
            <strong className="text-text">Extract Text from PDF</strong>.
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
            if (next.length === 0) setResults([]);
            setErrorMsg(null);
          }}
          multiple
          maxFiles={20}
          disabled={isProcessing}
          title="Drop up to 20 PDF files here, paste with Ctrl+V, or click to select"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-text cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includePageMarkers}
              onChange={(e) => setIncludePageMarkers(e.target.checked)}
              disabled={isProcessing}
              className="w-4 h-4 rounded border-input-border accent-primary cursor-pointer"
            />
            <span>Insert page divider headers (--- Page 1 ---)</span>
          </label>

          <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-text cursor-pointer select-none">
            <input
              type="checkbox"
              checked={enableScannedOcr}
              onChange={(e) => setEnableScannedOcr(e.target.checked)}
              disabled={isProcessing}
              className="w-4 h-4 rounded border-input-border accent-primary cursor-pointer"
            />
            <span>Auto-run OCR on scanned image-only pages</span>
          </label>
        </div>

        {enableScannedOcr && (
          <div className="max-w-xs">
            <label
              htmlFor="pdf-ocr-lang"
              className="flex items-center gap-1.5 text-xs font-bold text-text uppercase tracking-wider mb-1.5"
            >
              <Languages className="w-3.5 h-3.5 text-primary" />
              <span>Scanned Page OCR Language</span>
            </label>
            <select
              id="pdf-ocr-lang"
              value={ocrLanguage}
              onChange={(e) => setOcrLanguage(e.target.value)}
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
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={files.length === 0 || isProcessing}
            onClick={handleExtract}
            onMouseEnter={() => {
              prefetchPdfJs();
              if (enableScannedOcr) prefetchOcrEngine(ocrLanguage);
            }}
            onFocus={() => {
              prefetchPdfJs();
              if (enableScannedOcr) prefetchOcrEngine(ocrLanguage);
            }}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{progressLabel || 'Extracting PDF Text...'}</span>
              </>
            ) : (
              <>
                <AlignLeft className="w-4 h-4" />
                <span>Extract Text from PDF ({files.length})</span>
              </>
            )}
          </button>

          {isProcessing && <ToolProgressBar percent={progressPct} label={progressLabel} />}
        </div>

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
