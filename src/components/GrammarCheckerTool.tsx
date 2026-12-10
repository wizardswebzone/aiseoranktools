import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, RefreshCw, SpellCheck } from 'lucide-react';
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
  GrammarIssueCategory,
  NormalizedGrammarReport,
  measureTextMetrics,
} from '../utils/aiWritingDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

type EnglishDialect = 'American English (US)' | 'British English (UK)' | 'International';

interface GrammarApiResult extends NormalizedGrammarReport {
  dialect?: EnglishDialect;
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_INPUT =
  'Their are three critical steps before launching a product page. First check weather your canonical URL points too the preferred HTTPS domain, and second ensure images load quickly without layout shifts across mobile viewports.';

const EXAMPLE_CORRECTED =
  'There are three critical steps before launching a product page. First, check whether your canonical URL points to the preferred HTTPS domain, and second, ensure images load quickly without layout shifts across mobile viewports.';

const EXAMPLE_RESULT: GrammarApiResult = {
  correctedText: EXAMPLE_CORRECTED,
  issues: [
    {
      original: 'Their are',
      suggestion: 'There are',
      category: 'Grammar',
      explanation: 'Use existential "There" rather than the possessive pronoun "Their".',
    },
    {
      original: 'First check',
      suggestion: 'First, check',
      category: 'Punctuation',
      explanation: 'Add a comma after introductory sequence adverbs like "First" and "second".',
    },
    {
      original: 'weather',
      suggestion: 'whether',
      category: 'Spelling',
      explanation: '"Whether" introduces alternatives; "weather" refers to atmospheric conditions.',
    },
    {
      original: 'too the',
      suggestion: 'to the',
      category: 'Spelling',
      explanation: 'Use the preposition "to" rather than the adverb "too".',
    },
  ],
  counts: { Grammar: 1, Spelling: 2, Punctuation: 1, Clarity: 0, Style: 0 },
  totalIssues: 4,
  metrics: measureTextMetrics(EXAMPLE_CORRECTED),
  dialect: 'American English (US)',
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const CATEGORIES: Array<'All' | GrammarIssueCategory> = [
  'All',
  'Grammar',
  'Spelling',
  'Punctuation',
  'Clarity',
  'Style',
];

const DIALECTS: EnglishDialect[] = [
  'American English (US)',
  'British English (UK)',
  'International',
];

export const GrammarCheckerTool: React.FC = () => {
  const pageConfig = getPageConfig('/grammar-checker');
  const [text, setText] = useState(EXAMPLE_INPUT);
  const [dialect, setDialect] = useState<EnglishDialect>('American English (US)');
  const [result, setResult] = useState<GrammarApiResult>(EXAMPLE_RESULT);
  const [activeCategory, setActiveCategory] = useState<'All' | GrammarIssueCategory>('All');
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

  const filteredIssues = useMemo(
    () =>
      activeCategory === 'All'
        ? result.issues
        : result.issues.filter((i) => i.category === activeCategory),
    [result.issues, activeCategory]
  );

  const runGrammarCheck = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setErrorMsg('Please enter at least 10 characters to proofread.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Streaming grammar and style check...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<GrammarApiResult>(
        '/api/ai/grammar-check',
        {
          text: trimmed,
          dialect,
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
      if (data && typeof data.correctedText === 'string') {
        setResult(data);
        setActiveCategory('All');
        setIsExample(false);
        trackToolUsed('grammar-checker', regenerate ? 'regenerate' : 'check');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to run grammar check right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('grammar-checker', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const handleCopyCorrected = () => {
    navigator.clipboard?.writeText(result.correctedText).catch(() => {});
    trackResultCopied('grammar-checker', 'corrected-text');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    downloadBlob(new Blob([result.correctedText], { type: 'text/plain;charset=utf-8' }), 'proofread-copy.txt');
    trackResultCopied('grammar-checker', 'download-txt');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus || undefined}
      streamPreview={streamPreview || undefined}
      steps={[
        `Checking ${dialect} spelling, grammar, and punctuation…`,
        'Reviewing homophones, tense agreement, and clarity edits…',
        'Compiling categorized fix cards and clean proofread copy…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Proofreading Report {isExample ? '• Sample Audit Preview' : `• ${result.dialect || dialect}`}
        </span>
        <span className="text-xs text-text-muted">
          {result.totalIssues} {result.totalIssues === 1 ? 'suggestion' : 'suggestions'} • {result.metrics.words} words
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const count = cat === 'All' ? result.totalIssues : result.counts[cat] || 0;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                activeCategory === cat
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-surface-2 text-text border-border hover:bg-border'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Clean Corrected Draft */}
      <div className="rounded-xl border border-border bg-surface-2 p-4 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-text-muted">Clean Corrected Copy</div>
        <p className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap">{result.correctedText}</p>
      </div>

      {/* Categorized Issue List */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Suggested Corrections ({filteredIssues.length})
        </h3>
        {filteredIssues.length === 0 ? (
          <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>No issues in this category. Your copy looks clean.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredIssues.map((item, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-border bg-surface-2 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="text-indigo-700 dark:text-indigo-300 uppercase tracking-wide">{item.category}</span>
                  <span className="text-text-muted">Fix #{idx + 1}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 line-through font-semibold">
                    {item.original}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-text-muted shrink-0" />
                  <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold">
                    {item.suggestion}
                  </span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">{item.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopyCorrected}
        copied={copied}
        copyLabel="Copy Corrected Text"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="grammar-checker"
      h1={pageConfig?.h1 || 'AI Grammar, Spelling & Style Proofreader'}
      intro={
        pageConfig?.intro ||
        'Catch grammar errors, spelling slips, punctuation mistakes, and wordy sentences in US, UK, or International English.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Proofreading Findings"
      copyText={result.correctedText}
      copyButtonLabel="Copy Corrected Text"
      onDownload={handleDownload}
      downloadButtonLabel="Download .txt"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-1').then((m) => m.grammarCheckerContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runGrammarCheck(false);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="grammar-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Text to Proofread (10 – 10,000 characters)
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
            id="grammar-input"
            rows={6}
            maxLength={10000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste emails, essays, documentation, or articles to check grammar and clarity..."
            className="w-full p-3.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5 space-y-1">
            <label htmlFor="grammar-dialect" className="block text-xs font-bold uppercase tracking-wider text-text">
              English Dialect
            </label>
            <select
              id="grammar-dialect"
              value={dialect}
              onChange={(e) => setDialect(e.target.value as EnglishDialect)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {DIALECTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-7 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isLoading || text.trim().length < 10}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <SpellCheck className="w-4 h-4" />
              <span>{isLoading ? 'Checking…' : 'Check Grammar & Style'}</span>
            </button>

            <button
              type="button"
              onClick={() => runGrammarCheck(true)}
              disabled={isLoading || text.trim().length < 10}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold text-text bg-surface-2 hover:bg-border disabled:opacity-50 border border-border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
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
              onVerified={(token) => runGrammarCheck(turnstileState.pendingRegenerate, token)}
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
              onClick={() => runGrammarCheck(false)}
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
