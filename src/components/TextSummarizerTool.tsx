import React, { Suspense, lazy, useMemo, useState } from 'react';
import { AlertCircle, ListCollapse, RefreshCw } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import { downloadBlob } from '../utils/imageTools';
import {
  SummaryCompressionStats,
  computeSummaryCompression,
  measureTextMetrics,
} from '../utils/aiWritingDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

type SummaryFormat = 'Both' | 'Bullets' | 'Paragraph';
type SummaryLength = 'Short' | 'Medium' | 'Detailed';

interface SummarizerApiResult {
  tldr: string;
  paragraphSummary: string;
  keyBullets: string[];
  compression: SummaryCompressionStats;
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_INPUT =
  'Large e-commerce sites frequently lose crawl efficiency when faceted filter URLs generate thousands of near-duplicate parameter combinations for color, price range, and sort order. When Googlebot spends crawl capacity fetching infinite filter permutations, newly launched product pages and updated category copy take days longer to appear in organic results. Engineering teams can resolve this without removing customer-facing filters by blocking low-value parameter combinations inside robots.txt, applying canonical tags to base category pages, and keeping internal navigation links clean and parameterized-free. Over a six-week post-deployment window, consolidating crawl signals onto canonical category hubs typically increases the share of indexed money pages and simplifies server log monitoring.';

const EXAMPLE_TLDR =
  'Consolidating faceted filter parameters through robots.txt rules, canonical tags, and clean internal links frees crawl budget so new product pages get indexed faster.';

const EXAMPLE_PARAGRAPH =
  'E-commerce catalogs often waste search engine crawl capacity when color, size, and sorting filters generate thousands of near-duplicate URLs. By disallowing infinite filter permutations in robots.txt, pointing filtered views canonically back to clean parent categories, and keeping internal navigation links free of tracking or sort parameters, teams help crawlers prioritize revenue-generating product and category pages.';

const EXAMPLE_BULLETS = [
  'Faceted filter URLs create near-duplicate combinations that dilute search crawl capacity.',
  'Crawl budget spent on low-value filter pages delays indexing of new product launches.',
  'Blocking low-value parameters in robots.txt and setting self-referencing canonicals consolidates signals.',
  'Clean, parameter-free internal navigation simplifies server log monitoring over time.',
];

const EXAMPLE_RESULT: SummarizerApiResult = {
  tldr: EXAMPLE_TLDR,
  paragraphSummary: EXAMPLE_PARAGRAPH,
  keyBullets: EXAMPLE_BULLETS,
  compression: computeSummaryCompression(EXAMPLE_INPUT, `${EXAMPLE_PARAGRAPH} ${EXAMPLE_BULLETS.join(' ')}`),
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const FORMATS: SummaryFormat[] = ['Both', 'Bullets', 'Paragraph'];
const LENGTHS: SummaryLength[] = ['Short', 'Medium', 'Detailed'];

export const TextSummarizerTool: React.FC = () => {
  const pageConfig = getPageConfig('/text-summarizer');
  const [text, setText] = useState(EXAMPLE_INPUT);
  const [format, setFormat] = useState<SummaryFormat>('Both');
  const [length, setLength] = useState<SummaryLength>('Medium');
  const [result, setResult] = useState<SummarizerApiResult>(EXAMPLE_RESULT);
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const liveMetrics = useMemo(() => measureTextMetrics(text), [text]);

  const formattedCopyText = useMemo(() => {
    const lines = [`TL;DR: ${result.tldr}`, ''];
    if (format !== 'Paragraph' && result.keyBullets.length > 0) {
      lines.push('Key Takeaways:', ...result.keyBullets.map((b) => `- ${b}`), '');
    }
    if (format !== 'Bullets' && result.paragraphSummary) {
      lines.push('Executive Summary:', result.paragraphSummary);
    }
    return lines.join('\n').trim();
  }, [result, format]);

  const runSummarize = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 40) {
      setErrorMsg('Please enter at least 40 characters to generate a meaningful summary.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus(`Summarizing text (${format} • ${length})…`);
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/summarize',
        {
          text: trimmed,
          format,
          length,
          regenerate,
        },
        {
          turnstileToken,
          onStatus: (msg) => setLiveStatus(msg),
          onChunk: (_delta, partial) => {
            if (partial) setStreamPreview(partial.slice(-360));
          },
        }
      );
      if (data && typeof data.tldr === 'string') {
        setResult(data);
        setIsExample(false);
        trackToolUsed('text-summarizer', regenerate ? 'regenerate' : 'summarize');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to summarize text right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('text-summarizer', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(formattedCopyText).catch(() => {});
    trackResultCopied('text-summarizer', 'summary-output');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    downloadBlob(new Blob([formattedCopyText], { type: 'text/plain;charset=utf-8' }), 'text-summary.txt');
    trackResultCopied('text-summarizer', 'download-txt');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus}
      streamPreview={streamPreview}
      steps={[
        'Extracting primary claims and supporting takeaways…',
        `Distilling summary (${format} • ${length})…`,
        'Measuring exact word-count compression and reading time saved…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Summary &amp; Compression {isExample ? '• Sample Summary Preview' : ''}
        </span>
        <span className="text-xs text-text-muted">
          {result.compression.originalWords} words → {result.compression.summaryWords} words • {result.compression.reductionPercent}% shorter • {result.compression.minutesSaved} min saved
        </span>
      </div>

      {/* TL;DR Callout */}
      <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/30 space-y-1">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          One-Sentence TL;DR
        </div>
        <p className="text-sm sm:text-base font-bold text-text leading-relaxed">{result.tldr}</p>
      </div>

      {/* Bullets Section */}
      {format !== 'Paragraph' && (
        <div className="p-4 rounded-xl border border-border bg-surface-2 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
            Key Takeaways ({result.keyBullets.length})
          </h3>
          <ul className="space-y-2 text-sm text-text list-disc pl-5">
            {result.keyBullets.map((b, idx) => (
              <li key={idx} className="leading-relaxed">{b}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Executive Paragraph Section */}
      {format !== 'Bullets' && (
        <div className="p-4 rounded-xl border border-border bg-surface-2 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">Executive Paragraph</h3>
          <p className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap">
            {result.paragraphSummary}
          </p>
        </div>
      )}

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Summary"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="text-summarizer"
      h1={pageConfig?.h1 || 'AI Text Summarizer (Bullets & Key Takeaways)'}
      intro={
        pageConfig?.intro ||
        'Condense long reports, essays, and transcripts into clear executive takeaways and bullet lists with measured compression.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Summary Output"
      copyText={formattedCopyText}
      copyButtonLabel="Copy Summary"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-2').then((m) => m.textSummarizerContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSummarize(false);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="summarizer-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Source Text (40 – 15,000 characters)
            </label>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{liveMetrics.words} words</span>
              <span>•</span>
              <span>{liveMetrics.characters.toLocaleString()} / 15,000 chars</span>
              {text && (
                <button
                  type="button"
                  onClick={() => setText('')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <textarea
            id="summarizer-input"
            rows={7}
            maxLength={15000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a long article, whitepaper, meeting transcript, or essay to summarize..."
            className="w-full p-3.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="summarizer-format" className="block text-xs font-bold uppercase tracking-wider text-text">
              Output Format
            </label>
            <select
              id="summarizer-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as SummaryFormat)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f === 'Both' ? 'Both (Bullets + Paragraph)' : f}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="summarizer-length" className="block text-xs font-bold uppercase tracking-wider text-text">
              Summary Length
            </label>
            <select
              id="summarizer-length"
              value={length}
              onChange={(e) => setLength(e.target.value as SummaryLength)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {LENGTHS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isLoading || text.trim().length < 40}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <ListCollapse className="w-4 h-4" />
              <span>{isLoading ? 'Summarizing…' : 'Summarize Text'}</span>
            </button>

            <button
              type="button"
              onClick={() => runSummarize(true)}
              disabled={isLoading || text.trim().length < 40}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold text-text bg-surface-2 hover:bg-border disabled:opacity-50 border border-border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>
        </div>

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runSummarize(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </Suspense>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => runSummarize(false)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </form>
    </ToolLayout>
  );
};
