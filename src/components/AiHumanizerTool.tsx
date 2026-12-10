import React, { useMemo, useState } from 'react';
import { AlertCircle, RefreshCw, UserCheck } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);
import { downloadBlob } from '../utils/imageTools';
import { TextMetrics, measureTextMetrics } from '../utils/aiWritingDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

type HumanizerTone = 'Conversational' | 'Editorial' | 'Academic' | 'Business Casual' | 'Storytelling';
type HumanizerStrength = 'Light Polish' | 'Balanced' | 'Deep Rewrite';

interface HumanizerApiResult {
  humanizedText: string;
  improvementsApplied: string[];
  originalMetrics: TextMetrics;
  rewrittenMetrics: TextMetrics;
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_DRAFT =
  'In today’s fast-paced digital landscape, leveraging consistent content workflows is paramount for sustainable search visibility. Furthermore, delving into audience pain points enables marketing teams to optimize engagement metrics across every stage of the funnel.';

const EXAMPLE_RESULT: HumanizerApiResult = {
  humanizedText:
    'Search rankings compound slowly when teams stick to a steady publishing cadence. Spend time talking to customers about the questions they ask before buying, and you will naturally write pages that hold attention from the first click through conversion.',
  improvementsApplied: [
    'Replaced cliché openings ("In today’s fast-paced digital landscape", "delving into") with direct subject-verb framing.',
    'Converted abstract buzzwords ("paramount for sustainable search visibility") into plain operational language.',
    'Varied sentence length (8 words vs. 31 words) to create natural editorial cadence.',
  ],
  originalMetrics: measureTextMetrics(EXAMPLE_DRAFT),
  rewrittenMetrics: measureTextMetrics(
    'Search rankings compound slowly when teams stick to a steady publishing cadence. Spend time talking to customers about the questions they ask before buying, and you will naturally write pages that hold attention from the first click through conversion.'
  ),
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const TONE_OPTIONS: HumanizerTone[] = [
  'Conversational',
  'Editorial',
  'Academic',
  'Business Casual',
  'Storytelling',
];

const STRENGTH_OPTIONS: HumanizerStrength[] = ['Light Polish', 'Balanced', 'Deep Rewrite'];

export const AiHumanizerTool: React.FC = () => {
  const pageConfig = getPageConfig('/ai-humanizer');
  const [text, setText] = useState(EXAMPLE_DRAFT);
  const [tone, setTone] = useState<HumanizerTone>('Editorial');
  const [strength, setStrength] = useState<HumanizerStrength>('Balanced');
  const [result, setResult] = useState<HumanizerApiResult>(EXAMPLE_RESULT);
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const liveMetrics = useMemo(() => measureTextMetrics(text), [text]);

  const runHumanize = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 20) {
      setErrorMsg('Please enter at least 20 characters to rewrite naturally.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Starting natural rewrite stream...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<HumanizerApiResult>(
        '/api/ai/humanize',
        {
          text: trimmed,
          tone,
          strength,
          regenerate,
        },
        {
          turnstileToken,
          onStatus: (msg) => {
            if (msg) setLiveStatus(msg);
          },
          onChunk: (_delta, partialText) => {
            if (partialText) setStreamPreview(partialText.slice(-260));
          },
        }
      );
      if (data && typeof data.humanizedText === 'string') {
        setResult(data);
        setIsExample(false);
        trackToolUsed('ai-humanizer', regenerate ? 'regenerate' : 'humanize');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to humanize text right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('ai-humanizer', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(result.humanizedText).catch(() => {});
    trackResultCopied('ai-humanizer', 'humanized-text');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    downloadBlob(new Blob([result.humanizedText], { type: 'text/plain;charset=utf-8' }), 'humanized-draft.txt');
    trackResultCopied('ai-humanizer', 'download-txt');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus || undefined}
      streamPreview={streamPreview || undefined}
      steps={[
        'Identifying stiff filler transitions and symmetrical phrasing…',
        `Rewriting sentences in ${tone} voice (${strength})…`,
        'Measuring before/after readability and sentence length variation…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Natural Editorial Output {isExample ? '• Sample Rewrite Preview' : ''}
        </span>
        <span className="text-xs text-text-muted">
          Before: {result.originalMetrics.words} words ({result.originalMetrics.avgSentenceLength} w/sent) → After: {result.rewrittenMetrics.words} words ({result.rewrittenMetrics.avgSentenceLength} w/sent)
        </span>
      </div>

      <div className="p-4 sm:p-5 rounded-xl border border-border bg-surface-2 space-y-3">
        <div className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap">
          {result.humanizedText}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface-2/60 p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Editorial Improvements Applied
        </h3>
        <ul className="space-y-1.5 text-xs text-text list-disc pl-4">
          {result.improvementsApplied.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{item}</li>
          ))}
        </ul>
      </div>

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopy}
        copied={copied}
        copyLabel="Copy Rewritten Text"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="ai-humanizer"
      h1={pageConfig?.h1 || 'AI Text Humanizer & Natural Flow Rewriter'}
      intro={
        pageConfig?.intro ||
        'Transform stiff, repetitive drafts into clear, natural prose tailored to your chosen voice and rewrite depth.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Humanized Draft"
      copyText={result.humanizedText}
      copyButtonLabel="Copy Text"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-1').then((m) => m.aiHumanizerContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runHumanize(false);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="humanizer-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Source Draft (20 – 10,000 characters)
            </label>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{liveMetrics.words} words</span>
              <span>•</span>
              <span>{liveMetrics.characters.toLocaleString()} / 10,000 chars</span>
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
            id="humanizer-input"
            rows={6}
            maxLength={10000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste robotic or stiffly worded copy here to rewrite into clear human cadence..."
            className="w-full p-3.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="humanizer-tone" className="block text-xs font-bold uppercase tracking-wider text-text">
              Target Voice / Tone
            </label>
            <select
              id="humanizer-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as HumanizerTone)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="humanizer-strength" className="block text-xs font-bold uppercase tracking-wider text-text">
              Rewrite Depth
            </label>
            <select
              id="humanizer-strength"
              value={strength}
              onChange={(e) => setStrength(e.target.value as HumanizerStrength)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {STRENGTH_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isLoading || text.trim().length < 20}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>{isLoading ? 'Humanizing…' : 'Humanize Text'}</span>
            </button>

            <button
              type="button"
              onClick={() => runHumanize(true)}
              disabled={isLoading || text.trim().length < 20}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold text-text bg-surface-2 hover:bg-border disabled:opacity-50 border border-border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>
        </div>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runHumanize(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </React.Suspense>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => runHumanize(false)}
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
