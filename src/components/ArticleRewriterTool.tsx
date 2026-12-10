import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, Copy, Newspaper, RefreshCw } from 'lucide-react';
import { ToolLayout } from './ToolLayout';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { getPageConfig } from '../seo/pages';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';

const TurnstilePrompt = React.lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);
import { downloadBlob } from '../utils/imageTools';
import { TextMetrics, countKeywordMatches, measureTextMetrics } from '../utils/aiWritingDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

type ArticleTone = 'Informative SEO' | 'Authoritative' | 'Conversational Blog' | 'Technical Tutorial';

interface ArticleRewriteApiResult {
  suggestedTitle: string;
  titleLength: number;
  rewrittenArticle: string;
  structuralNotes: string[];
  originalMetrics: TextMetrics;
  rewrittenMetrics: TextMetrics;
  keywordMatches: number;
  dataSource?: string;
  generatedAt?: string;
}

const EXAMPLE_ARTICLE =
  'Many companies let older blog articles sit unchanged for years even when product features and pricing models shift. When visitors land on outdated tutorials, bounce rates rise and fewer readers click into product demos. Updating existing posts with clearer headings, refreshed step-by-step screenshots, and current internal links often recovers declining organic impressions much faster than publishing brand-new posts from zero.';

const EXAMPLE_REWRITTEN = `## Why Refreshing Older Articles Delivers Faster ROI

Outdated tutorials quietly erode organic performance. When searchers land on instructions referencing retired UI screens or obsolete workflows, they leave quickly and rarely explore your product pages.

## Three High-Impact Content Refresh Steps

1. Reorganize dense blocks under clear H2 sections aligned with today’s search intent.
2. Replace stale examples with current screenshots, tested metrics, and verified steps.
3. Add contextual internal links pointing toward newer guides and core conversion pages.

Regular content pruning and refreshes strengthen topical authority across your entire archive while preserving hard-earned backlinks.`;

const EXAMPLE_RESULT: ArticleRewriteApiResult = {
  suggestedTitle: 'How to Refresh Outdated Blog Articles to Recover Organic Traffic',
  titleLength: 62,
  rewrittenArticle: EXAMPLE_REWRITTEN,
  structuralNotes: [
    'Split dense single-paragraph narrative into two scannable H2 Markdown sections.',
    'Converted passive maintenance advice into a numbered action checklist.',
    'Integrated the target keyword cleanly in the opening subheading and conclusion.',
  ],
  originalMetrics: measureTextMetrics(EXAMPLE_ARTICLE),
  rewrittenMetrics: measureTextMetrics(EXAMPLE_REWRITTEN),
  keywordMatches: countKeywordMatches(EXAMPLE_REWRITTEN, 'content refresh'),
  dataSource: 'AI estimate',
  generatedAt: '2026-11-18T14:00:00.000Z',
};

const ARTICLE_TONES: ArticleTone[] = [
  'Informative SEO',
  'Authoritative',
  'Conversational Blog',
  'Technical Tutorial',
];

export const ArticleRewriterTool: React.FC = () => {
  const pageConfig = getPageConfig('/article-rewriter');
  const [articleText, setArticleText] = useState(EXAMPLE_ARTICLE);
  const [targetKeyword, setTargetKeyword] = useState('content refresh');
  const [tone, setTone] = useState<ArticleTone>('Informative SEO');
  const [result, setResult] = useState<ArticleRewriteApiResult>(EXAMPLE_RESULT);
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const [streamPreview, setStreamPreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [copiedArticle, setCopiedArticle] = useState(false);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const liveMetrics = useMemo(() => measureTextMetrics(articleText), [articleText]);

  const fullMarkdownOutput = useMemo(
    () => `# ${result.suggestedTitle}\n\n${result.rewrittenArticle}`,
    [result.suggestedTitle, result.rewrittenArticle]
  );

  const runRewrite = async (regenerate = false, turnstileToken?: string) => {
    const trimmed = articleText.trim();
    if (trimmed.length < 40) {
      setErrorMsg('Please enter at least 40 characters of article draft to rewrite.');
      return;
    }

    setErrorMsg(null);
    setTurnstileState(null);
    setLiveStatus('Streaming refreshed Markdown article...');
    setStreamPreview('');
    setIsLoading(true);
    try {
      const data = await streamSsePost<ArticleRewriteApiResult>(
        '/api/ai/article-rewrite',
        {
          articleText: trimmed,
          targetKeyword: targetKeyword.trim(),
          tone,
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
      if (data && typeof data.rewrittenArticle === 'string') {
        setResult(data);
        setIsExample(false);
        trackToolUsed('article-rewriter', regenerate ? 'regenerate' : 'rewrite');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Unable to rewrite article right now. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('article-rewriter', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus('');
      setStreamPreview('');
    }
  };

  const handleCopyTitle = () => {
    navigator.clipboard?.writeText(result.suggestedTitle).catch(() => {});
    trackResultCopied('article-rewriter', 'suggested-title');
    setCopiedTitle(true);
    setTimeout(() => setCopiedTitle(false), 1800);
  };

  const handleCopyArticle = () => {
    navigator.clipboard?.writeText(fullMarkdownOutput).catch(() => {});
    trackResultCopied('article-rewriter', 'markdown-article');
    setCopiedArticle(true);
    setTimeout(() => setCopiedArticle(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    downloadBlob(new Blob([fullMarkdownOutput], { type: 'text/markdown;charset=utf-8' }), 'rewritten-article.md');
    trackResultCopied('article-rewriter', 'download-md');
  };

  const resultsNode = isLoading ? (
    <LoadingSkeleton
      liveStatus={liveStatus || undefined}
      streamPreview={streamPreview || undefined}
      steps={[
        `Restructuring draft into ${tone} Markdown prose…`,
        'Crafting scannable H2 subheadings and improved title idea…',
        'Measuring word count, reading time, and target keyword matches…',
      ]}
    />
  ) : (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
          Rewritten Markdown Draft {isExample ? '• Sample Refresh Preview' : ''}
        </span>
        <span className="text-xs text-text-muted">
          {result.rewrittenMetrics.words} words • {Math.max(1, Math.round(result.rewrittenMetrics.readingTimeSeconds / 60))} min read
          {targetKeyword.trim() ? ` • "${targetKeyword.trim()}" matched ${result.keywordMatches}×` : ''}
        </span>
      </div>

      {/* Title Card */}
      <div className="p-4 rounded-xl border border-border bg-surface-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Suggested Title ({result.titleLength} chars)
          </div>
          <p className="text-sm sm:text-base font-black text-text">{result.suggestedTitle}</p>
        </div>
        <button
          type="button"
          onClick={handleCopyTitle}
          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-border text-xs font-bold text-text inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
        >
          {copiedTitle ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedTitle ? 'Copied' : 'Copy Title'}</span>
        </button>
      </div>

      {/* Markdown Article */}
      <div className="rounded-xl border border-border bg-surface-2 p-4 sm:p-5 space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
          Rewritten Markdown Output
        </div>
        <pre className="text-sm text-text leading-relaxed whitespace-pre-wrap font-sans">
          {result.rewrittenArticle}
        </pre>
      </div>

      {/* Structural Notes */}
      <div className="rounded-xl border border-border bg-surface-2/60 p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          SEO &amp; Readability Upgrades
        </h3>
        <ul className="space-y-1.5 text-xs text-text list-disc pl-4">
          {result.structuralNotes.map((note, idx) => (
            <li key={idx} className="leading-relaxed">{note}</li>
          ))}
        </ul>
      </div>

      <ResultsMetaBar
        dataSource={(result.dataSource as any) || 'AI estimate'}
        country="Global"
        generatedAt={result.generatedAt}
        isExample={isExample}
        onCopy={handleCopyArticle}
        copied={copiedArticle}
        copyLabel="Copy Markdown"
      />
    </div>
  );

  return (
    <ToolLayout
      toolSlug="article-rewriter"
      h1={pageConfig?.h1 || 'AI Article Rewriter & Content Refresher'}
      intro={
        pageConfig?.intro ||
        'Rework outdated blog drafts into scannable Markdown articles with fresh H2 structure, improved title ideas, and optional keyword integration.'
      }
      processingMode="ai-server"
      results={resultsNode}
      resultsTitle="Refreshed Article"
      copyText={fullMarkdownOutput}
      copyButtonLabel="Copy Markdown"
      onDownload={handleDownloadMarkdown}
      downloadButtonLabel="Download .md"
      seoContentLoader={() =>
        import('../content/ai-writing-tools-2').then((m) => m.articleRewriterContent)
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runRewrite(false);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="article-rewrite-input" className="text-xs font-bold uppercase tracking-wider text-text">
              Existing Article Draft (40 – 15,000 characters)
            </label>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{liveMetrics.words} words</span>
              <span>•</span>
              <span>{liveMetrics.characters.toLocaleString()} / 15,000 chars</span>
              {articleText && (
                <button
                  type="button"
                  onClick={() => setArticleText('')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <textarea
            id="article-rewrite-input"
            rows={7}
            maxLength={15000}
            value={articleText}
            onChange={(e) => setArticleText(e.target.value)}
            placeholder="Paste an existing blog draft or outdated web page copy to refresh into clean Markdown..."
            className="w-full p-3.5 rounded-xl border border-input-border bg-input-bg text-input-text text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-input-border-focus resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="article-rewrite-kw" className="block text-xs font-bold uppercase tracking-wider text-text">
              Target Keyword (Optional)
            </label>
            <input
              id="article-rewrite-kw"
              type="text"
              maxLength={80}
              value={targetKeyword}
              onChange={(e) => setTargetKeyword(e.target.value)}
              placeholder="e.g. content refresh"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            />
          </div>

          <div className="lg:col-span-4 space-y-1">
            <label htmlFor="article-rewrite-tone" className="block text-xs font-bold uppercase tracking-wider text-text">
              Editorial Tone
            </label>
            <select
              id="article-rewrite-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as ArticleTone)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-input-border bg-input-bg text-input-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-input-border-focus"
            >
              {ARTICLE_TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isLoading || articleText.trim().length < 40}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Newspaper className="w-4 h-4" />
              <span>{isLoading ? 'Rewriting…' : 'Rewrite Article'}</span>
            </button>

            <button
              type="button"
              onClick={() => runRewrite(true)}
              disabled={isLoading || articleText.trim().length < 40}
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
              onVerified={(token) => runRewrite(turnstileState.pendingRegenerate, token)}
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
              onClick={() => runRewrite(false)}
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
