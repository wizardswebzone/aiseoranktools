import React, { useState } from 'react';
import { FileText, Loader2, RotateCcw } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { ToolProgressBar } from './ToolProgressBar';
import { formatFileSize } from '../utils/fileValidation';
import { downloadBlob } from '../utils/imageTools';
import {
  buildTextToPdf,
  detectRtlDominantText,
  TEXT_PDF_PAGE_DIMS,
  TextPdfDirection,
  TextPdfFontFamily,
  TextPdfMarginPreset,
  TextPdfPageSize,
} from '../utils/textToPdf';
import { prefetchPdfLib } from '../utils/prefetch';
import { getPageConfig } from '../seo/pages';
import { trackErrorShown, trackToolUsed } from '../utils/analytics';

const SAMPLE_ENGLISH = `Project Proposal & Implementation Notes

1. Executive Summary
This document was generated directly in your browser using crisp PDF typography. Long paragraphs automatically wrap inside your chosen margins and paginate cleanly across A4, US Letter, or US Legal pages.

2. Multilingual & Unicode Support
Need Urdu, Arabic, accented European characters, or mixed right-to-left sentences? The PDF engine automatically switches to high-resolution Unicode shaping whenever non-Latin characters are detected.`;

const SAMPLE_URDU = `اردو اور عربی دستاویز کا نمونہ

آپ اس ٹول میں اردو، عربی اور انگریزی متن براہِ راست پیسٹ کر کے صاف اور معیاری پی ڈی ایف فائل بنا سکتے ہیں۔ دائیں سے بائیں (RTL) تحریر اور یونی کوڈ حروف مکمل طور پر محفوظ رہتے ہیں۔`;

export const TextToPdfTool: React.FC = () => {
  const pageConfig = getPageConfig('/text-to-pdf')!;
  const [text, setText] = useState(SAMPLE_ENGLISH);
  const [filename, setFilename] = useState('document.pdf');
  const [fontFamily, setFontFamily] = useState<TextPdfFontFamily>('sans');
  const [fontSize, setFontSize] = useState<number>(12);
  const [pageSize, setPageSize] = useState<TextPdfPageSize>('a4');
  const [margin, setMargin] = useState<TextPdfMarginPreset>('normal');
  const [direction, setDirection] = useState<TextPdfDirection>('auto');
  const [lineSpacing, setLineSpacing] = useState<number>(1.45);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [summary, setSummary] = useState<{
    pageCount: number;
    usedUnicodeShaping: boolean;
    isRtl: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const autoIsRtl = detectRtlDominantText(text);
  const effectiveRtl = direction === 'rtl' ? true : direction === 'ltr' ? false : autoIsRtl;

  const handleGenerate = async () => {
    if (!text.trim() || isProcessing) return;
    setErrorMsg(null);
    setPdfBlob(null);
    setSummary(null);
    setProgressPct(10);
    setProgressLabel('Preparing PDF layout...');
    setIsProcessing(true);

    try {
      const result = await buildTextToPdf(
        {
          text,
          fontFamily,
          fontSize,
          pageSize,
          margin,
          direction,
          lineSpacing,
        },
        (pct, label) => {
          setProgressPct(pct);
          if (label) setProgressLabel(label);
        }
      );

      const blob = new Blob([result.bytes as unknown as BlobPart], { type: 'application/pdf' });
      setPdfBlob(blob);
      setSummary({
        pageCount: result.pageCount,
        usedUnicodeShaping: result.usedUnicodeShaping,
        isRtl: result.isRtl,
      });
      trackToolUsed('text-to-pdf', `${pageSize}:${fontFamily}:${result.usedUnicodeShaping ? 'unicode' : 'winansi'}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to generate PDF from the provided text.';
      setErrorMsg(msg);
      trackErrorShown('text-to-pdf', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const normalizedName = filename.trim().toLowerCase().endsWith('.pdf')
    ? filename.trim()
    : `${filename.trim() || 'document'}.pdf`;

  return (
    <ToolLayout
      toolSlug="text-to-pdf"
      h1={pageConfig.h1}
      intro={pageConfig.intro}
      processingMode="browser"
      seoContentLoader={() => import('../content/pdf-tools-extra').then((m) => m.textToPdfContent)}
      resultsTitle="Generated PDF Document"
      onDownload={pdfBlob ? () => downloadBlob(pdfBlob, normalizedName) : undefined}
      downloadButtonLabel={`Download ${normalizedName}`}
      results={
        pdfBlob && summary ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm space-y-1">
            <p className="font-extrabold">
              PDF ready: {normalizedName} ({formatFileSize(pdfBlob.size)})
            </p>
            <p>
              {summary.pageCount} {summary.pageCount === 1 ? 'page' : 'pages'} &bull;{' '}
              {TEXT_PDF_PAGE_DIMS[pageSize].label} &bull; {fontSize} pt {fontFamily.toUpperCase()} &bull;{' '}
              {summary.usedUnicodeShaping
                ? `Unicode Shaping (${summary.isRtl ? 'RTL' : 'LTR'})`
                : 'Vector Standard Font'}
              . Click Download above to save to your device.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface-2/60 p-8 text-center text-xs sm:text-sm text-text-muted">
            Paste or type your text above, configure typography and page margins, then click{' '}
            <strong className="text-text">Create PDF Document</strong>.
          </div>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="t2p-input" className="text-xs font-extrabold uppercase tracking-wider text-text">
            Document Text (English, Urdu, Arabic &amp; Unicode Supported)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setText(SAMPLE_ENGLISH);
                setPdfBlob(null);
              }}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
            >
              English Sample
            </button>
            <button
              type="button"
              onClick={() => {
                setText(SAMPLE_URDU);
                setDirection('auto');
                setPdfBlob(null);
              }}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-border bg-surface-2 hover:bg-border text-text cursor-pointer"
            >
              Urdu / RTL Sample
            </button>
            <button
              type="button"
              onClick={() => {
                setText('');
                setPdfBlob(null);
              }}
              className="text-xs font-semibold text-text-muted hover:text-text inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="t2p-input"
          rows={11}
          dir={effectiveRtl ? 'rtl' : 'ltr'}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPdfBlob(null);
          }}
          placeholder="Type or paste plain text, notes, letters, or Unicode script here..."
          className="w-full p-4 text-sm sm:text-base rounded-xl border border-input-border bg-input-bg text-input-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="t2p-font" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Font Style
            </label>
            <select
              id="t2p-font"
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as TextPdfFontFamily)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="sans">Sans-Serif (Helvetica / Noto Sans)</option>
              <option value="serif">Serif (Times / Noto Naskh)</option>
              <option value="mono">Monospace (Courier / Code)</option>
            </select>
          </div>

          <div>
            <label htmlFor="t2p-size" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Font Size ({fontSize} pt)
            </label>
            <input
              id="t2p-size"
              type="range"
              min={9}
              max={24}
              step={1}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="w-full accent-primary mt-3"
            />
          </div>

          <div>
            <label htmlFor="t2p-pagesize" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Page Size
            </label>
            <select
              id="t2p-pagesize"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as TextPdfPageSize)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="a4">A4 (210 &times; 297 mm)</option>
              <option value="letter">US Letter (8.5 &times; 11 in)</option>
              <option value="legal">US Legal (8.5 &times; 14 in)</option>
            </select>
          </div>

          <div>
            <label htmlFor="t2p-margin" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Page Margins
            </label>
            <select
              id="t2p-margin"
              value={margin}
              onChange={(e) => setMargin(e.target.value as TextPdfMarginPreset)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="none">Narrow (0.25 in)</option>
              <option value="small">Small (0.5 in)</option>
              <option value="normal">Standard (0.75 in)</option>
              <option value="wide">Wide (1.0 in)</option>
            </select>
          </div>

          <div>
            <label htmlFor="t2p-dir" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Text Direction
            </label>
            <select
              id="t2p-dir"
              value={direction}
              onChange={(e) => setDirection(e.target.value as TextPdfDirection)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="auto">Auto-Detect ({autoIsRtl ? 'RTL Detected' : 'LTR'})</option>
              <option value="ltr">Left-to-Right (LTR)</option>
              <option value="rtl">Right-to-Left (Urdu / Arabic)</option>
            </select>
          </div>

          <div>
            <label htmlFor="t2p-filename" className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
              Output Filename
            </label>
            <input
              id="t2p-filename"
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="document.pdf"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-input-border bg-input-bg text-input-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={!text.trim() || isProcessing}
            onClick={handleGenerate}
            onMouseEnter={() => prefetchPdfLib()}
            onFocus={() => prefetchPdfLib()}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-extrabold text-white bg-primary hover:bg-primary-hover disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Create PDF Document</span>
              </>
            )}
          </button>

          <label className="text-xs font-semibold text-text-muted flex items-center gap-2">
            <span>Line Spacing:</span>
            <select
              value={lineSpacing}
              onChange={(e) => setLineSpacing(Number(e.target.value))}
              className="px-2 py-1 rounded border border-border bg-surface-2 text-text font-semibold"
            >
              <option value={1.25}>Compact (1.25x)</option>
              <option value={1.45}>Balanced (1.45x)</option>
              <option value={1.75}>Relaxed (1.75x)</option>
            </select>
          </label>
        </div>

        {isProcessing && (
          <ToolProgressBar percent={progressPct} label={progressLabel || 'Building PDF...'} />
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
