import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileSearch,
  Globe,
  Heading1,
  Image as ImageIcon,
  Loader2,
  Share2,
  XCircle,
} from 'lucide-react';
import { fetchWithTimeout } from '../utils/apiClient';
import { downloadCsvFile } from '../utils/seoDeterministic';
import { trackErrorShown, trackResultCopied, trackToolUsed } from '../utils/analytics';
import type { AuditCheckStatus, PageMetaAnalysisResult } from '../utils/urlToolsDeterministic';
import { ResultsMetaBar } from './ResultsMetaBar';
import { ToolSeoSection } from './ToolSeoSection';

interface MetaAnalyzeApiResponse {
  dataSource: 'Live HTTP check (SSRF-safe)';
  checkedAt: string;
  cached: boolean;
  httpStatus: number;
  responseTimeMs: number;
  finalUrl: string;
  analysis: PageMetaAnalysisResult;
}

function badgeClasses(status: AuditCheckStatus): string {
  if (status === 'fail') {
    return 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800';
  }
  if (status === 'warn') {
    return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }
  return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
}

function StatusIcon({ status }: { status: AuditCheckStatus }) {
  if (status === 'fail') return <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />;
  if (status === 'warn') return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
  return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
}

export const MetaTagAnalyzerTool: React.FC = () => {
  const [urlInput, setUrlInput] = useState('https://example.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<MetaAnalyzeApiResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) {
      setError('Enter a valid HTTP or HTTPS webpage URL.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = (await fetchWithTimeout('/api/url-tools/meta-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      })) as MetaAnalyzeApiResponse;
      setData(res);
      trackToolUsed('meta-tag-analyzer', 'analyze-page');
    } catch (err: any) {
      const msg = err?.message || 'Unable to fetch and analyze URL.';
      setError(msg);
      trackErrorShown('meta-tag-analyzer', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!data) return;
    const { analysis } = data;
    const summary = [
      `Meta Tag Analysis: ${data.finalUrl} (HTTP ${data.httpStatus}, ${data.responseTimeMs}ms)`,
      `Title (${analysis.titleMetrics.characters} chars / ${analysis.titleMetrics.pixels}px): ${analysis.title || '(missing)'}`,
      `Description (${analysis.descriptionMetrics.characters} chars / ${analysis.descriptionMetrics.pixels}px): ${analysis.description || '(missing)'}`,
      `Canonical: ${analysis.primaryCanonical || '(missing)'}`,
      `Robots: ${[...analysis.robotsMeta, ...analysis.googlebotMeta, analysis.xRobotsTag].filter(Boolean).join(', ') || 'index, follow'}`,
      `Word Count: ${analysis.wordCount}`,
      `Image Alt Coverage: ${analysis.imageAlt.coveragePercent}% (${analysis.imageAlt.missingAlt} missing)`,
      `JSON-LD Types: ${analysis.jsonLd.typesFound.join(', ') || 'None'}`,
      '',
      'Checks:',
      ...analysis.checks.map((c) => `- [${c.status.toUpperCase()}] ${c.label}: ${c.value} — ${c.message}`),
    ].join('\n');

    navigator.clipboard.writeText(summary);
    trackResultCopied('meta-tag-analyzer', 'report');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsvFile(
      'meta-tag-analysis.csv',
      ['Check', 'Status', 'Extracted Value', 'Details'],
      data.analysis.checks.map((c) => [c.label, c.status.toUpperCase(), c.value, c.message])
    );
  };

  const a = data?.analysis;
  const titleRatio = a ? Math.min(100, Math.round((a.titleMetrics.pixels / 580) * 100)) : 0;
  const descRatio = a ? Math.min(100, Math.round((a.descriptionMetrics.pixels / 920) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Header Card (On-Page Purple #7C3AED) */}
      <div className="bg-surface border border-border rounded-2xl p-5 sm:p-7 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
            <FileSearch className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
              Live Meta Tag &amp; On-Page SEO Analyzer
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Fetch any webpage to audit title &amp; description pixel widths, canonical, robots, hreflang, OG tags, headings, image alt coverage, word count, and JSON-LD.
            </p>
          </div>
        </div>
      </div>

      {/* URL Input Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/article"
            aria-label="Webpage URL to analyze"
            className="flex-1 px-4 py-2.5 text-sm font-mono rounded-xl border border-input-border bg-input-bg text-input-text focus:outline-none focus:ring-2 focus:ring-input-border-focus"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-bold text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-60 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSearch className="w-4 h-4" />}
            <span>{loading ? 'Analyzing…' : 'Analyze Page'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Results Area */}
      <div className="min-h-[300px] space-y-5">
        {data && a && (
          <>
            {/* Top Quick Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">HTTP Status</div>
                <div className="text-lg font-black text-text mt-1">
                  HTTP {data.httpStatus} <span className="text-xs font-mono font-normal text-text-muted">({data.responseTimeMs}ms)</span>
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">Body Word Count</div>
                <div className="text-lg font-black text-text mt-1">
                  {a.wordCount.toLocaleString()} words
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">Image Alt Coverage</div>
                <div className="text-lg font-black text-text mt-1">
                  {a.imageAlt.coveragePercent}%{' '}
                  <span className="text-xs font-normal text-text-muted">({a.imageAlt.missingAlt} missing)</span>
                </div>
              </div>
              <div className="bg-surface border border-border rounded-xl p-4">
                <div className="text-[11px] font-bold uppercase text-text-muted">JSON-LD Schemas</div>
                <div className="text-sm font-bold text-text mt-1.5 truncate">
                  {a.jsonLd.typesFound.length > 0 ? a.jsonLd.typesFound.join(', ') : 'None found'}
                </div>
              </div>
            </div>

            {/* Pass / Warn / Fail Scorecard */}
            <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-text">
                  On-Page Meta Scorecard
                </h2>
                <span className="text-xs font-mono text-text-muted truncate max-w-md">
                  {data.finalUrl}
                </span>
              </div>
              <div className="divide-y divide-border">
                {a.checks.map((chk) => (
                  <div key={chk.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <StatusIcon status={chk.status} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-text">{chk.label}</span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase ${badgeClasses(
                              chk.status
                            )}`}
                          >
                            {chk.status}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted mt-0.5">{chk.message}</p>
                      </div>
                    </div>
                    <div className="text-xs font-mono text-text bg-surface-2 px-2.5 py-1.5 rounded-lg border border-border break-all sm:max-w-sm shrink-0">
                      {chk.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Title & Description Pixel Bars */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-text">
                    Title Tag &amp; Desktop Pixel Width
                  </span>
                  <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300">
                    {a.titleMetrics.characters} chars · {a.titleMetrics.pixels}px / 580px
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface-2 border border-border text-sm font-semibold text-blue-700 dark:text-blue-400 break-words">
                  {a.title || '(No <title> tag extracted)'}
                </div>
                <div className="w-full h-2 bg-surface-2 border border-border rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      a.titleMetrics.pixels > 580 ? 'bg-amber-500' : 'bg-purple-600'
                    }`}
                    style={{ width: `${titleRatio}%` }}
                  />
                </div>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-text">
                    Meta Description &amp; Desktop Pixel Width
                  </span>
                  <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300">
                    {a.descriptionMetrics.characters} chars · {a.descriptionMetrics.pixels}px / 920px
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-surface-2 border border-border text-xs text-text break-words">
                  {a.description || '(No meta description extracted)'}
                </div>
                <div className="w-full h-2 bg-surface-2 border border-border rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      a.descriptionMetrics.pixels > 920 ? 'bg-amber-500' : 'bg-purple-600'
                    }`}
                    style={{ width: `${descRatio}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Directives, Canonical & Hreflang + Social Tags */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-text">
                  <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>Indexing Directives &amp; Hreflang ({a.hreflangTags.length})</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-bold text-text">Primary Canonical: </span>
                    <span className="font-mono text-text-muted break-all">
                      {a.primaryCanonical || '(None)'}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-text">Meta Robots: </span>
                    <span className="font-mono text-text-muted">
                      {a.robotsMeta.join(', ') || '(Not declared)'}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-text">HTTP X-Robots-Tag: </span>
                    <span className="font-mono text-text-muted">
                      {a.xRobotsTag || '(Not returned)'}
                    </span>
                  </div>
                  {a.hreflangTags.length > 0 && (
                    <div className="pt-2 border-t border-border max-h-40 overflow-y-auto space-y-1">
                      {a.hreflangTags.map((h, i) => (
                        <div key={i} className="font-mono text-[11px] flex gap-2">
                          <span className="font-bold text-purple-700 dark:text-purple-300 shrink-0">{h.hreflang}</span>
                          <span className="text-text-muted break-all">{h.href}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-text">
                  <Share2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>Open Graph &amp; Twitter Tags</span>
                </div>
                <dl className="grid grid-cols-1 gap-1.5 text-xs">
                  {[
                    ['og:title', a.openGraph.title],
                    ['og:description', a.openGraph.description],
                    ['og:image', a.openGraph.image],
                    ['og:type', a.openGraph.type],
                    ['twitter:card', a.openGraph.twitterCard],
                    ['twitter:site', a.openGraph.twitterSite],
                  ].map(([k, v]) => (
                    <div key={k} className="flex flex-col sm:flex-row sm:gap-2 border-b border-border pb-1 last:border-b-0">
                      <dt className="font-mono font-bold text-text w-28 shrink-0">{k}</dt>
                      <dd className="text-text-muted break-all">{v || '—'}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Headings Tree + Image Alt Samples + JSON-LD */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-text">
                    <Heading1 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>Heading Outline ({a.headings.totalHeadings})</span>
                  </div>
                  <span className="text-[11px] font-mono text-text-muted">
                    H1:{a.headings.h1Count} · H2:{a.headings.h2Count} · H3:{a.headings.h3Count}
                  </span>
                </div>
                {a.headings.headings.length === 0 ? (
                  <p className="text-xs text-text-muted">No headings (H1–H6) found on this page.</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                    {a.headings.headings.slice(0, 80).map((h, i) => (
                      <div
                        key={i}
                        className="flex items-baseline gap-2 text-xs"
                        style={{ paddingLeft: `${(h.level - 1) * 12}px` }}
                      >
                        <span className="px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono text-[10px] font-extrabold shrink-0">
                          {h.tag}
                        </span>
                        <span className="text-text break-words">{h.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="bg-surface border border-border rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-text">
                    <ImageIcon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>Image Alt Audit ({a.imageAlt.totalImages} images)</span>
                  </div>
                  <p className="text-xs text-text-muted">
                    Descriptive alt: <strong>{a.imageAlt.withAlt}</strong> · Decorative empty alt:{' '}
                    <strong>{a.imageAlt.emptyAlt}</strong> · Missing alt: <strong>{a.imageAlt.missingAlt}</strong>
                  </p>
                  {a.imageAlt.missingSamples.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-[11px] font-bold text-red-700 dark:text-red-300">
                        Sample images missing alt attribute:
                      </div>
                      <ul className="text-[11px] font-mono text-text-muted space-y-0.5 max-h-24 overflow-y-auto">
                        {a.imageAlt.missingSamples.map((src, i) => (
                          <li key={i} className="truncate">
                            {src}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="bg-surface border border-border rounded-2xl p-5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-text">
                    <Code2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span>JSON-LD Blocks ({a.jsonLd.blocksFound})</span>
                  </div>
                  {a.jsonLd.details.length === 0 ? (
                    <p className="text-xs text-text-muted">No &lt;script type=&quot;application/ld+json&quot;&gt; blocks present.</p>
                  ) : (
                    <div className="space-y-2">
                      {a.jsonLd.details.map((block, i) => (
                        <div
                          key={i}
                          className="p-2.5 rounded-xl bg-surface-2 border border-border text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-text">
                              Block #{i + 1}: {block.types.join(', ') || 'Schema Object'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-extrabold ${badgeClasses(
                                block.valid ? 'pass' : 'fail'
                              )}`}
                            >
                              {block.valid ? 'VALID' : 'INVALID'}
                            </span>
                          </div>
                          {block.errors.length > 0 && (
                            <div className="text-[11px] text-red-700 dark:text-red-300">{block.errors.join(' ')}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <ResultsMetaBar
              dataSource={data.dataSource}
              generatedAt={data.checkedAt}
              onCopy={handleCopy}
              copied={copied}
              copyLabel="Copy Audit Summary"
              onExportCsv={handleExportCsv}
            />
          </>
        )}

        {!data && !loading && (
          <div className="bg-surface border border-dashed border-border rounded-2xl p-8 text-center text-xs sm:text-sm text-text-muted space-y-2">
            <CheckCircle2 className="w-7 h-7 mx-auto text-purple-600 dark:text-purple-400" />
            <p className="font-semibold text-text">
              Enter any public webpage URL above and click Analyze Page.
            </p>
            <p>
              Title/description pixel width bars, canonical, robots, hreflang, headings, image alt coverage, and JSON-LD results will appear here.
            </p>
          </div>
        )}
      </div>

      <ToolSeoSection
        contentLoader={() =>
          import('../content/meta-tag-analyzer').then((m) => m.metaTagAnalyzerContent)
        }
      />
    </div>
  );
};
