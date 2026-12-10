import React, { useMemo, useState } from 'react';
import { RefreshCw, ScanSearch, AlertCircle } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);
import { downloadBlob } from '../utils/imageTools';
import {
  DetectorSentenceItem,
  NormalizedDetectorResult,
  measureTextMetrics,
} from '../utils/aiWritingDeterministic';
import { AI_DETECTOR_BENCHMARK_SUMMARY } from '../utils/aiDetectorScorer';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

interface DetectorApiResult extends NormalizedDetectorResult {
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_INPUT_TEXT =
  'In recent years, technical SEO audits have become essential for maintaining steady organic visibility across competitive search verticals. Furthermore, organizing internal links around focused topic clusters allows search crawlers to discover priority pages more efficiently.\n\nWhen we migrated our documentation hub last November, fixing 420 orphan redirect chains lifted crawl frequency inside Search Console within nineteen days—mostly because bots stopped wasting budget on old staging URLs.';

const EXAMPLE_RESULT: DetectorApiResult = {
  aiProbability: 54,
  humanProbability: 46,
  verdict: 'Mixed / AI-Assisted',
  summary:
    'The opening paragraph exhibits even sentence cadence and formal boilerplate transitions typical of drafted AI prose, while the second paragraph shifts into grounded first-person specifics with concrete numbers and colloquial phrasing.',
  signals: [
    'Opening relies on broad framing ("In recent years", "Furthermore") with uniform pacing.',
    'Second paragraph introduces specific timeline ("last November", "nineteen days") and causal detail.',
    'Mixed burstiness across paragraphs points to lightly edited AI-assisted copy.',
  ],
  sentences: [
    {
      text: 'In recent years, technical SEO audits have become essential for maintaining steady organic visibility across competitive search verticals.',
      classification: 'ai-pattern',
      reason: 'Broad introductory framing and high lexical predictability.',
    },
    {
      text: 'Furthermore, organizing internal links around focused topic clusters allows search crawlers to discover priority pages more efficiently.',
      classification: 'ai-pattern',
      reason: 'Formal additive transition paired with standard textbook phrasing.',
    },
    {
      text: 'When we migrated our documentation hub last November, fixing 420 orphan redirect chains lifted crawl frequency inside Search Console within nineteen days—mostly because bots stopped wasting budget on old staging URLs.',
      classification: 'human-like',
      reason: 'Concrete telemetry detail, parenthetical aside, and direct experiential tone.',
    },
  ],
  metrics: measureTextMetrics(EXAMPLE_INPUT_TEXT),
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const SENTENCE_STYLE: Record<DetectorSentenceItem['classification'], { card: string; label: string; badge: string }> = {
  'ai-pattern': {
    card: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/70',
    label: 'AI-Pattern Cue',
    badge: 'text-rose-700 dark:text-rose-300',
  },
  mixed: {
    card: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/70',
    label: 'Mixed Signals',
    badge: 'text-amber-800 dark:text-amber-300',
  },
  'human-like': {
    card: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/70',
    label: 'Human-Like Voice',
    badge: 'text-emerald-700 dark:text-emerald-300',
  },
};

export const AiContentDetectorTool: React.FC = () => {
  const pageConfig = getPageConfig('/ai-content-detector');
  const [text, setText] = useState(EXAMPLE_INPUT_TEXT);
  const [result, setResult] = useState<DetectorApiResult>(EXAMPLE_RESULT);
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const liveMetrics = useMemo(() => measureTextMetrics(text), [text]);

  const runAnalysis = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 40) {
      setErrorMsg('Please enter at least 40 characters so linguistic signals can be evaluated reliably.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Connecting to AI pattern analyzer...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<DetectorApiResult>(
        '/api/ai/content-detect',
        {
          text: trimmed,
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
      if (data && typeof data.aiProbability === 'number') {
        setResult(data);
        setIsExample(false);
        trackToolUsed('ai-content-detector', regenerate ? 'regenerate' : 'analyze');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to analyze text right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('ai-content-detector', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const reportSummaryText = useMemo(() => {
    const lines = [
      `AI Content Detection Report (${result.verdict})`,
      `AI Pattern Likelihood: ${result.aiProbability}% | Human Likelihood: ${result.humanProbability}%`,
      `Words: ${result.metrics.words} | Sentences: ${result.metrics.sentences} | Avg Sentence Length: ${result.metrics.avgSentenceLength} words`,
      '',
      `Summary: ${result.summary}`,
      '',
      'Observed Signals:',
      ...result.signals.map((s) => `- ${s}`),
      '',
      'Sentence Breakdown:',
      ...result.sentences.map((s) => `[${SENTENCE_STYLE[s.classification].label}] ${s.text} — ${s.reason}`),
    ];
    return lines.join('\n');
  }, [result]);

  const handleCopyReport = () => {
    navigator.clipboard?.writeText(reportSummaryText).catch(() => {});
    trackResultCopied('ai-content-detector', 'audit-report');
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 1800);
  };

  const handleDownloadReport = () => {
    downloadBlob(new Blob([reportSummaryText], { type: 'text/plain;charset=utf-8' }), 'ai-content-detection-report.txt');
    trackResultCopied('ai-content-detector', 'download-txt');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus || undefined}
      streamPreview={streamPreview || undefined}
      steps={[
        'Measuring sentence pacing and burstiness across paragraphs…',
        'Scanning for formulaic transitional phrases and cliché openers…',
        'Compiling probabilistic sentence-by-sentence writing diagnostics…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Probabilistic Assessment {isExample ? '• Sample Analysis Preview' : ''}
        </div>
        <div className="text-xs text-text-muted">
          {result.metrics.words} words • {result.metrics.sentences} sentences • Avg {result.metrics.avgSentenceLength} words/sentence
        </div>
      </div>

      {/* Verdict & Probability Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5 rounded-xl border border-border bg-surface-2 p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Verdict</span>
            <span className="text-sm font-black text-text">{result.verdict}</span>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-rose-700 dark:text-rose-300">AI Pattern: {result.aiProbability}%</span>
              <span className="text-emerald-700 dark:text-emerald-300">Human Flow: {result.humanProbability}%</span>
            </div>
            <div role="img" className="h-3 w-full rounded-full overflow-hidden bg-border flex" aria-label={`AI ${result.aiProbability}% vs Human ${result.humanProbability}% pattern ratio`}>
              <div
                className="h-full bg-rose-500 dark:bg-rose-400 transition-all"
                style={{ width: `${result.aiProbability}%` }}
              />
              <div
                className="h-full bg-emerald-500 dark:bg-emerald-400 transition-all"
                style={{ width: `${result.humanProbability}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] text-text-muted leading-relaxed">
            Scores reflect statistical stylistic patterns—not proof of authorship. In our{' '}
            {AI_DETECTOR_BENCHMARK_SUMMARY.totalSamples}-text benchmark (
            {AI_DETECTOR_BENCHMARK_SUMMARY.humanSamples} human,{' '}
            {AI_DETECTOR_BENCHMARK_SUMMARY.aiSamples} AI), it was right{' '}
            <strong className="text-text">{AI_DETECTOR_BENCHMARK_SUMMARY.accuracyPct}%</strong> of
            the time ({AI_DETECTOR_BENCHMARK_SUMMARY.falsePositiveRatePct}% false-positive rate,{' '}
            {AI_DETECTOR_BENCHMARK_SUMMARY.falseNegativeRatePct}% false-negative rate). Always review highlighted sentences before making editorial decisions.
          </p>
        </div>

        <div className="md:col-span-7 rounded-xl border border-border bg-surface-2 p-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-text-muted">Editorial Summary &amp; Signals</div>
          <p className="text-sm text-text leading-relaxed">{result.summary}</p>
          <ul className="space-y-1.5 pt-1 text-xs text-text-muted list-disc pl-4">
            {result.signals.map((sig, i) => (
              <li key={i}>{sig}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Sentence Breakdown */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Sentence-by-Sentence Highlight ({result.sentences.length})
        </h3>
        <div className="space-y-2">
          {result.sentences.map((sent, idx) => {
            const st = SENTENCE_STYLE[sent.classification];
            return (
              <div key={idx} className={`p-3.5 rounded-xl border space-y-1.5 ${st.card}`}>
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className={st.badge}>{st.label}</span>
                  <span className="text-text-muted">Sentence {idx + 1}</span>
                </div>
                <p className="text-sm text-text leading-relaxed">{sent.text}</p>
                <p className="text-xs text-text-muted">{sent.reason}</p>
              </div>
            );
          })}
        </div>
      </div>

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopyReport}
        copied={copiedReport}
        copyLabel="Copy Full Report"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="ai-content-detector"
      h1={pageConfig?.h1 || 'AI Content Detector & Writing Signal Analyzer'}
      intro={
        pageConfig?.intro ||
        'Inspect articles, essays, and marketing copy for repetitive AI writing patterns with sentence-by-sentence highlighting.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Detection Breakdown"
      copyText={reportSummaryText}
      copyButtonLabel="Copy Report"
      onDownload={handleDownloadReport}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-1').then((m) => m.aiContentDetectorContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAnalysis(false);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="detector-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Text to Analyze (40 – 12,000 characters)
            </label>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{liveMetrics.words} words</span>
              <span>•</span>
              <span>{liveMetrics.characters.toLocaleString()} / 12,000 chars</span>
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
            id="detector-input"
            rows={7}
            maxLength={12000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your article, essay, email draft, or web copy here to inspect AI vs. human linguistic patterns..."
            className="w-full p-3.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={isLoading || text.trim().length < 40}
              className="min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <ScanSearch className="w-4 h-4" />
              <span>{isLoading ? 'Analyzing Text…' : 'Analyze Content Patterns'}</span>
            </button>

            <button
              type="button"
              onClick={() => runAnalysis(true)}
              disabled={isLoading || text.trim().length < 40}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-text bg-surface-2 hover:bg-border disabled:opacity-50 border border-border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
          </div>
          <span className="text-xs text-text-muted">Tip: 150+ words produces stronger sentence burstiness signals.</span>
        </div>

        {turnstileState && (
          <React.Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runAnalysis(turnstileState.pendingRegenerate, token)}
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
              onClick={() => runAnalysis(false)}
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
