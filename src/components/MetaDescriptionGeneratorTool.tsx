import React, { Suspense, lazy, useState } from 'react';
import { Check, Code2, Copy, FileText, RefreshCw, Sparkles } from 'lucide-react';
import { streamSsePost, TurnstileRequiredError } from '../utils/apiClient';
import {
  enforceMetaDescriptions,
  META_DESC_MAX_CHARS,
  META_DESC_MIN_CHARS,
  MetaDescriptionItem,
} from '../utils/aiToolsDeterministic';
import { SERP_DESC_MAX_PX } from '../utils/seoDeterministic';
import { LoadingSkeleton } from './LoadingSkeleton';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';

const TurnstilePrompt = lazy(() =>
  import('./TurnstilePrompt').then((m) => ({ default: m.TurnstilePrompt }))
);

const INITIAL_META_DESCRIPTIONS: MetaDescriptionItem[] = enforceMetaDescriptions(
  [
    'Run a full technical SEO audit in minutes—spot broken links, slow pages, crawl errors, and indexing gaps with our practical step-by-step site checklist.',
    'Master your technical SEO audit with clear checks for core web vitals, canonical tags, XML sitemaps, and structured data to attract qualified organic traffic.',
    'Not sure where to begin a technical SEO audit? Inspect redirects, mobile rendering, duplicate meta tags, and robots rules using simple actionable steps.',
    'Compare key technical SEO audit signals across crawlability, page speed, internal links, and schema markup so search engines index your core pages cleanly.',
    'Fix hidden crawl barriers with a clear technical SEO audit guide built for marketers—check HTTP status codes, sitemap health, and core metadata fast.',
  ],
  'technical SEO audit'
).items;

export const MetaDescriptionGeneratorTool: React.FC = () => {
  const [topic, setTopic] = useState('Step-by-step technical site audit guide covering crawlability, Core Web Vitals, and schema checks');
  const [keyword, setKeyword] = useState('technical SEO audit');
  const [pageType, setPageType] = useState('Guide / Tutorial');
  const [descriptions, setDescriptions] = useState<MetaDescriptionItem[]>(INITIAL_META_DESCRIPTIONS);
  const [dataSource, setDataSource] = useState('AI estimate');
  const [generatedAt, setGeneratedAt] = useState('2026-11-10T12:00:00.000Z');
  const [isExample, setIsExample] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string | undefined>(undefined);
  const [streamPreview, setStreamPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [turnstileState, setTurnstileState] = useState<{
    siteKey?: string;
    message?: string;
    pendingRegenerate: boolean;
  } | null>(null);

  const runGenerate = async (regenerate = false, turnstileToken?: string) => {
    if (!topic.trim() || !keyword.trim()) return;
    setErrorMsg(null);
    setTurnstileState(null);
    setIsLoading(true);
    setLiveStatus('Drafting 140–155 character SEO meta descriptions…');
    setStreamPreview('');
    try {
      const data = await streamSsePost(
        '/api/ai/meta-descriptions',
        {
          topic: topic.trim(),
          keyword: keyword.trim(),
          pageType: pageType.trim(),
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
      if (data && Array.isArray(data.descriptions)) {
        setDescriptions(data.descriptions);
        setDataSource(data.dataSource || 'AI estimate');
        setGeneratedAt(data.generatedAt || new Date().toISOString());
        setIsExample(false);
        trackToolUsed('meta-description-generator', regenerate ? 'regenerate' : 'generate');
      }
    } catch (err: any) {
      if (err instanceof TurnstileRequiredError) {
        setTurnstileState({
          siteKey: err.siteKey,
          message: err.message,
          pendingRegenerate: regenerate,
        });
      } else {
        const msg = err?.message || 'Failed to generate meta descriptions. Please try again.';
        setErrorMsg(msg);
        trackErrorShown('meta-description-generator', msg);
      }
    } finally {
      setIsLoading(false);
      setLiveStatus(undefined);
    }
  };

  const escapeAttr = (str: string) => str.replace(/"/g, '&quot;');

  const handleCopyText = (idx: number, text: string) => {
    navigator.clipboard.writeText(text);
    trackResultCopied('meta-description-generator', 'text');
    setCopiedKey(`text-${idx}`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCopyMetaTag = (idx: number, text: string) => {
    const tag = `<meta name="description" content="${escapeAttr(text)}" />`;
    navigator.clipboard.writeText(tag);
    trackResultCopied('meta-description-generator', 'html-meta-tag');
    setCopiedKey(`tag-${idx}`);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCopyAll = () => {
    navigator.clipboard.writeText(descriptions.map((d) => d.description).join('\n\n'));
    trackResultCopied('meta-description-generator', 'all');
    setCopiedKey('all');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FEF3C7] text-[#D97706] dark:bg-[rgba(245,158,11,0.22)] dark:text-[#FBBF24]">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text">
                AI Meta Description Generator (140–155 Chars)
              </h1>
              <p className="text-xs sm:text-sm text-text-muted mt-1 max-w-2xl">
                Generate 5 SEO meta descriptions strictly sized between 140 and 155 characters including your focus keyword with measured Google desktop pixel widths.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runGenerate(true)}
              disabled={isLoading || !topic.trim() || !keyword.trim()}
              className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-text bg-surface-2 hover:bg-surface-2 disabled:opacity-50 rounded-lg border border-border transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Regenerate</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAll}
              className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'all' ? 'Copied All!' : 'Copy All 5'}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerate(false);
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-border"
        >
          <div className="md:col-span-5">
            <label htmlFor="meta-desc-topic" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Page Summary or Topic
            </label>
            <input
              id="meta-desc-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Describe the page content..."
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="meta-desc-keyword" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Target Keyword
            </label>
            <input
              id="meta-desc-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. technical SEO audit"
              className="w-full min-h-[44px] px-3.5 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="meta-desc-type" className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
              Page Type
            </label>
            <select
              id="meta-desc-type"
              value={pageType}
              onChange={(e) => setPageType(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-xs font-bold border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-input-border-focus bg-input-bg text-input-text"
            >
              <option value="Guide / Tutorial">Guide / Tutorial</option>
              <option value="Product Page">Product Page</option>
              <option value="Landing Page">Landing Page</option>
              <option value="Tool / Calculator">Tool / Calculator</option>
              <option value="Category Page">Category Page</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isLoading || !topic.trim() || !keyword.trim()}
              className="w-full min-h-[44px] px-4 py-2 text-xs font-black text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Writing...' : 'Generate 5'}</span>
            </button>
          </div>
        </form>

        {turnstileState && (
          <Suspense fallback={null}>
            <TurnstilePrompt
              siteKey={turnstileState.siteKey}
              message={turnstileState.message}
              onVerified={(token) => runGenerate(turnstileState.pendingRegenerate, token)}
              onDismiss={() => setTurnstileState(null)}
            />
          </Suspense>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-rose-800 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="font-medium">{errorMsg}</span>
            <button
              type="button"
              onClick={() => runGenerate(false)}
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
            'Drafting 5 search snippets including your target keyword…',
            'Enforcing 140–155 character budget cleanly at word boundaries…',
            'Measuring desktop pixel width in Arial 14px…',
          ]}
        />
      ) : (
        <div className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 min-h-[420px]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border flex-wrap">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-text">
                5 Enforced Meta Descriptions ({META_DESC_MIN_CHARS}–{META_DESC_MAX_CHARS} Characters)
              </h2>
              {isExample && (
                <span className="text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                  Example result
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-text-muted">
              Desktop limit: ~{SERP_DESC_MAX_PX}px (Arial 14px)
            </span>
          </div>

          <div className="space-y-3">
            {descriptions.map((item, idx) => {
              const pxPct = Math.min(100, Math.round((item.pixels / SERP_DESC_MAX_PX) * 100));
              return (
                <div
                  key={`${idx}-${item.description}`}
                  className="p-4 rounded-xl bg-surface-2 border border-border space-y-3"
                >
                  <p className="text-sm text-text leading-relaxed font-medium">
                    {item.description}
                  </p>

                  <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        item.pixels <= SERP_DESC_MAX_PX ? 'bg-emerald-600' : 'bg-amber-600'
                      }`}
                      style={{ width: `${pxPct}%` }}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`font-bold px-2 py-0.5 rounded border ${
                          item.withinRange
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {item.characters} chars (target 140–155)
                      </span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded border ${
                          item.pixels <= SERP_DESC_MAX_PX
                            ? 'bg-surface text-text border-border'
                            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                        }`}
                      >
                        {item.pixels}px / {SERP_DESC_MAX_PX}px
                      </span>
                      {item.includesKeyword && (
                        <span className="font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          Includes keyword
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyText(idx, item.description)}
                        className="min-h-[36px] px-3 py-1 text-xs font-bold bg-surface hover:bg-surface-2 text-text border border-border rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === `text-${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `text-${idx}` ? 'Copied!' : 'Copy Text'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyMetaTag(idx, item.description)}
                        className="min-h-[36px] px-3 py-1 text-xs font-bold bg-primary hover:bg-primary-hover text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === `tag-${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Code2 className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === `tag-${idx}` ? 'Copied HTML!' : 'Copy <meta> Tag'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <ResultsMetaBar
            dataSource={dataSource as any}
            country="Global"
            generatedAt={generatedAt}
            isExample={isExample}
            onCopy={handleCopyAll}
            copied={copiedKey === 'all'}
            copyLabel="Copy All Descriptions"
          />
        </div>
      )}

      <ToolSeoSection
        contentLoader={() =>
          import('../content/meta-description-generator').then(
            (m) => m.metaDescriptionGeneratorContent
          )
        }
      />
    </div>
  );
};
