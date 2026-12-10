import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Check, Copy, FileSpreadsheet, Network, RefreshCw, Sparkles } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import {
  CLUSTER_MAX_KEYWORDS,
  KeywordClusterEntry,
  normalizeKeywordClusters,
  parseClusterKeywordsInput,
} from '../utils/aiToolsDeterministic';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_KEYWORDS_TEXT = [
  'technical seo audit checklist',
  'how to run a technical seo audit',
  'website crawlability audit steps',
  'core web vitals audit tool',
  'how to fix LCP issues',
  'INP optimization guide',
  'broken link checker online',
  'find 404 errors on website',
  'fix internal redirect loops',
  'xml sitemap validator',
  'check sitemap errors',
  'robots txt tester for googlebot',
  'how to block crawlers in robots txt',
  'technical seo agency pricing',
  'hire technical seo consultant',
].join('\n');

const INITIAL_CLUSTERS: KeywordClusterEntry[] = normalizeKeywordClusters(
  [
    {
      clusterName: 'Technical SEO Audit & Crawlability',
      topic: 'Full-site technical crawl & health checklists',
      primaryIntent: 'Informational',
      keywords: [
        'technical seo audit checklist',
        'how to run a technical seo audit',
        'website crawlability audit steps',
      ],
      targetPage: {
        title: 'Technical SEO Audit Checklist & Step-by-Step Guide',
        slug: '/technical-seo-audit-checklist',
        pageType: 'Pillar Guide / How-To Article',
      },
    },
    {
      clusterName: 'Core Web Vitals & Page Speed',
      topic: 'LCP, INP, and CLS optimization metrics',
      primaryIntent: 'Informational',
      keywords: ['core web vitals audit tool', 'how to fix LCP issues', 'INP optimization guide'],
      targetPage: {
        title: 'Core Web Vitals Optimization Guide (LCP, INP & CLS)',
        slug: '/core-web-vitals-optimization-guide',
        pageType: 'Pillar Guide / How-To Article',
      },
    },
    {
      clusterName: 'Broken Links & Redirect Chains',
      topic: '404 status detection and redirect cleanup',
      primaryIntent: 'Commercial',
      keywords: [
        'broken link checker online',
        'find 404 errors on website',
        'fix internal redirect loops',
      ],
      targetPage: {
        title: 'Broken Link & Redirect Audit Tool Guide',
        slug: '/broken-link-redirect-audit',
        pageType: 'Tool / Solution Landing Page',
      },
    },
    {
      clusterName: 'XML Sitemaps & Robots.txt Controls',
      topic: 'Crawl directives and indexation control files',
      primaryIntent: 'Informational',
      keywords: [
        'xml sitemap validator',
        'check sitemap errors',
        'robots txt tester for googlebot',
        'how to block crawlers in robots txt',
      ],
      targetPage: {
        title: 'Robots.txt & XML Sitemap Validation Hub',
        slug: '/robots-txt-sitemap-validation',
        pageType: 'Technical Reference Hub',
      },
    },
    {
      clusterName: 'Technical SEO Services & Consulting',
      topic: 'Hiring external technical SEO specialists',
      primaryIntent: 'Transactional',
      keywords: ['technical seo agency pricing', 'hire technical seo consultant'],
      targetPage: {
        title: 'Technical SEO Audit Services & Pricing Overview',
        slug: '/technical-seo-services-pricing',
        pageType: 'Service / Pricing Landing Page',
      },
    },
  ],
  parseClusterKeywordsInput(INITIAL_KEYWORDS_TEXT).keywords
);

export const KeywordClusterTool: React.FC = () => {
  const [keywordsText, setKeywordsText] = useState(INITIAL_KEYWORDS_TEXT);
  const [clusters, setClusters] = useState<KeywordClusterEntry[]>(INITIAL_CLUSTERS);
  const [wasTruncated, setWasTruncated] = useState(false);
  const [truncatedCount, setTruncatedCount] = useState(0);
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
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

  const liveParsed = useMemo(
    () => parseClusterKeywordsInput(keywordsText, CLUSTER_MAX_KEYWORDS),
    [keywordsText]
  );

  const runCluster = async (regenerate = false, turnstileToken?: string) => {
    if (liveParsed.keywords.length < 2) {
      setErrorMsg('Please enter at least 2 keywords (separated by new lines or commas) to cluster.');
      return;
    }
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Clustering keywords by semantic topic & search intent…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/keyword-cluster',
        {
          keywordsText: liveParsed.keywords.join('\n'),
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
      if (data && Array.isArray(data.clusters)) {
        setClusters(data.clusters);
        setWasTruncated(Boolean(data.wasTruncated || liveParsed.wasTruncated));
        setTruncatedCount(data.truncatedCount || liveParsed.truncatedCount);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('keyword-cluster-tool', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to cluster keywords. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('keyword-cluster-tool', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const handleCopySummary = () => {
    const text = clusters
      .map(
        (c) =>
          `## ${c.clusterName} (${c.primaryIntent})\nTarget Page: ${c.targetPage.title} [${c.targetPage.slug}] (${c.targetPage.pageType})\nKeywords:\n${c.keywords
            .map((k) => `- ${k}`)
            .join('\n')}`
      )
      .join('\n\n');
    navigator.clipboard.writeText(text);
    trackResultCopied('keyword-cluster-tool', 'cluster-plan');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExportCsv = () => {
    const headers = [
      'Cluster Name',
      'Topic',
      'Primary Intent',
      'Target Page Title',
      'Target URL Slug',
      'Target Page Type',
      'Keyword Count',
      'Keywords',
    ];
    const rows = clusters.map((c) => [
      c.clusterName,
      c.topic,
      c.primaryIntent,
      c.targetPage.title,
      c.targetPage.slug,
      c.targetPage.pageType,
      c.keywords.length,
      c.keywords.join(' | '),
    ]);
    downloadCsvFile('keyword-clusters-plan.csv', headers, rows, 'keyword-cluster-tool');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#DBEAFE] text-[#2563EB] dark:bg-[rgba(59,130,246,0.22)] dark:text-[#60A5FA]">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                AI Keyword Clustering &amp; Target Page Planner
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Paste up to 200 keywords to group queries by semantic topic and search intent, get one target page suggestion per cluster, and export to CSV.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runCluster(true)}
              disabled={isLoading || liveParsed.keywords.length < 2}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCluster(false);
          }}
          className="space-y-3 pt-3 border-t border-border"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <label htmlFor="cluster-kw-input" className="block text-xs font-bold text-text uppercase tracking-wider">
              Paste Keywords (One per line or comma-separated, max {CLUSTER_MAX_KEYWORDS})
            </label>
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded border ${
                liveParsed.wasTruncated
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  : 'bg-surface-2 text-text border-border'
              }`}
            >
              {liveParsed.keywords.length} / {CLUSTER_MAX_KEYWORDS} unique keywords
              {liveParsed.wasTruncated ? ` (${liveParsed.truncatedCount} beyond cap ignored)` : ''}
            </span>
          </div>

          <textarea
            id="cluster-kw-input"
            rows={6}
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="Paste up to 200 keywords..."
            className="w-full p-3.5 text-xs font-mono text-text border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 bg-surface"
          />

          <div className="flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs text-text-muted">
              Duplicates are automatically removed before clustering.
            </span>
            <button
              type="submit"
              disabled={isLoading || liveParsed.keywords.length < 2}
              className="min-h-[44px] px-5 py-2 text-xs font-black text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Clustering...' : 'Cluster Keywords'}</span>
            </button>
          </div>
        </form>

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runCluster(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </Suspense>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={() => runCluster(false)}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-xs shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton
          liveStatus={liveStatus}
          streamPreview={streamPreview}
          steps={[
            'Parsing unique keywords and capping cleanly at 200 terms…',
            'Grouping queries by shared semantic topic & SERP intent…',
            'Mapping one target page recommendation per cluster…',
          ]}
        />
      ) : (
        <div className="space-y-4 min-h-[420px]">
          <div className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-black text-text">
                {clusters.length} Keyword Clusters
              </h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
              {wasTruncated && (
                <span className="text-[11px] bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-semibold px-2.5 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                  Trimmed {truncatedCount} extra keywords beyond 200 cap
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[38px] px-3.5 py-1.5 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 rounded-lg border border-border flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Clusters!' : 'Copy Content Plan'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clusters.map((cluster, idx) => (
              <div
                key={`${idx}-${cluster.clusterName}`}
                className="bg-surface border border-border rounded-2xl p-5 shadow-xs space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-text">{cluster.clusterName}</h3>
                      <p className="text-xs text-text-muted mt-0.5">{cluster.topic}</p>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
                      {cluster.primaryIntent}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-2 border border-border space-y-1">
                    <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                      Suggested Target Page • {cluster.targetPage.pageType}
                    </div>
                    <div className="text-xs font-extrabold text-text">
                      {cluster.targetPage.title}
                    </div>
                    <div className="text-[11px] font-mono text-blue-700 dark:text-blue-300">
                      {cluster.targetPage.slug}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {cluster.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-xs font-medium px-2.5 py-1 rounded-md bg-surface-2 text-text border border-border"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-[11px] font-semibold text-text-muted pt-2 border-t border-border">
                  {cluster.keywords.length} keyword{cluster.keywords.length === 1 ? '' : 's'} assigned to this page
                </div>
              </div>
            ))}
          </div>

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={handleCopySummary}
            copied={copied}
            copyLabel="Copy Plan"
            onExportCsv={handleExportCsv}
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/keyword-cluster-tool').then((m) => m.keywordClusterToolContent)
        }
      />
    </div>
  );
};
